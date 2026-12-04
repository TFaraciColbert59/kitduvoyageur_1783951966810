'use client';

import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Backpack,
  BatteryCharging,
  Bike,
  Bluetooth,
  Camera,
  Car,
  Check,
  ChevronRight,
  CloudSun,
  Compass,
  Dog,
  Droplets,
  Dumbbell,
  Eye,
  Flame,
  Gauge,
  Heart,
  Layers,
  Leaf,
  Loader2,
  Map as MapIcon,
  MapPin,
  Moon,
  Mountain,
  Play,
  Radio,
  RefreshCw,
  Route,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Sun,
  Sunrise,
  Sunset,
  Tent,
  Timer,
  Watch,
  Waves,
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
import type { MapBaseStyle, Sport } from '../state/types';
import { resolveActivityMapProfile } from './activityMapSync';
import { ActivityVisualDial } from './primitives/ActivityVisualDial';
import { HourlyForecastStrip } from './primitives/HourlyForecastStrip';
import { renderSportIcon } from './primitives/IosGlassControls';
import type { AvailableKitSummary } from './preflight/subdrawers/GearKitSubDrawer';
import type { PreFlightExpertSettings } from './preflight/subdrawers/SafetyExpertSubDrawer';
import '@/styles/explorer-activity-lkdv.css';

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
type PreFlightLens = 'overview' | 'map' | 'forecast';

export interface ExplorerPreFlightMapContext {
  locationLabel?: string | null;
  waterCount?: number;
  refugesCount?: number;
  summitsCount?: number;
  bikePoisCount?: number;
  dangersCount?: number;
  nearbyRoutes?: readonly {
    id: string;
    name: string;
    distanceKm?: number | null;
    elevGainM?: number | null;
  }[];
}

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
  gpsReady: boolean;
  locationPermission?: string;
  onRequestLocation?: () => void;
  weatherSummary?: string | null;
  sunsetHm?: string | null;
  offlineReady?: boolean;
  onDownloadOffline?: () => void;
  /** Couplage direct avec la carte 3D interactive juste derrière le tiroir */
  layerVisibility?: Record<string, boolean>;
  mapBaseStyle?: MapBaseStyle;
  onToggleLayer?: (layerId: string) => void;
  onChangeMapBaseStyle?: (style: MapBaseStyle) => void;
  onResetActivityMap?: () => void;
  onRevealMap?: () => void;
  mapContext?: ExplorerPreFlightMapContext;
  onSelectNearbyRoute?: (routeId: string) => void;
  onLaunch: (opts: { express: boolean }) => void;
  onBack: () => void;
  onClose: () => void;
}

function formatKm(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '0 km';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace('.', ',')} km`;
}

function formatCompassDir(deg?: number): string {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return '—';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  return `${dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8]} (${Math.round(deg)}°)`;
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
    case 'waves':
      return <Waves size={15} aria-hidden="true" />;
    case 'sun':
      return <Sun size={15} aria-hidden="true" />;
    case 'moon':
      return <Moon size={15} aria-hidden="true" />;
    case 'camera':
      return <Camera size={15} aria-hidden="true" />;
    case 'leaf':
      return <Leaf size={15} aria-hidden="true" />;
    case 'heart':
      return <Heart size={15} aria-hidden="true" />;
    case 'dumbbell':
      return <Dumbbell size={15} aria-hidden="true" />;
    case 'car':
      return <Car size={15} aria-hidden="true" />;
    case 'tent':
      return <Tent size={15} aria-hidden="true" />;
    default:
      return <CloudSun size={15} aria-hidden="true" />;
  }
}

/**
 * Cockpit Pré-Départ unifié Design System LKDV (/carnets/[id] & /clubs/[id]) :
 * - Parité visuelle stricte : SubCapsuleTabs canonique, cartes verre g2 (.lkdv-act-card),
 *   mini KPIs tabulaires (.lkdv-act-kpi), footer verre dépoli (.lkdv-act-footer).
 * - Couplage vivant avec la carte 3D dessous : filtres calques contextuels au sport,
 *   fond de carte, inventaire POI visible et sélection directe d'une trace de la zone.
 * - Données terrain réelles Open-Meteo 0 € (altitude, isotherme 0°C, vent °, pression baro, 6h).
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
  layerVisibility = {},
  mapBaseStyle = 'relief',
  onToggleLayer,
  onChangeMapBaseStyle,
  onResetActivityMap,
  onRevealMap,
  mapContext,
  onSelectNearbyRoute,
  onLaunch,
  onBack,
}: ExplorerPreFlightSheetProps) {
  const { haptic } = useHapticFeedback();
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [activeLens, setActiveLens] = useState<PreFlightLens>('overview');
  const [activeSubDrawer, setActiveSubDrawer] = useState<ActivePreFlightSubDrawer>(null);
  const [liveSnapshot, setLiveSnapshot] = useState<ActivityEnvironmentSnapshot>({});
  const [loadingLive, setLoadingLive] = useState(false);
  const [vanPitchDeg, setVanPitchDeg] = useState<number>(-1.8);
  const [vanRollDeg, setVanRollDeg] = useState<number>(1.2);
  const [trackLane, setTrackLane] = useState<number>(1);
  const [selectedPulseTags, setSelectedPulseTags] = useState<string[]>([]);
  const [connectedSensors, setConnectedSensors] = useState<BleSensorDevice[]>([]);

  const activeProfile = useMemo(
    () => resolveActivityProfile(catalogSlug ?? sport),
    [catalogSlug, sport],
  );
  const mapSyncProfile = useMemo(
    () => resolveActivityMapProfile(activeProfile.identity.slugId),
    [activeProfile.identity.slugId],
  );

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

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [activeLens, activeProfile.identity.slugId]);

  const [expertSettings, setExpertSettings] = useState<PreFlightExpertSettings>(() => ({
    beaconEnabled: false,
    epzRadiusM: activeProfile.privacyAndCompliance.epzRadiusDefaultM,
    autoPauseEnabled: activeProfile.algorithms.autoPause.defaultEnabled,
    voiceGuidanceEnabled: true,
    baroAutoCalibrate: activeProfile.acquisition.barometer.enabled,
    selectedBleSensors: [],
  }));

  const centerLngKey =
    centerCoords && Number.isFinite(centerCoords[0]) ? centerCoords[0].toFixed(3) : null;
  const centerLatKey =
    centerCoords && Number.isFinite(centerCoords[1]) ? centerCoords[1].toFixed(3) : null;

  // Hydratation automatique Open-Data 0 € (dépendances primitives stables : zéro ERR_ABORTED)
  useEffect(() => {
    if (!centerLatKey || !centerLngKey) {
      setLiveSnapshot({});
      return;
    }
    const ctrl = new AbortController();
    const url = `/api/explorer/v2/activity-conditions?slug=${encodeURIComponent(activeProfile.identity.slugId)}&lat=${centerLatKey}&lng=${centerLngKey}`;
    setLoadingLive(true);

    fetch(url, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { snapshot?: ActivityEnvironmentSnapshot } | null) => {
        if (data?.snapshot) setLiveSnapshot(data.snapshot);
      })
      .catch(() => {
        /* Fallback déterministe hors-ligne instantané */
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoadingLive(false);
      });

    return () => ctrl.abort();
  }, [activeProfile.identity.slugId, centerLatKey, centerLngKey]);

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
    if (activeProfile.identity.familyId !== 'nautical_wind_glide') return undefined;
    return computeSurfEnergyAndStars({
      swellHeightM: mergedEnv.swellHeightM ?? 1.4,
      swellPeriodS: mergedEnv.swellPeriodS ?? 12,
      windKmh: mergedEnv.windKmh ?? 12,
      windRelativeToShoreDeg: mergedEnv.windRelativeToShoreDeg ?? 155,
      waterTempC: mergedEnv.waterTempC ?? 16,
    }).energyKj;
  }, [activeProfile.identity.familyId, briefing.spotConditionBadge.solidStars, mergedEnv]);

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
          targetElevationM: mergedEnv.elevationM ?? (routeElevGainM ? 600 + routeElevGainM : 650),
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

  const gearSummaryLabel = kitLabel || briefing.gearOfTheDayPill.labelFr;
  const activeLayersCount = mapSyncProfile.quickFilterChips.filter(
    (c) => layerVisibility[c.layerKey] === true,
  ).length;
  const resolvedSunset = mergedEnv.sunsetHm ?? sunsetHm;

  const lensItems = useMemo(
    () => [
      { id: 'overview', label: 'Aperçu', icon: <Compass size={13} aria-hidden="true" /> },
      {
        id: 'map',
        label: activeLayersCount > 0 ? `Carte (${activeLayersCount})` : 'Carte',
        icon: <Layers size={13} aria-hidden="true" />,
      },
      { id: 'forecast', label: 'Météo 6 h', icon: <CloudSun size={13} aria-hidden="true" /> },
    ],
    [activeLayersCount],
  );

  return (
    <StackSlideView stackKey={`pre-flight-${activeProfile.identity.slugId}`}>
      <div data-testid="xp20-preflight-sheet" className="lkdv-act-shell">
        {/* En-tête unifié LKDV focalisé sur l'unique sport sélectionné */}
        <div className="lkdv-act-header">
          <button
            type="button"
            className="lkdv-act-icon-btn xp20-tactile"
            onClick={() => {
              haptic('selection');
              onBack();
            }}
            aria-label="Retour au choix du sport"
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </button>

          <span
            aria-hidden="true"
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              background: `${activeProfile.identity.accentHex}16`,
              color: activeProfile.identity.accentHex,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            {renderSportIcon(activeProfile.identity.familyId, activeProfile.identity.slugId, 17)}
          </span>

          <div style={{ minWidth: 0, flex: '1 1 auto' }}>
            <h2
              style={{
                margin: 0,
                fontSize: 16,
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
                fontWeight: 600,
                color: '#56665D',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {mapContext?.locationLabel ? `${mapContext.locationLabel} · ` : ''}
              {mergedEnv.elevationM !== undefined ? `${mergedEnv.elevationM} m · ` : ''}
              {briefing.captureArchetypeLabelFr}
            </span>
          </div>

          {onRevealMap ? (
            <button
              type="button"
              onClick={() => {
                haptic('selection');
                onRevealMap();
              }}
              aria-label="Voir la carte 3D en grand"
              title="Abaisser le tiroir pour manipuler la carte"
              className="lkdv-act-icon-btn xp20-tactile"
            >
              <MapIcon size={15} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Sélecteur de volets LKDV 42px toujours lisible (icône + libellé dès 390px) */}
        <div className="px-3.5 pt-2">
          <div
            role="tablist"
            aria-label="Navigation fiche activité"
            className="lkdv-act-tablist"
          >
            {lensItems.map((item) => {
              const selected = activeLens === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    haptic('selection');
                    setActiveLens(item.id as PreFlightLens);
                  }}
                  className={`lkdv-act-tab${selected ? ' is-active' : ''}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Corps scrollable unifié */}
        <div ref={bodyRef} className="lkdv-act-body">
          {/* Trace engagée si présente */}
          {hasRoute ? (
            <div
              className="lkdv-act-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: '#EAF3E9',
                    color: '#17402C',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Route size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <strong
                    className="block truncate text-[13.5px] font-bold"
                    style={{ color: '#172B24' }}
                  >
                    {routeName || 'Itinéraire engagé'}
                  </strong>
                  <div
                    className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] font-semibold"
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
                    className="lkdv-act-icon-btn"
                    style={{ width: 32, height: 32, background: '#FBF1DC', color: '#8F671E' }}
                  >
                    <RefreshCw size={13} />
                  </button>
                ) : null}
                {onClearRoute ? (
                  <button
                    type="button"
                    onClick={onClearRoute}
                    className="lkdv-act-chip"
                    style={{ padding: '0 12px', fontSize: 12 }}
                  >
                    <Compass size={12} aria-hidden="true" />
                    Libre
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {activeLens === 'overview' ? (
            <>
              {/* Suggestion proactive 1-tap LKDV Cortex */}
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

              {/* 1. Cadran Visuel Métier SVG 60 FPS */}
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

              {/* 2. Bandeau rapide Filtres Carte 3D active dessous (cibles 44px wrap LKDV) */}
              {onToggleLayer ? (
                <div
                  data-testid="xp20-inline-map-filters"
                  className="lkdv-act-chip-row"
                >
                  {mapSyncProfile.quickFilterChips.slice(0, 3).map((chip) => {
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
                        onClick={() => {
                          haptic('selection');
                          onToggleLayer(chip.layerKey);
                        }}
                        className={`lkdv-act-chip ${toneCls}`}
                      >
                        {active ? <Check size={12} aria-hidden="true" /> : null}
                        <span>{chip.labelFr}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setActiveLens('map')}
                    className="lkdv-act-chip"
                  >
                    <Layers size={12} aria-hidden="true" />
                    <span>Carte</span>
                  </button>
                </div>
              ) : null}

              {/* 3. Grille 2×2 de 4 Tuiles Interactives sur-mesure par sport */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 9,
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
                        className="lkdv-act-tile xp20-card-press"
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
                              width: 28,
                              height: 28,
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
                            style={{
                              color: tile.tone === 'red' ? '#85261E' : '#172B24',
                              fontVariantNumeric: 'tabular-nums',
                            }}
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
                    <button
                      type="button"
                      onClick={() => openSub('conditions')}
                      data-testid="xp20-tile-conditions"
                      className="lkdv-act-tile xp20-card-press"
                      style={{ minHeight: 72, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span style={{ width: 28, height: 28, borderRadius: 9, background: '#DDE7EE', color: '#2C4C5E', display: 'grid', placeItems: 'center' }}>
                          <CloudSun size={15} aria-hidden="true" />
                        </span>
                        <ChevronRight size={14} color="#56665D" className="xp20-chevron-nudge" aria-hidden="true" />
                      </div>
                      <div className="mt-2 min-w-0">
                        <strong className="block truncate text-[13px] font-bold" style={{ color: '#172B24' }}>
                          {weatherSummary || briefing.spotConditionBadge.numericBadge || 'Conditions live'}
                        </strong>
                        <span className="block truncate text-[11px] font-medium" style={{ color: '#56665D' }}>
                          {resolvedSunset ? `Nuit ${resolvedSunset}` : 'Caméras & terrain'}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => openSub('devices')}
                      data-testid="xp20-tile-devices"
                      className="lkdv-act-tile xp20-card-press"
                      style={{ minHeight: 72, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          style={{
                            width: 28,
                            height: 28,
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
                      className="lkdv-act-tile xp20-card-press"
                      style={{ minHeight: 72, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span style={{ width: 28, height: 28, borderRadius: 9, background: 'rgba(23, 64, 44, 0.1)', color: '#17402C', display: 'grid', placeItems: 'center' }}>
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
                      className="lkdv-act-tile xp20-card-press"
                      style={{ minHeight: 72, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span style={{ width: 28, height: 28, borderRadius: 9, background: safetyTone.bg, color: safetyTone.color, display: 'grid', placeItems: 'center' }}>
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
            </>
          ) : null}

          {/* VOLET 2 : CARTE 3D INTERACTIVE, CALQUES CONTEXTUELS & POI RÉELS DE LA ZONE */}
          {activeLens === 'map' ? (
            <div data-testid="xp20-preflight-map-lens" className="flex flex-col gap-3">
              {/* Fond de carte & Réinitialisation preset sport */}
              <div className="lkdv-act-card flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <strong style={{ fontSize: 13.5, fontWeight: 800, color: '#172B24' }}>
                    Fond de carte · {activeProfile.identity.shortLabelFr}
                  </strong>
                  {onResetActivityMap ? (
                    <button
                      type="button"
                      onClick={() => {
                        haptic('light');
                        onResetActivityMap();
                      }}
                      className="lkdv-act-chip"
                      style={{ padding: '0 12px', fontSize: 11.5 }}
                    >
                      Preset auto
                    </button>
                  ) : null}
                </div>

                {onChangeMapBaseStyle ? (
                  <div className="grid grid-cols-4 gap-1.5">
                    {mapSyncProfile.availableBaseStyles.map((st) => {
                      const active = mapBaseStyle === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            haptic('selection');
                            onChangeMapBaseStyle(st.id);
                          }}
                          className="lkdv-act-chip justify-center"
                          style={{ padding: '0 6px', fontSize: 11.5 }}
                        >
                          {st.labelFr}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                <span style={{ fontSize: 11.5, fontWeight: 500, color: '#56665D', lineHeight: 1.35 }}>
                  {mapSyncProfile.mapLegendFr}
                </span>
              </div>

              {/* Calques métier cliquables en direct */}
              <div className="lkdv-act-card flex flex-col gap-2">
                <strong style={{ fontSize: 13.5, fontWeight: 800, color: '#172B24' }}>
                  Calques &amp; filtres actifs sur la carte
                </strong>
                <div className="grid grid-cols-2 gap-2">
                  {mapSyncProfile.quickFilterChips.map((chip) => {
                    const active = layerVisibility[chip.layerKey] === true;
                    return (
                      <button
                        key={chip.layerKey}
                        type="button"
                        aria-pressed={active}
                        disabled={!onToggleLayer}
                        onClick={() => {
                          haptic('selection');
                          onToggleLayer?.(chip.layerKey);
                        }}
                        className="lkdv-act-tile flex items-center justify-between gap-2"
                        style={{
                          padding: '9px 11px',
                          background: active ? '#EAF3E9' : 'rgba(255,255,255,0.86)',
                          borderColor: active ? 'rgba(23, 64, 44, 0.34)' : undefined,
                        }}
                      >
                        <div className="min-w-0">
                          <strong className="block truncate text-[12.5px] font-bold" style={{ color: '#172B24' }}>
                            {chip.labelFr}
                          </strong>
                          <span className="block truncate text-[10.5px] font-medium" style={{ color: '#56665D' }}>
                            {chip.shortHintFr}
                          </span>
                        </div>
                        <span
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 999,
                            background: active ? '#17402C' : '#F0F5EE',
                            color: active ? '#FFFFFF' : 'transparent',
                            display: 'grid',
                            placeItems: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Check size={12} aria-hidden="true" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Inventaire réel des repères visibles sur la carte */}
              {mapContext ? (
                <div className="lkdv-act-card flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <strong style={{ fontSize: 13.5, fontWeight: 800, color: '#172B24' }}>
                      Repères chargés sur cette zone
                    </strong>
                    {onRevealMap ? (
                      <button
                        type="button"
                        onClick={onRevealMap}
                        className="lkdv-act-chip"
                        style={{ padding: '0 12px', fontSize: 11.5 }}
                      >
                        <MapPin size={12} aria-hidden="true" />
                        Explorer la carte
                      </button>
                    ) : null}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-center">
                    <div className="lkdv-act-kpi items-center">
                      <small>Eau</small>
                      <b>{mapContext.waterCount ?? 0}</b>
                    </div>
                    <div className="lkdv-act-kpi items-center">
                      <small>Refuges</small>
                      <b>{mapContext.refugesCount ?? 0}</b>
                    </div>
                    <div className="lkdv-act-kpi items-center">
                      <small>Sommets</small>
                      <b>{mapContext.summitsCount ?? 0}</b>
                    </div>
                    <div className="lkdv-act-kpi items-center">
                      <small>Alertes</small>
                      <b>{mapContext.dangersCount ?? 0}</b>
                    </div>
                  </div>
                  <span style={{ fontSize: 11.5, fontWeight: 500, color: '#56665D' }}>
                    {mapSyncProfile.interactiveTipFr}
                  </span>

                  {/* Traces proches sélectionnables en 1 tap */}
                  {mapContext.nearbyRoutes && mapContext.nearbyRoutes.length > 0 && onSelectNearbyRoute ? (
                    <div className="flex flex-col gap-1.5 pt-1">
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: '#17402C' }}>
                        Traces sur la carte ({mapContext.nearbyRoutes.length})
                      </span>
                      {mapContext.nearbyRoutes.slice(0, 3).map((rt) => (
                        <button
                          key={rt.id}
                          type="button"
                          onClick={() => {
                            haptic('light');
                            onSelectNearbyRoute(rt.id);
                            setActiveLens('overview');
                          }}
                          className="lkdv-act-tile flex items-center justify-between gap-2"
                          style={{ padding: '8px 11px' }}
                        >
                          <div className="min-w-0">
                            <strong className="block truncate text-[12.5px] font-bold" style={{ color: '#172B24' }}>
                              {rt.name}
                            </strong>
                            <span style={{ fontSize: 11, fontWeight: 600, color: '#56665D', fontVariantNumeric: 'tabular-nums' }}>
                              {rt.distanceKm ? `${formatKm(rt.distanceKm)}` : 'Trace locale'}
                              {rt.elevGainM ? ` · +${Math.round(rt.elevGainM)} m` : ''}
                            </span>
                          </div>
                          <ChevronRight size={14} color="#56665D" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* VOLET 3 : DONNÉES TERRAIN PRÉCISES & PRÉVISION HORAIRE 6H */}
          {activeLens === 'forecast' ? (
            <div data-testid="xp20-preflight-forecast-lens" className="flex flex-col gap-3">
              {mergedEnv.hourly6h && mergedEnv.hourly6h.length > 0 ? (
                <HourlyForecastStrip
                  points={mergedEnv.hourly6h}
                  isSnow={activeProfile.identity.familyId === 'snow_winter'}
                  sourceLabel={mergedEnv.dataSourceLabel}
                  elevationM={mergedEnv.elevationM}
                />
              ) : (
                <div className="lkdv-act-card flex items-center justify-between gap-2">
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: '#56665D' }}>
                    {loadingLive
                      ? 'Chargement des mesures Open-Meteo de la zone…'
                      : 'Données hors-ligne déterministes actives pour cette zone.'}
                  </span>
                  {loadingLive ? <Loader2 size={14} className="animate-spin text-[#17402C]" /> : null}
                </div>
              )}

              {/* Grille 6 KPIs terrain mesurés (style .lkdv-carnet-kpi-mini) */}
              <div className="grid grid-cols-3 gap-2">
                <div className="lkdv-act-kpi">
                  <small>Altitude zone</small>
                  <b>{mergedEnv.elevationM !== undefined ? `${mergedEnv.elevationM} m` : '—'}</b>
                </div>
                <div className="lkdv-act-kpi">
                  <small>Temp. / Ress.</small>
                  <b>
                    {mergedEnv.tempC !== undefined ? `${mergedEnv.tempC.toFixed(1)}°` : '—'}
                    {mergedEnv.apparentTempC !== undefined ? ` / ${Math.round(mergedEnv.apparentTempC)}°` : ''}
                  </b>
                </div>
                <div className="lkdv-act-kpi">
                  <small>Vent &amp; Cap</small>
                  <b>
                    {mergedEnv.windKmh !== undefined ? `${Math.round(mergedEnv.windKmh)} km/h` : '—'}
                  </b>
                </div>
                <div className="lkdv-act-kpi">
                  <small>Direction vent</small>
                  <b>{formatCompassDir(mergedEnv.windDirectionDeg)}</b>
                </div>
                <div className="lkdv-act-kpi">
                  <small>Pression baro</small>
                  <b>
                    {mergedEnv.surfacePressureHpa !== undefined
                      ? `${mergedEnv.surfacePressureHpa} hPa`
                      : '—'}
                  </b>
                </div>
                <div className="lkdv-act-kpi">
                  <small>
                    {activeProfile.identity.familyId === 'snow_winter' ? 'Iso 0 °C / Neige' : 'Pluie 24h / 72h'}
                  </small>
                  <b>
                    {activeProfile.identity.familyId === 'snow_winter'
                      ? `${mergedEnv.freezingLevelM ?? '—'} m`
                      : `${mergedEnv.precipLast24hMm ?? 0} / ${mergedEnv.precipLast72hMm ?? 0} mm`}
                  </b>
                </div>
              </div>

              {/* Éphéméride + Qualité Air + Sol / Neige */}
              <div className="lkdv-act-card flex flex-wrap items-center justify-between gap-2 text-[12px] font-semibold">
                {mergedEnv.sunriseHm || resolvedSunset ? (
                  <span className="inline-flex items-center gap-2" style={{ color: '#172B24', fontVariantNumeric: 'tabular-nums' }}>
                    {mergedEnv.sunriseHm ? (
                      <span className="inline-flex items-center gap-1">
                        <Sunrise size={13} color="#8F671E" aria-hidden="true" />
                        {mergedEnv.sunriseHm}
                      </span>
                    ) : null}
                    {resolvedSunset ? (
                      <span className="inline-flex items-center gap-1">
                        <Sunset size={13} color="#8F671E" aria-hidden="true" />
                        {resolvedSunset}
                      </span>
                    ) : null}
                  </span>
                ) : null}
                <span style={{ color: '#56665D', fontVariantNumeric: 'tabular-nums' }}>
                  AQI {mergedEnv.aqiEu ?? '—'}
                  {mergedEnv.pm25UgM3 !== undefined ? ` · PM2.5 ${mergedEnv.pm25UgM3}` : ''}
                  {mergedEnv.soilMoistureM3 !== undefined ? ` · Sol ${Math.round(mergedEnv.soilMoistureM3 * 100)}%` : ''}
                  {mergedEnv.snowDepthCm !== undefined && mergedEnv.snowDepthCm > 0 ? ` · Neige ${mergedEnv.snowDepthCm} cm` : ''}
                </span>
              </div>

              <button
                type="button"
                onClick={() => openSub('conditions')}
                className="lkdv-act-tile flex items-center justify-between"
              >
                <div>
                  <strong className="block text-[13px] font-bold" style={{ color: '#17402C' }}>
                    Ouvrir les calculateurs experts &amp; webcams
                  </strong>
                  <span style={{ fontSize: 11.5, color: '#56665D' }}>
                    {briefing.liveEyePreview.titleFr}
                  </span>
                </div>
                <ChevronRight size={15} color="#17402C" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>

        {/* Montage lazy des 4 Sous-Drawers Interactifs (enveloppe unifiée LKDV) */}
        {activeSubDrawer === 'conditions' ? (
          <Suspense fallback={null}>
            <LazyConditionsLiveSubDrawer
              open
              onOpenChange={(open) => !open && setActiveSubDrawer(null)}
              briefing={briefing}
              sunsetHm={resolvedSunset}
              hourly6h={mergedEnv.hourly6h}
              elevationM={mergedEnv.elevationM}
              dataSourceLabel={mergedEnv.dataSourceLabel}
              isSnow={activeProfile.identity.familyId === 'snow_winter'}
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

        {/* Barre d'action inférieure verre dépoli LKDV */}
        <div className="lkdv-act-footer">
          <button
            type="button"
            className="lkdv-act-cta-primary xp20-tactile"
            onClick={() => {
              haptic('medium');
              onLaunch({ express: false });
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
            className="lkdv-act-cta-secondary xp20-tactile"
            onClick={() => {
              haptic('light');
              onLaunch({ express: true });
            }}
            aria-label="Lancement Express immédiat"
            title="Démarrer immédiatement sans compte à rebours"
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
