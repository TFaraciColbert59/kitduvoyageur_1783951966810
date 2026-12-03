'use client';

import React, { useMemo } from 'react';
import { Check } from 'lucide-react';
import { resolvePolymorphicActivitySlots } from '@/lib/activity-intelligence';
import type { ActivityProfileSpec } from '../../specs/activityProfileSpec.types';
import { formatPrimarySpeedMetric } from '../../specs/resolveActivityProfile';
import { resolveActivityMapProfile } from '../activityMapSync';
import { TelemetryNumber, TelemetryNumberGroup } from '../primitives/TelemetryNumber';
import '@/styles/explorer-activity-lkdv.css';

export interface LiveTelemetrySnapshot {
  distanceM: number;
  movingS: number;
  elevGainM: number;
  elevLossM?: number;
  altitudeM?: number | null;
  heartRateBpm?: number | null;
  cadenceRpm?: number | null;
  powerW?: number | null;
  gradePct?: number | null;
  gapPaceMinKm?: number | null;
  co2SavedG?: number | null;
}

export interface GpsCockpitGridProps {
  profile: ActivityProfileSpec;
  telemetry: LiveTelemetrySnapshot;
  units?: 'metric' | 'imperial';
  customFieldOrder?: readonly string[] | null;
  layerVisibility?: Record<string, boolean>;
  onToggleLayer?: (layerId: string) => void;
}

export const COCKPIT_FIELD_LABELS: Record<string, string> = {
  distance: 'Distance',
  duration: 'Durée',
  elev_gain: 'Dénivelé +',
  elev_loss: 'Dénivelé −',
  altitude: 'Altitude',
  pace_or_speed: 'Allure / Vitesse',
  gap: 'Allure GAP',
  vam: 'VAM',
  heart_rate: 'Fréq. cardiaque',
  cadence: 'Cadence',
  power: 'Puissance',
  grade: 'Pente',
  co2_saved: 'CO₂ évité',
};

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GpsCockpitGrid({
  profile,
  telemetry,
  units = 'metric',
  customFieldOrder = null,
  layerVisibility,
  onToggleLayer,
}: GpsCockpitGridProps) {
  const fields = (
    customFieldOrder && customFieldOrder.length > 0
      ? customFieldOrder
      : profile.ui.cockpitGridFields
  ).slice(0, 6);

  const briefing = useMemo(
    () => resolvePolymorphicActivitySlots(profile.identity.slugId),
    [profile.identity.slugId],
  );
  const mapSyncProfile = useMemo(
    () => resolveActivityMapProfile(profile.identity.slugId),
    [profile.identity.slugId],
  );

  const primarySpeed = formatPrimarySpeedMetric(profile, {
    distanceM: telemetry.distanceM,
    movingS: telemetry.movingS,
    elevGainM: telemetry.elevGainM,
    powerW: telemetry.powerW,
    units,
  });

  const renderFieldValue = (fieldId: string): React.ReactNode => {
    switch (fieldId) {
      case 'distance': {
        const val =
          units === 'imperial'
            ? Number((telemetry.distanceM / 1609.344).toFixed(2))
            : Number((telemetry.distanceM / 1000).toFixed(2));
        return (
          <TelemetryNumber
            value={val}
            decimals={2}
            suffix={units === 'imperial' ? ' mi' : ' km'}
          />
        );
      }
      case 'duration':
        return <span>{formatClock(telemetry.movingS)}</span>;
      case 'elev_gain':
        return <TelemetryNumber value={Math.round(telemetry.elevGainM)} prefix="+" suffix=" m" />;
      case 'elev_loss':
        return (
          <TelemetryNumber value={Math.round(telemetry.elevLossM ?? 0)} prefix="−" suffix=" m" />
        );
      case 'altitude':
        return (
          <TelemetryNumber
            value={
              telemetry.altitudeM !== null && telemetry.altitudeM !== undefined
                ? Math.round(telemetry.altitudeM)
                : 0
            }
            suffix=" m"
          />
        );
      case 'heart_rate':
        return (
          <TelemetryNumber
            value={telemetry.heartRateBpm ? Math.round(telemetry.heartRateBpm) : 0}
            suffix=" bpm"
          />
        );
      case 'cadence':
        return (
          <TelemetryNumber
            value={telemetry.cadenceRpm ? Math.round(telemetry.cadenceRpm) : 0}
            suffix=" rpm"
          />
        );
      case 'power':
        return (
          <TelemetryNumber
            value={telemetry.powerW ? Math.round(telemetry.powerW) : 0}
            suffix=" W"
          />
        );
      case 'grade':
        return telemetry.gradePct !== null && telemetry.gradePct !== undefined ? (
          <TelemetryNumber value={Number(telemetry.gradePct.toFixed(1))} decimals={1} suffix=" %" />
        ) : (
          <span>0,0 %</span>
        );
      case 'vam': {
        const vam =
          telemetry.movingS >= 30 && telemetry.elevGainM > 0
            ? Math.round(telemetry.elevGainM / (telemetry.movingS / 3600))
            : 0;
        return <TelemetryNumber value={vam} suffix=" m/h" />;
      }
      case 'co2_saved':
        return (
          <TelemetryNumber
            value={Number(((telemetry.co2SavedG ?? 0) / 1000).toFixed(2))}
            decimals={2}
            suffix=" kg"
          />
        );
      case 'gap':
        return telemetry.gapPaceMinKm ? (
          <span>{telemetry.gapPaceMinKm.toFixed(2)} /km</span>
        ) : (
          <span>
            {primarySpeed.valueText} {primarySpeed.unitLabel}
          </span>
        );
      default:
        return (
          <span>
            {primarySpeed.valueText} <span className="text-[12px]">{primarySpeed.unitLabel}</span>
          </span>
        );
    }
  };

  return (
    <TelemetryNumberGroup>
      <div className="flex flex-col gap-2">
        {briefing.specialtyContext ? (
          <div
            data-testid="xp20-cockpit-specialty-strip"
            className="rounded-2xl px-3 py-2"
            style={{
              background: '#EAF3E9',
              boxShadow: 'inset 0 0 0 0.5px rgba(23, 64, 44, 0.14)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <strong style={{ fontSize: 12, fontWeight: 800, color: '#17402C' }}>
                {briefing.specialtyContext.familyCockpitTitleFr}
              </strong>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#3D6038' }}>
                {profile.identity.shortLabelFr}
              </span>
            </div>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {briefing.specialtyContext.familyCockpitMetrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl px-2 py-1 text-center"
                  style={{ background: 'rgba(255, 255, 255, 0.84)' }}
                >
                  <span style={{ display: 'block', fontSize: 10, fontWeight: 600, color: '#56665D' }}>
                    {m.label}
                  </span>
                  <strong
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: '#172B24',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {m.value}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div
          data-testid="xp20-cockpit-grid"
          data-base-ui-swipe-ignore="x"
          className="grid grid-cols-2 gap-2"
        >
          {fields.map((fieldId) => (
            <div key={fieldId} className="lkdv-act-kpi" style={{ padding: '10px 12px' }}>
              <small>{COCKPIT_FIELD_LABELS[fieldId] ?? fieldId}</small>
              <strong
                className="mt-1 text-[20px] font-black leading-tight tracking-tight"
                style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--label, #172B24)' }}
              >
                {renderFieldValue(fieldId)}
              </strong>
            </div>
          ))}
        </div>

        {/* Filtres carte 3D contextuels accessibles en 1 tap pendant le suivi live */}
        {onToggleLayer && layerVisibility ? (
          <div className="lkdv-act-chip-row pt-0.5" data-testid="xp20-live-map-filters">
            {mapSyncProfile.quickFilterChips.slice(0, 4).map((chip) => {
              const active = layerVisibility[chip.layerKey] === true;
              const toneCls =
                chip.accentTone === 'danger'
                  ? 'is-danger'
                  : chip.accentTone === 'sky'
                    ? 'is-sky'
                    : chip.accentTone === 'amber'
                      ? 'is-amber'
                      : '';
              return (
                <button
                  key={chip.layerKey}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleLayer(chip.layerKey)}
                  className={`lkdv-act-chip ${toneCls}`}
                >
                  {active ? <Check size={12} aria-hidden="true" /> : null}
                  <span>{chip.labelFr}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </TelemetryNumberGroup>
  );
}
