// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BleSensorManager } from '../bleManager';
import { WebOrNativeBleTransportAdapter } from '../webBluetoothAdapter';

describe('WebOrNativeBleTransportAdapter — Appairage GATT matériel réel W3C Web Bluetooth', () => {
  const originalBluetooth = (navigator as unknown as { bluetooth?: unknown }).bluetooth;

  afterEach(() => {
    Object.defineProperty(navigator, 'bluetooth', {
      value: originalBluetooth,
      configurable: true,
      writable: true,
    });
  });

  it('détecte navigator.bluetooth, connecte un capteur Polar H10 GATT 0x180D et propage les trames BPM vers BleSensorManager', async () => {
    let charListener: EventListener | null = null;
    const hrChar = Object.assign(new EventTarget(), {
      value: null as DataView | null,
      readValue: vi.fn(async () => new DataView(new Uint8Array([88]).buffer)),
      startNotifications: vi.fn(async function (this: EventTarget) {
        return this;
      }),
      stopNotifications: vi.fn(async function (this: EventTarget) {
        return this;
      }),
      addEventListener: vi.fn((type: string, cb: EventListener) => {
        if (type === 'characteristicvaluechanged') charListener = cb;
      }),
      removeEventListener: vi.fn(),
    });

    const batteryChar = Object.assign(new EventTarget(), {
      value: new DataView(new Uint8Array([92]).buffer),
      readValue: vi.fn(async () => new DataView(new Uint8Array([92]).buffer)),
      startNotifications: vi.fn(),
      stopNotifications: vi.fn(),
    });

    const gattServer = {
      connected: true,
      connect: vi.fn(async function () {
        return gattServer;
      }),
      disconnect: vi.fn(() => {
        gattServer.connected = false;
      }),
      getPrimaryService: vi.fn(async (serviceUuid: number) => {
        if (serviceUuid === 0x180d) {
          return { getCharacteristic: vi.fn(async () => hrChar) };
        }
        if (serviceUuid === 0x180f) {
          return { getCharacteristic: vi.fn(async () => batteryChar) };
        }
        throw new Error('Service non exposé');
      }),
    };

    const fakeDevice = Object.assign(new EventTarget(), {
      id: 'polar-h10-ble-01',
      name: 'Polar H10 9A4F',
      gatt: gattServer,
    });

    Object.defineProperty(navigator, 'bluetooth', {
      configurable: true,
      writable: true,
      value: {
        getAvailability: vi.fn(async () => true),
        requestDevice: vi.fn(async () => fakeDevice),
      },
    });

    let managerRef: BleSensorManager | null = null;
    const adapter = new WebOrNativeBleTransportAdapter((deviceId, service, payload) => {
      managerRef?.handleGattNotification(deviceId, service, payload, 1_700_000_000_000);
    });
    const manager = new BleSensorManager({ transport: adapter });
    managerRef = manager;

    expect(await adapter.isAvailable()).toBe(true);

    const scanRes = await manager.scan(['heart_rate']);
    expect(scanRes.available).toBe(true);
    expect(scanRes.devices).toHaveLength(1);
    expect(scanRes.devices[0]?.name).toBe('Polar H10 9A4F');

    const connected = await manager.connect('polar-h10-ble-01');
    expect(connected?.state).toBe('connected');
    expect(connected?.batteryPercent).toBe(92);
    expect(hrChar.startNotifications).toHaveBeenCalledTimes(1);

    // Émission d'une trame GATT Heart Rate Measurement standard (Flags=0x00 UINT8, HR=164 BPM)
    const hrPayload = new DataView(new Uint8Array([0x00, 164]).buffer);
    hrChar.value = hrPayload;
    expect(charListener).not.toBeNull();
    charListener!(new Event('characteristicvaluechanged'));

    expect(manager.getTelemetrySnapshot(1_700_000_000_500).heartRateBpm?.value).toBe(164);

    const batteryRaw = await adapter.readBatteryLevel('polar-h10-ble-01');
    expect(batteryRaw?.[0]).toBe(92);

    await manager.disconnect('polar-h10-ble-01');
    expect(gattServer.disconnect).toHaveBeenCalledTimes(1);
  });
});
