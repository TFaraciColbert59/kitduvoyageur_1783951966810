import type { BleScanResult, BleTransportAdapter } from './bleManager';
import { CapacitorBleTransportAdapter, isCapacitorNativeRuntime } from './capacitorBridge';
import type { BleServiceKind } from './types';

interface WebBluetoothCharacteristicLike extends EventTarget {
  value?: DataView | null;
  readValue(): Promise<DataView>;
  startNotifications(): Promise<WebBluetoothCharacteristicLike>;
  stopNotifications(): Promise<WebBluetoothCharacteristicLike>;
}

interface WebBluetoothServiceLike {
  getCharacteristic(characteristic: number): Promise<WebBluetoothCharacteristicLike>;
}

interface WebBluetoothGattServerLike {
  connected: boolean;
  connect(): Promise<WebBluetoothGattServerLike>;
  disconnect(): void;
  getPrimaryService(service: number): Promise<WebBluetoothServiceLike>;
}

interface WebBluetoothDeviceLike extends EventTarget {
  id: string;
  name?: string | null;
  gatt?: WebBluetoothGattServerLike | null;
}

interface NavigatorWithBluetooth {
  bluetooth?: {
    getAvailability?: () => Promise<boolean>;
    requestDevice(options: {
      filters: Array<{ services: number[] }>;
      optionalServices?: number[];
    }): Promise<WebBluetoothDeviceLike>;
  };
}

const SERVICE_HEX_BY_KIND: Record<BleServiceKind, { service: number; char: number }> = {
  heart_rate: { service: 0x180d, char: 0x2a37 },
  running_sc: { service: 0x1814, char: 0x2a53 },
  cycling_sc: { service: 0x1816, char: 0x2a5b },
  cycling_power: { service: 0x1818, char: 0x2a63 },
};

const BATTERY_SERVICE = 0x180f;
const BATTERY_LEVEL_CHAR = 0x2a19;

export type GattFrameCallback = (
  deviceId: string,
  service: BleServiceKind,
  payload: DataView,
) => void;

export type DisconnectCallback = (deviceId: string) => void;

/**
 * Adaptateur matériel réel W3C Web Bluetooth (`navigator.bluetooth`) + délégation automatique
 * vers `CapacitorBleTransportAdapter` dans l'application native iOS/Android.
 * Zéro donnée simulée : n'appaire que de vrais capteurs physiques GATT (Polar, Garmin, Wahoo, Assioma, Coros…).
 */
export class WebOrNativeBleTransportAdapter implements BleTransportAdapter {
  private readonly nativeAdapter = new CapacitorBleTransportAdapter();
  private readonly devices = new Map<
    string,
    {
      device: WebBluetoothDeviceLike;
      services: BleServiceKind[];
      activeChars: Array<{ char: WebBluetoothCharacteristicLike; listener: EventListener }>;
      disconnectListener?: EventListener;
    }
  >();

  constructor(
    private readonly onGattFrame?: GattFrameCallback,
    private readonly onDisconnected?: DisconnectCallback,
  ) {}

  private getWebBluetooth(): NavigatorWithBluetooth['bluetooth'] | null {
    if (typeof navigator === 'undefined') return null;
    const nav = navigator as unknown as NavigatorWithBluetooth;
    return nav.bluetooth ?? null;
  }

  async isAvailable(): Promise<boolean> {
    if (isCapacitorNativeRuntime()) {
      return this.nativeAdapter.isAvailable();
    }
    const bt = this.getWebBluetooth();
    if (!bt || typeof bt.requestDevice !== 'function') return false;
    if (typeof bt.getAvailability === 'function') {
      try {
        return await bt.getAvailability();
      } catch {
        return true;
      }
    }
    return true;
  }

  async scanDevices(services: readonly BleServiceKind[]): Promise<BleScanResult[]> {
    if (isCapacitorNativeRuntime()) {
      return this.nativeAdapter.scanDevices(services);
    }
    const bt = this.getWebBluetooth();
    if (!bt) return [];

    const requestedKinds: BleServiceKind[] =
      services.length > 0
        ? [...services]
        : ['heart_rate', 'cycling_power', 'cycling_sc', 'running_sc'];

    const filters = requestedKinds.map((kind) => ({
      services: [SERVICE_HEX_BY_KIND[kind].service],
    }));
    const optionalServices = [
      BATTERY_SERVICE,
      ...requestedKinds.map((k) => SERVICE_HEX_BY_KIND[k].service),
    ];

    try {
      const device = await bt.requestDevice({ filters, optionalServices });
      const existing = this.devices.get(device.id);
      if (!existing) {
        this.devices.set(device.id, {
          device,
          services: requestedKinds,
          activeChars: [],
        });
      }
      return [
        {
          deviceId: device.id,
          name: device.name?.trim() || 'Capteur Bluetooth LE',
          services: requestedKinds,
          rssi: null,
        },
      ];
    } catch {
      // L'utilisateur a fermé le sélecteur système Web Bluetooth sans choisir d'appareil
      return [];
    }
  }

  async connect(deviceId: string): Promise<{ ok: boolean; error?: string }> {
    if (isCapacitorNativeRuntime()) {
      return this.nativeAdapter.connect(deviceId);
    }
    const entry = this.devices.get(deviceId);
    if (!entry || !entry.device.gatt) {
      return { ok: false, error: 'Capteur GATT introuvable' };
    }

    try {
      const server = await entry.device.gatt.connect();
      const onGattDisconnected: EventListener = () => {
        this.onDisconnected?.(deviceId);
      };
      entry.device.addEventListener('gattserverdisconnected', onGattDisconnected);
      entry.disconnectListener = onGattDisconnected;

      const discoveredKinds: BleServiceKind[] = [];
      for (const kind of entry.services) {
        const meta = SERVICE_HEX_BY_KIND[kind];
        try {
          const svc = await server.getPrimaryService(meta.service);
          const ch = await svc.getCharacteristic(meta.char);
          const listener: EventListener = (evt) => {
            const target = (evt?.target as WebBluetoothCharacteristicLike | null) ?? ch;
            if (target?.value) {
              this.onGattFrame?.(deviceId, kind, target.value);
            }
          };
          ch.addEventListener('characteristicvaluechanged', listener);
          await ch.startNotifications();
          entry.activeChars.push({ char: ch, listener });
          discoveredKinds.push(kind);
        } catch {
          // Ce capteur n'expose pas ce service secondaire : on continue sur les autres services
        }
      }

      if (discoveredKinds.length > 0) {
        entry.services = discoveredKinds;
      }
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Échec de connexion GATT',
      };
    }
  }

  async disconnect(deviceId: string): Promise<void> {
    if (isCapacitorNativeRuntime()) {
      await this.nativeAdapter.disconnect(deviceId);
      return;
    }
    const entry = this.devices.get(deviceId);
    if (!entry) return;

    for (const { char, listener } of entry.activeChars) {
      try {
        char.removeEventListener('characteristicvaluechanged', listener);
        await char.stopNotifications();
      } catch {
        /* ignore */
      }
    }
    entry.activeChars = [];

    if (entry.disconnectListener) {
      entry.device.removeEventListener('gattserverdisconnected', entry.disconnectListener);
      entry.disconnectListener = undefined;
    }

    if (entry.device.gatt?.connected) {
      entry.device.gatt.disconnect();
    }
  }

  async readBatteryLevel(deviceId: string): Promise<Uint8Array | null> {
    if (isCapacitorNativeRuntime()) {
      return this.nativeAdapter.readBatteryLevel(deviceId);
    }
    const entry = this.devices.get(deviceId);
    if (!entry?.device.gatt?.connected) return null;
    try {
      const svc = await entry.device.gatt.getPrimaryService(BATTERY_SERVICE);
      const ch = await svc.getCharacteristic(BATTERY_LEVEL_CHAR);
      const view = await ch.readValue();
      return new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    } catch {
      return null;
    }
  }
}
