'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bluetooth,
  Check,
  HeartPulse,
  Loader2,
  Radio,
  Smartphone,
  Watch,
  Zap,
} from 'lucide-react';
import {
  BleSensorManager,
  WebOrNativeBleTransportAdapter,
  inspectSensorsNativeRuntime,
  type BleSensorDevice,
  type BleServiceKind,
  type QualifiedTelemetrySnapshot,
} from '@/features/sensors';
import { WatchLiveSyncEngine } from '@/features/watches';
import type { PolymorphicActivityBriefing } from '@/lib/activity-intelligence';
import type { ActivityProfileSpec } from '../../../specs/activityProfileSpec.types';
import { ExplorerNestedSubDrawer } from '../../primitives/ExplorerNestedSubDrawer';

export interface DevicesSensorsSubDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: ActivityProfileSpec;
  briefing?: PolymorphicActivityBriefing;
  gpsReady: boolean;
  locationPermission?: string;
  onRequestLocation?: () => void;
  recordingSource: 'phone' | 'watch';
  onChangeRecordingSource: (source: 'phone' | 'watch') => void;
  onConnectedSensorsChange?: (devices: BleSensorDevice[]) => void;
}

const UUID_TO_KIND: Record<string, BleServiceKind> = {
  '0x180D': 'heart_rate',
  '0x1814': 'running_sc',
  '0x1816': 'cycling_sc',
  '0x1818': 'cycling_power',
};

/**
 * Sous-Drawer 2 : Connexion Matérielle Réelle (Web Bluetooth GATT + Capacitor BLE + Montres LiveSync + GPS).
 * N'invente jamais de capteur factice : interroge le matériel réel et `/api/watches/status`.
 */
export function DevicesSensorsSubDrawer({
  open,
  onOpenChange,
  profile,
  briefing,
  gpsReady,
  locationPermission = 'prompt',
  onRequestLocation,
  recordingSource,
  onChangeRecordingSource,
  onConnectedSensorsChange,
}: DevicesSensorsSubDrawerProps) {
  const managerRef = useRef<BleSensorManager | null>(null);
  const adapterRef = useRef<WebOrNativeBleTransportAdapter | null>(null);
  const watchEngineRef = useRef<WatchLiveSyncEngine | null>(null);

  const [bleAvailable, setBleAvailable] = useState<boolean | null>(null);
  const [scanning, setScanning] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [devices, setDevices] = useState<BleSensorDevice[]>([]);
  const [telemetry, setTelemetry] = useState<QualifiedTelemetrySnapshot | null>(null);
  const [watchDiagnostic, setWatchDiagnostic] = useState<string>('Vérification de la montre…');

  const getManager = useCallback(() => {
    if (!managerRef.current) {
      const adapter = new WebOrNativeBleTransportAdapter(
        (deviceId, service, payload) => {
          managerRef.current?.handleGattNotification(deviceId, service, payload);
          if (managerRef.current) {
            setTelemetry(managerRef.current.getTelemetrySnapshot());
          }
        },
        (deviceId) => {
          managerRef.current?.handleLinkLost(deviceId, 'Signal Bluetooth interrompu');
          if (managerRef.current) {
            const list = managerRef.current.getDevices();
            setDevices(list);
            onConnectedSensorsChange?.(list.filter((d) => d.state === 'connected'));
          }
        },
      );
      adapterRef.current = adapter;
      managerRef.current = new BleSensorManager({ transport: adapter });
    }
    return managerRef.current;
  }, [onConnectedSensorsChange]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    getManager();
    adapterRef.current
      ?.isAvailable()
      .then((available) => {
        if (!cancelled) setBleAvailable(available);
      })
      .catch(() => {
        if (!cancelled) setBleAvailable(false);
      });

    fetch('/api/watches/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { data?: { status?: string; pairedCount?: number } } | null) => {
        if (cancelled) return;
        const count = json?.data?.pairedCount ?? 0;
        if (count > 0) {
          setWatchDiagnostic(`${count} montre synchronisée · LiveSync prêt`);
        } else {
          const rt = inspectSensorsNativeRuntime();
          setWatchDiagnostic(
            rt.isNativeApp
              ? 'Prêt pour Apple Watch / Wear OS'
              : 'Synchronisation montre active sur l’app iOS/Android ou import .FIT',
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setWatchDiagnostic('Mode autonome prêt (import montre .FIT / HealthKit disponible)');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, getManager]);

  const handleScanBle = async () => {
    setScanning(true);
    try {
      const mgr = getManager();
      const uuids = [
        ...profile.acquisition.bleServices.recommended,
        ...profile.acquisition.bleServices.optional,
      ];
      const kinds = uuids
        .map((u) => UUID_TO_KIND[u])
        .filter((k): k is BleServiceKind => Boolean(k));

      const res = await mgr.scan(
        kinds.length > 0 ? kinds : ['heart_rate', 'cycling_power', 'cycling_sc', 'running_sc'],
      );
      setBleAvailable(res.available);
      setDevices(res.devices);

      // Connexion immédiate au capteur nouvellement sélectionné dans la boîte système
      const newest = res.devices.find((d) => d.state === 'discovered');
      if (newest) {
        setConnectingId(newest.deviceId);
        await mgr.connect(newest.deviceId);
        setConnectingId(null);
        const updated = mgr.getDevices();
        setDevices(updated);
        onConnectedSensorsChange?.(updated.filter((d) => d.state === 'connected'));
      }
    } finally {
      setScanning(false);
    }
  };

  const handleToggleDevice = async (dev: BleSensorDevice) => {
    const mgr = getManager();
    setConnectingId(dev.deviceId);
    try {
      if (dev.state === 'connected') {
        await mgr.disconnect(dev.deviceId);
      } else {
        await mgr.connect(dev.deviceId);
      }
      const updated = mgr.getDevices();
      setDevices(updated);
      onConnectedSensorsChange?.(updated.filter((d) => d.state === 'connected'));
    } finally {
      setConnectingId(null);
    }
  };

  const handleSwitchSource = (target: 'phone' | 'watch') => {
    if (!watchEngineRef.current) {
      watchEngineRef.current = new WatchLiveSyncEngine(recordingSource);
    }
    watchEngineRef.current.handoffSource('preflight', target, 0);
    onChangeRecordingSource(target);
  };

  return (
    <ExplorerNestedSubDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Appareils, Montre & Capteurs"
      subtitle="Connexions matérielles réelles · GPS, Bluetooth GATT & LiveSync"
    >
      <div data-testid="xp20-subdrawer-devices" className="flex flex-col gap-4 pb-2">
        {/* Conseil matériel & capture spécifique à la discipline */}
        {briefing?.specialtyContext?.deviceAdviceFr ? (
          <div
            style={{
              padding: '11px 13px',
              borderRadius: 14,
              background: '#EAF3E9',
              color: '#17402C',
              fontSize: 12.5,
              fontWeight: 600,
              lineHeight: 1.4,
            }}
          >
            {briefing.specialtyContext.deviceAdviceFr}
          </div>
        ) : null}

        {/* 1. Source principale : Téléphone vs Montre */}
        <div className="flex flex-col gap-2">
          <strong style={{ fontSize: 13.5, fontWeight: 700, color: '#172B24' }}>
            Source d’acquisition
          </strong>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'phone' as const, label: 'Téléphone', icon: <Smartphone size={16} aria-hidden="true" /> },
              { id: 'watch' as const, label: 'Montre sport', icon: <Watch size={16} aria-hidden="true" /> },
            ].map((opt) => {
              const active = recordingSource === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSwitchSource(opt.id)}
                  className="xp20-tactile"
                  style={{
                    minHeight: 48,
                    padding: '10px 12px',
                    borderRadius: 14,
                    border: 0,
                    background: active ? '#17402C' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#172B24',
                    boxShadow: active
                      ? '0 6px 16px rgba(23, 64, 44, 0.22)'
                      : 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.14)',
                    fontSize: 13.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    cursor: 'pointer',
                  }}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
          <span style={{ fontSize: 11.5, fontWeight: 500, color: '#56665D' }}>
            {watchDiagnostic}
          </span>
        </div>

        {/* 2. Récepteur GNSS / GPS */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 16,
            background: '#FFFFFF',
            boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div className="flex items-center gap-3">
            <span
              style={{
                width: 36,
                height: 36,
                borderRadius: 11,
                background: gpsReady ? '#EAF3E9' : '#FBF1DC',
                color: gpsReady ? '#3D6038' : '#8F671E',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Radio size={17} aria-hidden="true" />
            </span>
            <div>
              <strong style={{ display: 'block', fontSize: 13.5, fontWeight: 700, color: '#172B24' }}>
                Signal GNSS haute précision
              </strong>
              <span style={{ fontSize: 11.5, fontWeight: 500, color: '#56665D' }}>
                {!profile.acquisition.gpsRequired
                  ? 'Désactivé volontairement pour préserver la batterie'
                  : gpsReady
                    ? `Verrouillé · précision cible ${profile.acquisition.gpsDesiredAccuracyM || 5} m`
                    : locationPermission === 'denied'
                      ? 'Accès position refusé dans le navigateur'
                      : 'En attente d’autorisation GPS'}
              </span>
            </div>
          </div>
          {!gpsReady && profile.acquisition.gpsRequired && onRequestLocation ? (
            <button
              type="button"
              onClick={onRequestLocation}
              style={{
                height: 36,
                padding: '0 13px',
                borderRadius: 999,
                border: 0,
                background: '#17402C',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Activer
            </button>
          ) : null}
        </div>

        {/* 3. Scanner Bluetooth LE GATT Réel */}
        <div
          style={{
            padding: '13px 14px',
            borderRadius: 16,
            background: '#FFFFFF',
            boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.12)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <strong style={{ display: 'block', fontSize: 13.5, fontWeight: 700, color: '#172B24' }}>
                Capteurs Bluetooth LE (GATT)
              </strong>
              <span style={{ fontSize: 11.5, fontWeight: 500, color: '#56665D' }}>
                Ceinture cardio, capteur de puissance, cadence ou foulée
              </span>
            </div>
            <button
              type="button"
              disabled={scanning || bleAvailable === false}
              onClick={() => void handleScanBle()}
              className="xp20-tactile"
              style={{
                height: 38,
                padding: '0 14px',
                borderRadius: 999,
                border: 0,
                background: bleAvailable === false ? '#EDF1EA' : '#226148',
                color: bleAvailable === false ? '#56665D' : '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                cursor: bleAvailable === false ? 'not-allowed' : 'pointer',
                flexShrink: 0,
              }}
            >
              {scanning ? <Loader2 size={14} className="animate-spin" /> : <Bluetooth size={14} />}
              <span>{scanning ? 'Recherche…' : 'Jumeler'}</span>
            </button>
          </div>

          {bleAvailable === false ? (
            <div
              style={{
                padding: '9px 11px',
                borderRadius: 12,
                background: '#F0F5EE',
                color: '#56665D',
                fontSize: 12,
                fontWeight: 500,
              }}
            >
              Ce navigateur n’expose pas Web Bluetooth : ouvre LKDV sur l’app iOS/Android ou Chrome pour jumeler une ceinture cardio / capteur Watts en direct.
            </div>
          ) : null}

          {devices.length > 0 ? (
            <div className="flex flex-col gap-2">
              {devices.map((dev) => {
                const connected = dev.state === 'connected';
                const busy = connectingId === dev.deviceId;
                return (
                  <div
                    key={dev.deviceId}
                    style={{
                      padding: '9px 11px',
                      borderRadius: 12,
                      background: connected ? '#EAF3E9' : '#F5F7F3',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div className="min-w-0">
                      <strong style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#172B24' }}>
                        {dev.name}
                      </strong>
                      <span style={{ fontSize: 11, color: '#56665D', fontVariantNumeric: 'tabular-nums' }}>
                        {connected ? 'Connecté en direct' : dev.state}
                        {dev.batteryPercent !== null ? ` · Batterie ${dev.batteryPercent} %` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleDevice(dev)}
                      style={{
                        height: 32,
                        padding: '0 12px',
                        borderRadius: 999,
                        border: 0,
                        background: connected ? '#FFFFFF' : '#17402C',
                        color: connected ? '#17402C' : '#FFFFFF',
                        fontSize: 11.5,
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        cursor: 'pointer',
                      }}
                    >
                      {connected ? <Check size={12} /> : null}
                      {busy ? '…' : connected ? 'Actif' : 'Connecter'}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* Flux télémétrique temps réel si un capteur émet */}
          {telemetry && (telemetry.heartRateBpm.value !== null || telemetry.powerWatts.value !== null || telemetry.cadenceRpm.value !== null) ? (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div style={{ padding: '8px', borderRadius: 11, background: '#F5F7F3', textAlign: 'center' }}>
                <HeartPulse size={14} color="#85261E" className="mx-auto mb-1" />
                <strong style={{ fontSize: 14, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                  {telemetry.heartRateBpm.value ?? '—'} bpm
                </strong>
              </div>
              <div style={{ padding: '8px', borderRadius: 11, background: '#F5F7F3', textAlign: 'center' }}>
                <Zap size={14} color="#8F671E" className="mx-auto mb-1" />
                <strong style={{ fontSize: 14, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                  {telemetry.powerWatts.value ?? '—'} W
                </strong>
              </div>
              <div style={{ padding: '8px', borderRadius: 11, background: '#F5F7F3', textAlign: 'center' }}>
                <Activity size={14} color="#226148" className="mx-auto mb-1" />
                <strong style={{ fontSize: 14, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                  {telemetry.cadenceRpm.value ?? '—'} rpm
                </strong>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </ExplorerNestedSubDrawer>
  );
}
