'use client';

import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Backpack,
  BatteryCharging,
  Bike,
  Bluetooth,
  Check,
  ChevronRight,
  CloudSun,
  Compass,
  Dog,
  Droplets,
  Eye,
  Flame,
  Gauge,
  Loader2,
  Mountain,
  Play,
  Radio,
  RefreshCw,
  Route,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Timer,
  Watch,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { buildExplorerTwinV1, evaluateCortex } from '@/brains';
import { CortexProposalPill } from '@/brains/proposals/CortexProposalPill';
import { StackSlideView } from '@/components/carnet/v2/CarnetDrawerMotion';
import type { BleSensorDevice } from '@/features/sensors';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import {
  computeSurfEnergyAndStars,
  resolvePolymorphicActivitySlots,
  type ActivityEnvironmentSnapshot,
  type PreFlightTileIconKey,
} from '@/lib/activity-intelligence';
import { resolveActivityProfile } from '../specs/resolveActivityProfile';
import type { Sport } from '../state/types';
import { ActivityVisualDial } from './primitives/ActivityVisualDial';
import { renderSportIcon } from './primitives/IosGlassControls';
import type { AvailableKitSummary } from './preflight/subdrawers/GearKitSubDrawer';
import type { PreFlightExpertSettings } from './preflight/subdrawers/SafetyExpertSubDrawer';

const LazyConditionsLiveSubDrawer = lazy(() =>
  import('./preflight/subdrawers/ConditionsLiveSubDrawer').then((m) => ({
    default: m.ConditionsLiveSubDrawer,
  })),
);

const LazyDevicesSensorsSubDrawer = lazy(() =>
  import('./preflight/subdrawers/DevicesSensorsSubDrawer').then((m) => ({
    default: m.DevicesSensorsSubDrawer,
  })),
);

const LazyGearKitSubDrawer = lazy(() =>
  import('./preflight/subdrawers/GearKitSubDrawer').then((m) => ({
    default: m.GearKitSubDrawer,
  })),
);

const LazySafetyExpertSubDrawer = lazy(() =>
  import('./preflight/subdrawers/SafetyExpertSubDrawer').then((m) => ({
    default: m.SafetyExpertSubDrawer,
  })),
);

export type ActivePreFlightSubDrawer = 'conditions' | 'devices' | 'gear' | 'safety' | null;

export interface ExplorerPreFlightSheetProps {
  sport: Sport;
  catalogSlug?: string | null;
  centerCoords?: [number, number] | null;
  onChangeSport: (sport: Sport) => void;
  routeName?: string | null;
  routeDistanceKm?: number | null;
  routeElevGainM?: number | null;
  routeStatus?: 'idle' | 'loading' | 'ready' | 'unavailable';
  onClearRoute?: () => void;
  onRetryRoute?: () => void;
  kitLabel?: string | null;
  packWeightKg?: number | null;
  availableKits?: readonly AvailableKitSummary[];
  selectedKitId?: string | null;
  onSelectKit?: (kitId: string | null) => void;
  onOpenKitPicker?: () => void;
  gpsReady: boolean;
  locationPermission?: string;
  onRequestLocation?: () => void;
  weatherSummary?: string | null;
  sunsetHm?: string | null;
  offlineReady?: boolean;
  onDownloadOffline?: () => void;
  onLaunch: (opts: { express?: boolean }) => void;
  onBack: () => void;
  onClose: () => void;
}

function formatKm(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '0 km';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace('.', ',')} km`;
}

const TILE_TONE_STYLES = {
  green: { bg: '#EAF3E9', color: '#17402C' },
  amber: { bg: '#FBF1DC', color: '#8F671E' },
  red: { bg: '#F5DDD9', color: '#85261E' },
  sky: { bg: '#DDE7EE', color: '#2C4C5E' },
} as const;

function renderTileIcon(icon: PreFlightTileIconKey) {
  switch (icon) {
    case 'snowflake':
      return <Snowflake size={15} aria-hidden="true" />;
    case 'mountain':
      return <Mountain size={15} aria-hidden="true" />;
    case 'wind':
      return <Wind size={15} aria-hidden="true" />;
    case 'compass':
      return <Compass size={15} aria-hidden="true" />;
    case 'gauge':
      return <Gauge size={15} aria-hidden="true" />;
    case 'flame':
      return <Flame size={15} aria-hidden="true" />;
    case 'droplets':
      return <Droplets size={15} aria-hidden="true" />;
    case 'activity':
      return <Activity size={15} aria-hidden="true" />;
    case 'timer':
      return <Timer size={15} aria-hidden="true" />;
    case 'dog':
      return <Dog size={15} aria-hidden="true" />;
    case 'bike':
      return <Bike size={15} aria-hidden="true" />;
    case 'battery':
      return <BatteryCharging size={15} aria-hidden="true" />;
    case 'wrench':
      return <Wrench size={15} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck size={15} aria-hidden="true" />;
    case 'radio':
      return <Radio size={15} aria-hidden="true" />;
    case 'watch':
      return <Watch size={15} aria-hidden="true" />;
    case 'backpack':
      return <Backpack size={15} aria-hidden="true" />;
    case 'eye':
      return <Eye size={15} aria-hidden="true" />;
    case 'zap':
      return <Zap size={15} aria-hidden="true" />;
    default:
      return <CloudSun size={15} aria-hidden="true" />;
  }
}

/**
 * Cockpit Pré-Départ « Instrument Spatial Liquid Glass » :
 * - 1 sélection = 100 % focus dessus (zéro renvoi vers d'autres activités, zéro × redondant).
 * - Visuel > Écriture : Cadran géométrique SVG 60 FPS + 4 tuiles interactives ouvrant 4 vrais sous-drawers
 *   (Conditions/Webcams/Outils, Capteurs BLE GATT & Montres, Sac & Taxonomie, Sécurité & Balise Live).
 * - Automatisation maximale : suggestions proactives 1-tap `LKDV Cortex` (13 agents).
 */
export function ExplorerPreFlightSheet({
  sport,
  catalogSlug = null,
  centerCoords = null,
  routeName = null,
  routeDistanceKm = null,
  routeElevGainM = null,
  routeStatus = 'idle',
  onClearRoute,
  onRetryRoute,
  kitLabel = null,
  packWeightKg = null,
  availableKits = [],
  selectedKitId = null,
  onSelectKit,
  gpsReady,
  locationPermission = 'prompt',
  onRequestLocation,
  weatherSummary = null,
  sunsetHm = null,
  offlineReady = false,
  onDownloadOffline,
  onLaunch,
  onBack,
}: ExplorerPreFlightSheetProps) {
  const { haptic } = useHapticFeedback();
  const activeProfile = useMemo(
    () => resolveActivityProfile(catalogSlug || sport),
    [catalogSlug, sport],
  );

  const [activeSubDrawer, setActiveSubDrawer] = useState<ActivePreFlightSubDrawer>(null);
  const [liveSnapshot, setLiveSnapshot] = useState<ActivityEnvironmentSnapshot>({});
  const [vanPitchDeg, setVanPitchDeg] = useState<number>(-1.8);
  const [vanRollDeg, setVanRollDeg] = useState<number>(1.2);
  const [trackLane, setTrackLane] = useState<number>(1);
  const [selectedPulseTags, setSelectedPulseTags] = useState<string[]>([]);
  const [connectedSensors, setConnectedSensors] = useState<BleSensorDevice[]>([]);

  const baseBriefing = useMemo(
    () => resolvePolymorphicActivitySlots(activeProfile.identity.slugId),
    [activeProfile.identity.slugId],
  );
  const isWatchNoPhone = baseBriefing.captureArchetype === 'WATCH_FIRST_NO_PHONE';
  const isUndergroundNoGps = baseBriefing.captureArchetype === 'UNDERGROUND_NO_GPS';

  const [recordingSource, setRecordingSource] = useState<'phone' | 'watch'>(() =>
    isWatchNoPhone ? 'watch' : 'phone',
  );

  useEffect(() => {
    setRecordingSource(isWatchNoPhone ? 'watch' : 'phone');
    setSelectedPulseTags([]);
  }, [activeProfile.identity.slugId, isWatchNoPhone]);

  const [expertSettings, setExpertSettings] = useState<PreFlightExpertSettings>(() => ({
    beaconEnabled: false,
    epzRadiusM: activeProfile.privacyAndCompliance.epzRadiusDefaultM,
    autoPauseEnabled: activeProfile.algorithms.autoPause.defaultEnabled,
    voiceGuidanceEnabled: true,
    baroAutoCalibrate: activeProfile.acquisition.barometer.enabled,
    selectedBleSensors: [],
  }));

  // Hydratation automatique Open-Data 0 € en arrière-plan (Open-Meteo + Marine + Crues + Webcams OSM)
  useEffect(() => {
    if (!centerCoords || !Number.isFinite(centerCoords[0]) || !Number.isFinite(centerCoords[1])) {
      setLiveSnapshot({});
      return;
    }
    const ctrl = new AbortController();
    const [lng, lat] = centerCoords;
    const url = `/api/explorer/v2/activity-conditions?slug=${encodeURIComponent(activeProfile.identity.slugId)}&lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}`;

    fetch(url, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { snapshot?: ActivityEnvironmentSnapshot } | null) => {
        if (data?.snapshot) setLiveSnapshot(data.snapshot);
      })
      .catch(() => {
        /* Fallback déterministe hors-ligne instantané */
      });

    return () => ctrl.abort();
  }, [activeProfile.identity.slugId, centerCoords]);

  const mergedEnv = useMemo<ActivityEnvironmentSnapshot>(
    () => ({
      ...liveSnapshot,
      vanPitchDeg,
      vanRollDeg,
      trackLane,
    }),
    [liveSnapshot, vanPitchDeg, vanRollDeg, trackLane],
  );

  const briefing = useMemo(
    () => resolvePolymorphicActivitySlots(activeProfile.identity.slugId, mergedEnv),
    [activeProfile.identity.slugId, mergedEnv],
  );

  const swellEnergyKj = useMemo(() => {
    if (typeof briefing.spotConditionBadge.solidStars !== 'number') return undefined;
    return computeSurfEnergyAndStars({
      swellHeightM: mergedEnv.swellHeightM ?? 1.4,
      swellPeriodS: mergedEnv.swellPeriodS ?? 12,
      windKmh: mergedEnv.windKmh ?? 12,
      windRelativeToShoreDeg: mergedEnv.windRelativeToShoreDeg ?? 155,
      waterTempC: mergedEnv.waterTempC ?? 16,
    }).energyKj;
  }, [briefing.spotConditionBadge.solidStars, mergedEnv]);

  // Intelligence proactive automatique (LKDV Cortex — 13 Agents)
  const cortexEvaluation = useMemo(() => {
    const twin = buildExplorerTwinV1({
      userId: 'local-explorer',
      level: 'regulier',
      archetype: 'polyvalent',
      sessions: [],
      gearSummary: {
        basePackKg: packWeightKg ?? 4.5,
        sleepingBagComfortC: 2,
        criticalWearAlerts: 0,
      },
      wishes: [],
      clubs: [],
      pokedexKingdoms: [],
      typicalDailyBudgetEur: 0,
    });
    return evaluateCortex({
      trigger: 'trip_check',
      surface: 'explorer',
      twin,
      context: {
        activitySlug: activeProfile.identity.slugId,
        activityEnv: mergedEnv,
        weather: {
          valleyTempC: mergedEnv.tempC ?? 15,
          targetElevationM: routeElevGainM ? 600 + routeElevGainM : 650,
          windKmh: mergedEnv.windKmh ?? 12,
          cloudCoverPct: mergedEnv.cloudCoverPct ?? 25,
        },
      },
    });
  }, [activeProfile.identity.slugId, mergedEnv, packWeightKg, routeElevGainM]);

  const openSub = (sub: ActivePreFlightSubDrawer) => {
    haptic('light');
    setActiveSubDrawer(sub);
  };

  const hasRoute =
    Boolean(routeName) ||
    routeStatus === 'loading' ||
    routeStatus === 'ready' ||
    routeStatus === 'unavailable';

  const safetyStatus = briefing.safetyRedFlagBanner.status;
  const safetyTone =
    safetyStatus === 'veto_red'
      ? { color: '#85261E', bg: '#F5DDD9', label: 'Alerte sécurité' }
      : safetyStatus === 'caution_amber'
        ? { color: '#8F671E', bg: '#FBF1DC', label: 'Vigilance active' }
        : {
            color: '#3D6038',
            bg: '#EAF3E9',
            label: expertSettings.beaconEnabled ? 'Balise active' : 'Prêt · Sécurisé',
          };

  const devicesSummaryLabel = isUndergroundNoGps
    ? 'Coupé auto (cavité)'
    : connectedSensors.length > 0
      ? `${connectedSensors.length} capteur${connectedSensors.length > 1 ? 's' : ''} actif${connectedSensors.length > 1 ? 's' : ''}`
      : isWatchNoPhone || recordingSource === 'watch'
        ? 'Montre / Au sec'
        : gpsReady
          ? 'Signal GPS prêt'
          : locationPermission === 'denied'
            ? 'GPS refusé'
            : 'Configurer GPS';

  const gearSummaryLabel =
    kitLabel || briefing.gearOfTheDayPill.labelFr;

  return (
    <StackSlideView stackKey={`pre-flight-${activeProfile.identity.slugId}`}>
      <div
        data-testid="xp20-preflight-sheet"
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          minHeight: 0,
        }}
      >
        {/* En-tête focalisé sur l'unique activité sélectionnée (zéro ×, zéro barre d'autres sports) */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 6,
            padding: '4px 16px 10px',
            background: '#FAF9F5',
            display: 'flex',
            alignItems: 'center',
            gap: 11,
          }}
        >
          <button
            type="button"
            className="xp20-close-pill xp20-tactile"
            onClick={() => {
              haptic('selection');
              onBack();
            }}
            aria-label="Retour au choix du sport"
            style={{ minWidth: 40, minHeight: 40, flexShrink: 0 }}
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </button>

          <span
            aria-hidden="true"
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: `${activeProfile.identity.accentHex}18`,
              color: activeProfile.identity.accentHex,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            {renderSportIcon(activeProfile.identity.familyId, activeProfile.identity.slugId, 18)}
          </span>

          <div style={{ minWidth: 0, flex: '1 1 auto' }}>
            <h2
              style={{
                margin: 0,
                fontSize: 16.5,
                fontWeight: 800,
                color: '#172B24',
                lineHeight: 1.15,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {activeProfile.identity.labelFr}
            </h2>
            <span
              style={{
                display: 'block',
                marginTop: 2,
                fontSize: 11.5,
                fontWeight: 500,
                color: '#56665D',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {briefing.captureArchetypeLabelFr}
            </span>
          </div>
        </div>

        {/* Corps visuel léger, 100 % interactif au tap */}
        <div
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            overflowY: 'auto',
            padding: '4px 16px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          {/* Bandeau d'itinéraire UNIQUEMENT si une trace réelle est engagée */}
          {hasRoute ? (
            <div
              style={{
                borderRadius: 16,
                padding: '10px 12px',
                background: 'rgba(255, 255, 255, 0.9)',
                boxShadow: 'inset 0 1px 0 #FFFFFF, 0 6px 18px rgba(16, 32, 25, 0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    background: '#EAF3E9',
                    color: '#17402C',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Route size={15} />
                </span>
                <div className="min-w-0">
                  <strong className="block truncate text-[13.5px] font-bold" style={{ color: '#172B24' }}>
                    {routeName || 'Itinéraire engagé'}
                  </strong>
                  <div
                    className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold"
                    style={{ color: '#56665D', fontVariantNumeric: 'tabular-nums' }}
                  >
                    {routeDistanceKm !== null && Number.isFinite(routeDistanceKm) ? (
                      <span>{formatKm(routeDistanceKm)}</span>
                    ) : null}
                    {routeElevGainM !== null && Number.isFinite(routeElevGainM) ? (
                      <span>+{Math.round(routeElevGainM)} m</span>
                    ) : null}
                    {routeStatus === 'loading' ? (
                      <span className="inline-flex items-center gap-1" style={{ color: '#17402C' }}>
                        <Loader2 size={11} className="animate-spin" /> Tracé…
                      </span>
                    ) : routeStatus === 'ready' ? (
                      <span className="inline-flex items-center gap-1" style={{ color: '#3D6038' }}>
                        <Check size={11} /> Prêt
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {routeStatus === 'unavailable' && onRetryRoute ? (
                  <button
                    type="button"
                    onClick={onRetryRoute}
                    aria-label="Réessayer le chargement du tracé"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 999,
                      border: 0,
                      background: '#FBF1DC',
                      color: '#8F671E',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <RefreshCw size={14} />
                  </button>
                ) : null}
                {onClearRoute ? (
                  <button
                    type="button"
                    onClick={onClearRoute}
                    style={{
                      height: 32,
                      padding: '0 10px',
                      borderRadius: 999,
                      border: 0,
                      background: '#F0F5EE',
                      color: '#17402C',
                      fontSize: 11.5,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      cursor: 'pointer',
                    }}
                  >
                    <Compass size={12} aria-hidden="true" />
                    Libre
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Suggestion proactive automatique LKDV Cortex (1-tap) */}
          {cortexEvaluation.proposals.length > 0 ? (
            <CortexProposalPill
              proposals={cortexEvaluation.proposals}
              onApply={(proposal) => {
                haptic('success');
                if (proposal.priority === 'safety') {
                  setExpertSettings((prev) => ({ ...prev, beaconEnabled: true }));
                }
              }}
            />
          ) : null}

          {/* 1. Cadran Visuel Métier SVG 60 FPS -> ouvre ConditionsLiveSubDrawer */}
          <ActivityVisualDial
            briefing={briefing}
            shortLabelFr={activeProfile.identity.shortLabelFr}
            vanPitchDeg={vanPitchDeg}
            vanRollDeg={vanRollDeg}
            tempC={mergedEnv.tempC ?? 15}
            windKmh={mergedEnv.windKmh ?? 12}
            swellEnergyKj={swellEnergyKj}
            onOpenDetail={() => openSub('conditions')}
          />

          {/* 2. Grille 2×2 de 4 Tuiles Visuelles Interactives sur-mesure par sport */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 10,
            }}
          >
            {briefing.preflightTiles ? (
              briefing.preflightTiles.map((tile) => {
                const tone = TILE_TONE_STYLES[tile.tone ?? 'green'];
                const testId =
                  tile.id === 'safety'
                    ? 'xp20-preflight-expert-trigger'
                    : `xp20-tile-${tile.id}`;
                const dynamicTitle =
                  tile.id === 'devices' && connectedSensors.length > 0
                    ? `${connectedSensors.length} capteur${connectedSensors.length > 1 ? 's' : ''} actif${connectedSensors.length > 1 ? 's' : ''}`
                    : tile.id === 'gear' && kitLabel
                      ? kitLabel
                      : tile.titleFr;
                const dynamicSub =
                  tile.id === 'gear' && packWeightKg !== null && Number.isFinite(packWeightKg)
                    ? `${packWeightKg.toFixed(1).replace('.', ',')} kg · ${tile.subtitleFr}`
                    : tile.id === 'safety' && offlineReady
                      ? `Offline OK · ${tile.subtitleFr}`
                      : tile.subtitleFr;

                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => openSub(tile.id)}
                    data-testid={testId}
                    className="xp20-tile-interactive xp20-card-press"
                    style={{
                      minHeight: 72,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 9,
                          background: tone.bg,
                          color: tone.color,
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        {renderTileIcon(tile.icon)}
                      </span>
                      <ChevronRight size={14} color="#56665D" className="xp20-chevron-nudge" aria-hidden="true" />
                    </div>
                    <div className="mt-2 min-w-0">
                      <strong
                        className="block truncate text-[13px] font-bold"
                        style={{ color: tile.tone === 'red' ? '#85261E' : '#172B24', fontVariantNumeric: 'tabular-nums' }}
                      >
                        {dynamicTitle}
                      </strong>
                      <span className="block truncate text-[11px] font-medium" style={{ color: '#56665D' }}>
                        {dynamicSub}
                      </span>
                    </div>
                  </button>
                );
              })
            ) : (
              <>
                {/* Fallback pour les autres familles non encore migrées */}
                <button
                  type="button"
                  onClick={() => openSub('conditions')}
                  data-testid="xp20-tile-conditions"
                  className="xp20-tile-interactive xp20-card-press"
                  style={{ minHeight: 72, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                >
                  <div className="flex w-full items-center justify-between">
                    <span style={{ width: 30, height: 30, borderRadius: 9, background: '#DDE7EE', color: '#2C4C5E', display: 'grid', placeItems: 'center' }}>
                      <CloudSun size={15} aria-hidden="true" />
                    </span>
                    <ChevronRight size={14} color="#56665D" className="xp20-chevron-nudge" aria-hidden="true" />
                  </div>
                  <div className="mt-2 min-w-0">
                    <strong className="block truncate text-[13px] font-bold" style={{ color: '#172B24' }}>
                      {weatherSummary || briefing.spotConditionBadge.numericBadge || 'Conditions live'}
                    </strong>
                    <span className="block truncate text-[11px] font-medium" style={{ color: '#56665D' }}>
                      {sunsetHm ? `Nuit ${sunsetHm}` : 'Caméras & terrain'}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openSub('devices')}
                  data-testid="xp20-tile-devices"
                  className="xp20-tile-interactive xp20-card-press"
                  style={{ minHeight: 72, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 9,
                        background: gpsReady || isWatchNoPhone || isUndergroundNoGps ? '#EAF3E9' : '#FBF1DC',
                        color: gpsReady || isWatchNoPhone || isUndergroundNoGps ? '#3D6038' : '#8F671E',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      {connectedSensors.length > 0 ? (
                        <Bluetooth size={15} aria-hidden="true" />
                      ) : isWatchNoPhone || recordingSource === 'watch' ? (
                        <Watch size={15} aria-hidden="true" />
                      ) : (
                        <Radio size={15} aria-hidden="true" />
                      )}
                    </span>
                    <ChevronRight size={14} color="#56665D" className="xp20-chevron-nudge" aria-hidden="true" />
                  </div>
                  <div className="mt-2 min-w-0">
                    <strong className="block truncate text-[13px] font-bold" style={{ color: '#172B24' }}>
                      {devicesSummaryLabel}
                    </strong>
                    <span className="block truncate text-[11px] font-medium" style={{ color: '#56665D' }}>
                      Montre &amp; Bluetooth LE
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openSub('gear')}
                  data-testid="xp20-tile-gear"
                  className="xp20-tile-interactive xp20-card-press"
                  style={{ minHeight: 72, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                >
                  <div className="flex w-full items-center justify-between">
                    <span style={{ width: 30, height: 30, borderRadius: 9, background: 'rgba(23, 64, 44, 0.1)', color: '#17402C', display: 'grid', placeItems: 'center' }}>
                      <Backpack size={15} aria-hidden="true" />
                    </span>
                    <ChevronRight size={14} color="#56665D" className="xp20-chevron-nudge" aria-hidden="true" />
                  </div>
                  <div className="mt-2 min-w-0">
                    <strong className="block truncate text-[13px] font-bold" style={{ color: '#172B24' }}>
                      {gearSummaryLabel}
                    </strong>
                    <span className="block truncate text-[11px] font-medium" style={{ color: '#56665D', fontVariantNumeric: 'tabular-nums' }}>
                      {packWeightKg !== null && Number.isFinite(packWeightKg)
                        ? `${packWeightKg.toFixed(1).replace('.', ',')} kg`
                        : 'Checklist & usure'}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openSub('safety')}
                  data-testid="xp20-preflight-expert-trigger"
                  className="xp20-tile-interactive xp20-card-press"
                  style={{ minHeight: 72, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                >
                  <div className="flex w-full items-center justify-between">
                    <span style={{ width: 30, height: 30, borderRadius: 9, background: safetyTone.bg, color: safetyTone.color, display: 'grid', placeItems: 'center' }}>
                      {safetyStatus === 'optimal_green' ? (
                        <ShieldCheck size={15} aria-hidden="true" />
                      ) : (
                        <ShieldAlert size={15} aria-hidden="true" />
                      )}
                    </span>
                    <ChevronRight size={14} color="#56665D" className="xp20-chevron-nudge" aria-hidden="true" />
                  </div>
                  <div className="mt-2 min-w-0">
                    <strong className="block truncate text-[13px] font-bold" style={{ color: safetyTone.color }}>
                      {safetyTone.label}
                    </strong>
                    <span className="block truncate text-[11px] font-medium" style={{ color: '#56665D' }}>
                      {offlineReady ? 'Offline OK' : 'Balise, Offline & EPZ'}
                    </span>
                  </div>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Montage lazy des 4 Sous-Drawers Interactifs */}
        {activeSubDrawer === 'conditions' ? (
          <Suspense fallback={null}>
            <LazyConditionsLiveSubDrawer
              open
              onOpenChange={(open) => !open && setActiveSubDrawer(null)}
              briefing={briefing}
              sunsetHm={sunsetHm}
              vanPitchDeg={vanPitchDeg}
              vanRollDeg={vanRollDeg}
              onChangeVanAngles={(p, r) => {
                setVanPitchDeg(p);
                setVanRollDeg(r);
              }}
              trackLane={trackLane}
              onChangeTrackLane={setTrackLane}
              selectedPulseTags={selectedPulseTags}
              onTogglePulseTag={(tag) =>
                setSelectedPulseTags((prev) =>
                  prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
                )
              }
            />
          </Suspense>
        ) : null}

        {activeSubDrawer === 'devices' ? (
          <Suspense fallback={null}>
            <LazyDevicesSensorsSubDrawer
              open
              onOpenChange={(open) => !open && setActiveSubDrawer(null)}
              profile={activeProfile}
              briefing={briefing}
              gpsReady={gpsReady}
              locationPermission={locationPermission}
              onRequestLocation={onRequestLocation}
              recordingSource={recordingSource}
              onChangeRecordingSource={setRecordingSource}
              onConnectedSensorsChange={setConnectedSensors}
            />
          </Suspense>
        ) : null}

        {activeSubDrawer === 'gear' ? (
          <Suspense fallback={null}>
            <LazyGearKitSubDrawer
              open
              onOpenChange={(open) => !open && setActiveSubDrawer(null)}
              profile={activeProfile}
              briefing={briefing}
              availableKits={availableKits}
              selectedKitId={selectedKitId}
              onSelectKit={onSelectKit}
              packWeightKg={packWeightKg}
            />
          </Suspense>
        ) : null}

        {activeSubDrawer === 'safety' ? (
          <Suspense fallback={null}>
            <LazySafetyExpertSubDrawer
              open
              onOpenChange={(open) => !open && setActiveSubDrawer(null)}
              profile={activeProfile}
              briefing={briefing}
              settings={expertSettings}
              onChangeSettings={(patch) => setExpertSettings((prev) => ({ ...prev, ...patch }))}
              centerCoords={centerCoords}
              offlineReady={offlineReady}
              onDownloadOffline={onDownloadOffline}
            />
          </Suspense>
        ) : null}

        {/* Barre d'action inférieure épinglée */}
        <div
          style={{
            position: 'sticky',
            bottom: 0,
            zIndex: 8,
            flex: 'none',
            padding: '10px 16px calc(var(--safe-bottom, 0px) + 12px)',
            background: '#FAF9F5',
            boxShadow: '0 -8px 22px rgba(16, 32, 25, 0.06)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <button
            type="button"
            className="xp20-tactile"
            onClick={() => {
              haptic('medium');
              onLaunch({ express: false });
            }}
            style={{
              flex: '1 1 auto',
              height: 48,
              borderRadius: 999,
              border: 0,
              background: '#17402C',
              color: '#FFFFFF',
              fontSize: 14.5,
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: 'pointer',
              boxShadow: '0 10px 24px rgba(23, 64, 44, 0.24)',
            }}
          >
            <Play size={15} fill="currentColor" aria-hidden="true" />
            <span>
              {isUndergroundNoGps
                ? 'Démarrer veille sous-terre'
                : isWatchNoPhone
                  ? 'Ouvrir journal session'
                  : 'Lancer la sortie'}
            </span>
          </button>

          <button
            type="button"
            className="xp20-tactile"
            onClick={() => {
              haptic('light');
              onLaunch({ express: true });
            }}
            aria-label="Lancement Express immédiat"
            title="Démarrer immédiatement sans compte à rebours"
            style={{
              flex: '0 0 auto',
              height: 48,
              padding: '0 15px',
              borderRadius: 999,
              border: 0,
              background: '#FFFFFF',
              boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.16), 0 4px 12px rgba(16, 32, 25, 0.04)',
              color: '#17402C',
              fontSize: 13,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              cursor: 'pointer',
            }}
          >
            <Zap size={14} aria-hidden="true" />
            <span>Express</span>
          </button>
        </div>
      </div>
    </StackSlideView>
  );
}

export default ExplorerPreFlightSheet;
