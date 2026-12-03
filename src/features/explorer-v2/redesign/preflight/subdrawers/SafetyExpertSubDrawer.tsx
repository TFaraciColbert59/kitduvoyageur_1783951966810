'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Gauge,
  PauseCircle,
  PhoneCall,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { buildOfflineSosCard } from '@/brains/agents/08-safety-sos-live';
import type { PolymorphicActivityBriefing } from '@/lib/activity-intelligence';
import type { ActivityProfileSpec } from '../../../specs/activityProfileSpec.types';
import { ExplorerNestedSubDrawer } from '../../primitives/ExplorerNestedSubDrawer';
import { IosToggleSwitch } from '../../primitives/IosGlassControls';

export interface PreFlightExpertSettings {
  beaconEnabled: boolean;
  epzRadiusM: number;
  autoPauseEnabled: boolean;
  voiceGuidanceEnabled: boolean;
  baroAutoCalibrate: boolean;
  selectedBleSensors: string[];
}

export interface SafetyExpertSubDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: ActivityProfileSpec;
  briefing: PolymorphicActivityBriefing;
  settings: PreFlightExpertSettings;
  onChangeSettings: (patch: Partial<PreFlightExpertSettings>) => void;
  centerCoords?: [number, number] | null;
  offlineReady?: boolean;
  onDownloadOffline?: () => void;
}

const EPZ_RADII = [0, 200, 500, 1000] as const;

/**
 * Sous-Drawer 4 : Sécurité Vitale, Balise Live (`/api/live-tracking`), Offline, EPZ & Physique d'Acquisition.
 */
export function SafetyExpertSubDrawer({
  open,
  onOpenChange,
  profile,
  briefing,
  settings,
  onChangeSettings,
  centerCoords = null,
  offlineReady = false,
  onDownloadOffline,
}: SafetyExpertSubDrawerProps) {
  const [liveStatusLabel, setLiveStatusLabel] = useState<string>('Lien chiffré SHA-256 révocable');

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch('/api/live-tracking/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { data?: { contactsCount?: number } } | null) => {
        if (cancelled) return;
        const c = json?.data?.contactsCount;
        if (typeof c === 'number' && c > 0) {
          setLiveStatusLabel(`${c} contact(s) d’urgence configuré(s) · lien révocable`);
        }
      })
      .catch(() => {
        /* Hors-ligne : conserve le libellé local */
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const sosCard = centerCoords
    ? buildOfflineSosCard({ lat: centerCoords[1], lon: centerCoords[0] })
    : null;

  const isMaritime = profile.environment.emergencyProtocol === 'maritime_cross_196';
  const emergencyMeta = briefing.specialtyContext?.emergencyNumber ?? {
    label: isMaritime ? 'CROSS Mer 196' : 'Urgences 112',
    tel: isMaritime ? 'tel://196' : 'tel://112',
  };
  const [checkedSafetyItems, setCheckedSafetyItems] = useState<number[]>([]);
  const lockAutoPause = profile.algorithms.autoPause.lockDisabledBySafety;

  return (
    <ExplorerNestedSubDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Sécurité, Balise & Réglages"
      subtitle={briefing.safetyRedFlagBanner.titleFr}
    >
      <div data-testid="xp20-subdrawer-safety" className="flex flex-col gap-4 pb-2">
        {/* 1. Règle vitale du sport & Secours directs 112 / 196 / SMS 114 */}
        <div
          style={{
            padding: '12px 13px',
            borderRadius: 16,
            background:
              briefing.safetyRedFlagBanner.status === 'veto_red'
                ? '#F5DDD9'
                : briefing.safetyRedFlagBanner.status === 'caution_amber'
                  ? '#FBF1DC'
                  : '#EAF3E9',
            color:
              briefing.safetyRedFlagBanner.status === 'veto_red'
                ? '#85261E'
                : briefing.safetyRedFlagBanner.status === 'caution_amber'
                  ? '#8F671E'
                  : '#3D6038',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <strong style={{ display: 'block', fontSize: 13.5, fontWeight: 800 }}>
                {briefing.safetyRedFlagBanner.titleFr}
              </strong>
              <span style={{ display: 'block', marginTop: 2, fontSize: 12, fontWeight: 500, color: '#172B24' }}>
                {briefing.safetyRedFlagBanner.detailFr}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={emergencyMeta.tel}
              style={{
                height: 36,
                padding: '0 13px',
                borderRadius: 999,
                background: '#85261E',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                textDecoration: 'none',
              }}
            >
              <PhoneCall size={13} aria-hidden="true" />
              <span>{emergencyMeta.label}</span>
            </a>
            {sosCard ? (
              <a
                href={`sms:114?body=${encodeURIComponent(sosCard.sms114Body)}`}
                style={{
                  height: 36,
                  padding: '0 13px',
                  borderRadius: 999,
                  background: '#FFFFFF',
                  color: '#172B24',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  textDecoration: 'none',
                }}
              >
                <span>SMS 114 ({sosCard.dd})</span>
              </a>
            ) : null}
          </div>
        </div>

        {/* Check-list sécurité interactive propre à la discipline */}
        {briefing.specialtyContext?.safetyChecklistFr?.length ? (
          <div className="flex flex-col gap-2">
            <strong style={{ fontSize: 13.5, fontWeight: 700, color: '#172B24' }}>
              Contrôle avant départ · {profile.identity.shortLabelFr}
            </strong>
            {briefing.specialtyContext.safetyChecklistFr.map((rule, idx) => {
              const ok = checkedSafetyItems.includes(idx);
              return (
                <button
                  key={rule}
                  type="button"
                  onClick={() =>
                    setCheckedSafetyItems((prev) =>
                      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx],
                    )
                  }
                  className="xp20-tactile"
                  style={{
                    minHeight: 44,
                    padding: '9px 12px',
                    borderRadius: 13,
                    border: 0,
                    background: ok ? '#EAF3E9' : '#FFFFFF',
                    boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: '#172B24', lineHeight: 1.35 }}>
                    {rule}
                  </span>
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 999,
                      background: ok ? '#17402C' : '#F0F5EE',
                      color: ok ? '#FFFFFF' : 'transparent',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Check size={13} aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {/* 2. Balise Suivi en Direct & Cartes Offline */}
        <div className="flex flex-col gap-2.5">
          <IosToggleSwitch
            checked={settings.beaconEnabled}
            onToggle={() => onChangeSettings({ beaconEnabled: !settings.beaconEnabled })}
            icon={<Radio size={16} />}
            label="Balise Suivi en Direct"
            description={liveStatusLabel}
          />

          {offlineReady ? (
            <div
              style={{
                minHeight: 48,
                padding: '10px 13px',
                borderRadius: 15,
                background: '#EAF3E9',
                color: '#3D6038',
                fontSize: 13,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Check size={16} aria-hidden="true" />
              <span>Cartes topographiques du secteur en cache hors-ligne</span>
            </div>
          ) : onDownloadOffline ? (
            <button
              type="button"
              onClick={onDownloadOffline}
              className="xp20-tactile"
              style={{
                height: 46,
                borderRadius: 15,
                border: 0,
                background: '#17402C',
                color: '#FFFFFF',
                fontSize: 13.5,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
              }}
            >
              <Download size={15} aria-hidden="true" />
              <span>Mettre en cache le secteur hors-ligne ({profile.acquisition.offlineTilePreloadRadiusKm} km)</span>
            </button>
          ) : null}
        </div>

        {/* 3. Zone de confidentialité domicile EPZ */}
        <div className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-1.5 text-[13px] font-bold" style={{ color: '#172B24' }}>
            <ShieldCheck size={15} color="#17402C" aria-hidden="true" />
            <span>Masquage départ / domicile (EPZ)</span>
          </div>
          <div
            role="radiogroup"
            aria-label="Rayon EPZ"
            className="grid grid-cols-4 gap-1.5 rounded-2xl p-1"
            style={{ background: '#F0F5EE' }}
          >
            {EPZ_RADII.map((r) => {
              const selected = settings.epzRadiusM === r;
              return (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChangeSettings({ epzRadiusM: r })}
                  style={{
                    height: 38,
                    borderRadius: 12,
                    border: 0,
                    background: selected ? '#FFFFFF' : 'transparent',
                    color: selected ? '#17402C' : '#56665D',
                    fontSize: 12.5,
                    fontWeight: selected ? 800 : 600,
                    boxShadow: selected ? '0 2px 8px rgba(16, 32, 25, 0.1)' : 'none',
                    cursor: 'pointer',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {r === 0 ? 'Off' : `${r} m`}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Réglages physiques experts (Baromètre DEM, Auto-Pause, Audio) */}
        <div className="flex flex-col gap-2">
          {profile.acquisition.barometer.enabled ? (
            <IosToggleSwitch
              checked={settings.baroAutoCalibrate}
              onToggle={() => onChangeSettings({ baroAutoCalibrate: !settings.baroAutoCalibrate })}
              icon={<Gauge size={16} />}
              label="Recalage barométrique sur relief DEM"
              description={`Hystérésis ${profile.acquisition.barometer.hysteresisM} m · anti-dérive météo`}
            />
          ) : null}

          <IosToggleSwitch
            checked={lockAutoPause ? false : settings.autoPauseEnabled}
            onToggle={() => {
              if (!lockAutoPause) {
                onChangeSettings({ autoPauseEnabled: !settings.autoPauseEnabled });
              }
            }}
            icon={<PauseCircle size={16} />}
            label="Auto-Pause intelligente"
            description={
              lockAutoPause
                ? 'Verrouillée OFF par sécurité montagne/aérienne (trace continue garantie)'
                : `Pause sous ${(profile.algorithms.autoPause.speedThresholdMs * 3.6).toFixed(1)} km/h`
            }
          />

          <IosToggleSwitch
            checked={settings.voiceGuidanceEnabled}
            onToggle={() => onChangeSettings({ voiceGuidanceEnabled: !settings.voiceGuidanceEnabled })}
            icon={<Volume2 size={16} />}
            label="Retours vocaux en poche"
            description={
              profile.ui.voiceAnnouncementIntervalKmOrMin.unit === 'none'
                ? 'Alertes sécurité uniquement'
                : `Bilan vocal tous les ${profile.ui.voiceAnnouncementIntervalKmOrMin.step} ${profile.ui.voiceAnnouncementIntervalKmOrMin.unit}`
            }
          />
        </div>
      </div>
    </ExplorerNestedSubDrawer>
  );
}
