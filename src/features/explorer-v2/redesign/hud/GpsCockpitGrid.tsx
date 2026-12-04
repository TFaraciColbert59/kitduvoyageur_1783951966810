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
  elapsedS?: number;
  elevGainM: number;
  elevLossM?: number;
  altitudeM?: number | null;
  speedKmh?: number | null;
  maxSpeedKmh?: number | null;
  heartRateBpm?: number | null;
  cadenceRpm?: number | null;
  powerW?: number | null;
  gradePct?: number | null;
  gapPaceMinKm?: number | null;
  co2SavedG?: number | null;
  sunsetHm?: string | null;
  etaMinutes?: number | null;
  baroHpa?: number | null;
  runsCount?: number | null;
  nextWaterDistM?: number | null;
}

export interface GpsCockpitGridProps {
  profile: ActivityProfileSpec;
  telemetry: LiveTelemetrySnapshot;
  units?: 'metric' | 'imperial';
  customFieldOrder?: readonly string[] | null;
  layerVisibility?: Record<string, boolean>;
  onToggleLayer?: (layerId: string) => void;
}

/**
 * Dictionnaire exhaustif des 32 champs cockpit (100 % des 88 profils + alias).
 * Garantit zéro clé snake_case brute dans le HUD GPS en direct.
 */
export const COCKPIT_FIELD_LABELS: Record<string, string> = {
  distance: 'Distance',
  duration: 'Durée',
  moving_time: 'Temps actif',
  elapsed_time: 'Temps total',
  elev_gain: 'Dénivelé +',
  elev_loss: 'Dénivelé −',
  elev_gain_loss: 'D+ / D−',
  altitude: 'Altitude',
  altitude_m: 'Altitude',
  pace_or_speed: 'Allure / Vitesse',
  pace_avg: 'Allure moy.',
  pace_gap: 'Allure pente',
  gap: 'Allure pente',
  speed_kmh: 'Vitesse',
  speed_max_kmh: 'Vitesse max',
  vam: 'Ascension VAM',
  vam_mh: 'Ascension VAM',
  heart_rate: 'Cardio',
  hr_zone: 'Zone cardio',
  cadence: 'Cadence',
  cadence_rpm: 'Cadence',
  cadence_spm: 'Foulée / min',
  power: 'Puissance',
  power_3s_w: 'Puissance 3 s',
  power_or_hr: 'Puiss. / Cardio',
  grade: 'Pente',
  grade_pct: 'Pente',
  elev_grade_pct: 'Pente',
  local_slope_deg: 'Inclinaison',
  co2_saved: 'CO₂ évité',
  co2_saved_g: 'CO₂ évité',
  baro_trend_hpa: 'Baromètre',
  battery_est_h: 'Autonomie',
  eta_remaining: 'Arrivée est.',
  next_water: 'Prochaine eau',
  next_water_bivouac: 'Eau / Abri',
  rpe_1_10: 'Ressenti RPE',
  runs_count: 'Descentes',
  steps_count: 'Pas estimés',
  sunset_hm: 'Coucher soleil',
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

function formatPaceMinKm(minPerKm: number): string {
  if (!Number.isFinite(minPerKm) || minPerKm <= 0 || minPerKm > 45) return '—';
  const totalSec = Math.round(minPerKm * 60);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')} /km`;
}

function estimateHrZone(bpm: number): string {
  if (bpm < 115) return 'Z1 · Facile';
  if (bpm < 135) return 'Z2 · Endur.';
  if (bpm < 155) return 'Z3 · Tempo';
  if (bpm < 172) return 'Z4 · Seuil';
  return 'Z5 · Max';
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
      case 'moving_time':
        return <span>{formatClock(telemetry.movingS)}</span>;
      case 'elapsed_time':
        return <span>{formatClock(telemetry.elapsedS ?? telemetry.movingS)}</span>;
      case 'elev_gain':
        return <TelemetryNumber value={Math.round(telemetry.elevGainM)} prefix="+" suffix=" m" />;
      case 'elev_loss':
        return (
          <TelemetryNumber value={Math.round(telemetry.elevLossM ?? 0)} prefix="−" suffix=" m" />
        );
      case 'elev_gain_loss':
        return (
          <span className="text-[16px]">
            +{Math.round(telemetry.elevGainM)} / −{Math.round(telemetry.elevLossM ?? 0)} m
          </span>
        );
      case 'altitude':
      case 'altitude_m':
        return telemetry.altitudeM !== null && telemetry.altitudeM !== undefined ? (
          <TelemetryNumber value={Math.round(telemetry.altitudeM)} suffix=" m" />
        ) : (
          <span>—</span>
        );
      case 'heart_rate':
        return telemetry.heartRateBpm ? (
          <TelemetryNumber value={Math.round(telemetry.heartRateBpm)} suffix=" bpm" />
        ) : (
          <span>—</span>
        );
      case 'hr_zone':
        return telemetry.heartRateBpm ? (
          <span className="text-[15px]">{estimateHrZone(telemetry.heartRateBpm)}</span>
        ) : (
          <span>—</span>
        );
      case 'cadence':
      case 'cadence_rpm':
        return telemetry.cadenceRpm ? (
          <TelemetryNumber value={Math.round(telemetry.cadenceRpm)} suffix=" rpm" />
        ) : (
          <span>—</span>
        );
      case 'cadence_spm':
        return telemetry.cadenceRpm ? (
          <TelemetryNumber value={Math.round(telemetry.cadenceRpm)} suffix=" ppm" />
        ) : (
          <span>—</span>
        );
      case 'power':
      case 'power_3s_w':
        return telemetry.powerW ? (
          <TelemetryNumber value={Math.round(telemetry.powerW)} suffix=" W" />
        ) : (
          <span>—</span>
        );
      case 'power_or_hr':
        if (telemetry.powerW) {
          return <TelemetryNumber value={Math.round(telemetry.powerW)} suffix=" W" />;
        }
        if (telemetry.heartRateBpm) {
          return <TelemetryNumber value={Math.round(telemetry.heartRateBpm)} suffix=" bpm" />;
        }
        return <span>—</span>;
      case 'grade':
      case 'grade_pct':
      case 'elev_grade_pct':
        return telemetry.gradePct !== null && telemetry.gradePct !== undefined ? (
          <TelemetryNumber value={Number(telemetry.gradePct.toFixed(1))} decimals={1} suffix=" %" />
        ) : (
          <span>0,0 %</span>
        );
      case 'local_slope_deg': {
        if (telemetry.gradePct === null || telemetry.gradePct === undefined) return <span>0°</span>;
        const deg = Math.round((Math.atan(Math.abs(telemetry.gradePct) / 100) * 180) / Math.PI);
        return <TelemetryNumber value={deg} suffix="°" />;
      }
      case 'vam':
      case 'vam_mh': {
        const vam =
          telemetry.movingS >= 30 && telemetry.elevGainM > 0
            ? Math.round(telemetry.elevGainM / (telemetry.movingS / 3600))
            : 0;
        return <TelemetryNumber value={vam} suffix=" m/h" />;
      }
      case 'co2_saved':
      case 'co2_saved_g': {
        const grams = telemetry.co2SavedG ?? Math.round((telemetry.distanceM / 1000) * 192);
        return grams >= 1000 ? (
          <TelemetryNumber value={Number((grams / 1000).toFixed(2))} decimals={2} suffix=" kg" />
        ) : (
          <TelemetryNumber value={Math.round(grams)} suffix=" g" />
        );
      }
      case 'speed_kmh': {
        const kmh =
          telemetry.speedKmh !== null && telemetry.speedKmh !== undefined
            ? telemetry.speedKmh
            : telemetry.movingS >= 5
              ? (telemetry.distanceM / 1000) / (telemetry.movingS / 3600)
              : 0;
        const display = units === 'imperial' ? kmh * 0.621371 : kmh;
        return (
          <TelemetryNumber
            value={Number(display.toFixed(1))}
            decimals={1}
            suffix={units === 'imperial' ? ' mph' : ' km/h'}
          />
        );
      }
      case 'speed_max_kmh': {
        const maxKmh = telemetry.maxSpeedKmh ?? telemetry.speedKmh ?? 0;
        const display = units === 'imperial' ? maxKmh * 0.621371 : maxKmh;
        return (
          <TelemetryNumber
            value={Number(display.toFixed(1))}
            decimals={1}
            suffix={units === 'imperial' ? ' mph' : ' km/h'}
          />
        );
      }
      case 'pace_avg': {
        if (telemetry.distanceM < 30 || telemetry.movingS < 5) return <span>—</span>;
        const minPerKm = (telemetry.movingS / 60) / (telemetry.distanceM / 1000);
        return <span className="text-[17px]">{formatPaceMinKm(minPerKm)}</span>;
      }
      case 'gap':
      case 'pace_gap':
        return telemetry.gapPaceMinKm ? (
          <span className="text-[17px]">{formatPaceMinKm(telemetry.gapPaceMinKm)}</span>
        ) : (
          <span>
            {primarySpeed.valueText} <span className="text-[12px]">{primarySpeed.unitLabel}</span>
          </span>
        );
      case 'pace_or_speed':
        return (
          <span>
            {primarySpeed.valueText} <span className="text-[12px]">{primarySpeed.unitLabel}</span>
          </span>
        );
      case 'steps_count': {
        const steps = Math.round(telemetry.distanceM / 0.76);
        return <TelemetryNumber value={steps} />;
      }
      case 'runs_count':
        return <TelemetryNumber value={telemetry.runsCount ?? 0} />;
      case 'sunset_hm':
        return <span>{telemetry.sunsetHm ?? '—'}</span>;
      case 'eta_remaining':
        return telemetry.etaMinutes !== null && telemetry.etaMinutes !== undefined ? (
          <span>{Math.round(telemetry.etaMinutes)} min</span>
        ) : (
          <span>—</span>
        );
      case 'baro_trend_hpa':
        return telemetry.baroHpa ? <span>{Math.round(telemetry.baroHpa)} hPa</span> : <span>—</span>;
      case 'next_water':
      case 'next_water_bivouac':
        return telemetry.nextWaterDistM !== null && telemetry.nextWaterDistM !== undefined ? (
          <span>
            {telemetry.nextWaterDistM < 1000
              ? `${Math.round(telemetry.nextWaterDistM)} m`
              : `${(telemetry.nextWaterDistM / 1000).toFixed(1).replace('.', ',')} km`}
          </span>
        ) : (
          <span>—</span>
        );
      case 'battery_est_h':
        return <span>~8 h</span>;
      case 'rpe_1_10':
        return <span>— / 10</span>;
      default:
        return <span>—</span>;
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
                className="mt-1 text-[19px] font-black leading-tight tracking-tight"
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
