'use client';

import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUp,
  BarChart3,
  Camera,
  Check,
  Copy,
  CornerUpLeft,
  CornerUpRight,
  Droplets,
  Eye,
  Flag,
  Gauge,
  Home,
  MapPin,
  MessageSquareWarning,
  Mountain,
  Pause,
  Phone,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Square,
  Tent,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatedNumber } from '@/components/carnet/v2/CarnetDrawerMotion';
import { SortMenuButton, type SortMenuGroup } from '@/components/ui/drawer/SortMenuButton';
import { useWakeLock } from '../hud/useWakeLock';
import { resolveActivityProfile } from '../specs/resolveActivityProfile';
import type { ExplorerMode, HudContrastMode, SafetyCorridorState } from '../state/hudMachine';
import type { ActivityState } from '../state/types';
import { GpsCockpitGrid } from './hud/GpsCockpitGrid';
import { ActivityGlyphIcon } from './primitives/ActivityGlyphIcon';
import type { LiveSplitRow, LiveTelemetrySample } from './hud/GpsTelemetrySubDrawer';

const LazyGpsTelemetrySubDrawer = lazy(() =>
  import('./hud/GpsTelemetrySubDrawer').then((m) => ({ default: m.GpsTelemetrySubDrawer })),
);
const LazyGpsSafetySosSubDrawer = lazy(() =>
  import('./hud/GpsSafetySosSubDrawer').then((m) => ({ default: m.GpsSafetySosSubDrawer })),
);
const LazyGpsTerrainControlsSubDrawer = lazy(() =>
  import('./hud/GpsTerrainControlsSubDrawer').then((m) => ({
    default: m.GpsTerrainControlsSubDrawer,
  })),
);
const LazyStrengthLoggerHevyView = lazy(() =>
  import('./views/StrengthLoggerHevyView').then((m) => ({ default: m.StrengthLoggerHevyView })),
);
const LazyPoolLapsSwolfView = lazy(() =>
  import('./views/PoolLapsSwolfView').then((m) => ({ default: m.PoolLapsSwolfView })),
);
const LazySkiRunsLiftsView = lazy(() =>
  import('./views/SkiRunsLiftsView').then((m) => ({ default: m.SkiRunsLiftsView })),
);
const LazyMultisportLegsView = lazy(() =>
  import('./views/MultisportLegsView').then((m) => ({ default: m.MultisportLegsView })),
);

export interface ExplorerGpsTurnByTurn {
  instruction: string;
  distanceM: number | null;
  remainingM?: number | null;
  etaMinutes?: number | null;
  kind?: string;
  nextInstruction?: string | null;
}

export interface ExplorerGpsReroute {
  state: string;
  distanceOffRouteM?: number | null;
  bearingLabel?: string | null;
  error?: string | null;
}

export interface ExplorerGpsClimbCard {
  name?: string | null;
  remainingGainM?: number | null;
  avgGradePct?: number | null;
  remainingDistM?: number | null;
}

export type QuickWaypointKind = 'water' | 'bivouac' | 'danger' | 'viewpoint' | 'note';

export interface ExplorerGpsDrawerProps {
  activity: ActivityState;
  mode: ExplorerMode;
  units: 'metric' | 'imperial';
  contrast: HudContrastMode;
  autoPauseEnabled: boolean;
  gpsAccuracyM: number | null;
  isDeadReckoning: boolean;
  locationPermission?: 'prompt' | 'granted' | 'denied';
  onRequestLocation?: () => void;
  safetyCorridor?: SafetyCorridorState | null;
  emergencyNumber?: string;
  onTogglePause: () => void;
  onMarkWaypoint: () => void;
  onStopActivity: () => void;
  onContrastChange: (contrast: HudContrastMode) => void;
  onToggleAutoPause: (enabled: boolean) => void;
  onTriggerSos: () => void;
  onConfirmSos: () => void;
  onCancelSos: () => void;
  /** Optional sport label pill displayed in the HUD header */
  sportLabel?: string;
  /** Current user coordinates as [lng, lat] (GeoJSON / MapLibre convention) */
  currentCoords?: [number, number] | null;
  currentAltitudeM?: number | null;
  currentSpeedKmh?: number | null;
  turnByTurn?: ExplorerGpsTurnByTurn | null;
  reroute?: ExplorerGpsReroute | null;
  onRetryReroute?: () => void;
  hasArrived?: boolean;
  onAcceptArrival?: () => void;
  audioMuted?: boolean;
  onToggleAudio?: () => void;
  climbCard?: ExplorerGpsClimbCard | null;
  beaconActive?: boolean;
  beaconShareUrl?: string | null;
  onToggleBeacon?: () => void;
  onDropWaypoint?: (wp: { kind: QuickWaypointKind; label: string }) => void;
  layerVisibility?: Record<string, boolean>;
  onToggleLayer?: (layerId: string) => void;
  onCapturePhoto?: (file: File) => void;
  onOpenReport?: () => void;
}

const STOP_HOLD_MS = 800;
const SOS_COUNTDOWN_S = 3;

type GpsDrawerDetent = 'peek' | 'mid' | 'full';

function nextGpsTapDetent(current: GpsDrawerDetent): GpsDrawerDetent {
  if (current === 'peek') return 'mid';
  if (current === 'mid') return 'full';
  return 'peek';
}

function resolveGpsDraggedDetent(
  current: GpsDrawerDetent,
  deltaY: number,
  velocityY: number,
): GpsDrawerDetent {
  const pulledUp = deltaY < -36 || velocityY < -0.4;
  const pulledDown = deltaY > 36 || velocityY > 0.4;
  if (pulledUp) {
    if (current === 'peek') return deltaY < -190 ? 'full' : 'mid';
    return 'full';
  }
  if (pulledDown) {
    if (current === 'full') return deltaY > 210 ? 'peek' : 'mid';
    return 'peek';
  }
  return current;
}

const QUICK_WAYPOINT_CHIPS: ReadonlyArray<{
  kind: QuickWaypointKind;
  label: string;
  icon: React.ReactNode;
}> = [
  { kind: 'water', label: 'Eau', icon: <Droplets size={12} aria-hidden="true" /> },
  { kind: 'bivouac', label: 'Bivouac', icon: <Tent size={12} aria-hidden="true" /> },
  { kind: 'danger', label: 'Danger', icon: <AlertTriangle size={12} aria-hidden="true" /> },
  { kind: 'viewpoint', label: 'Panorama', icon: <Eye size={12} aria-hidden="true" /> },
  { kind: 'note', label: 'Repère', icon: <MapPin size={12} aria-hidden="true" /> },
];

function formatElapsedClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDistanceShort(meters: number | null | undefined, units: 'metric' | 'imperial'): string | null {
  if (meters === null || meters === undefined || !Number.isFinite(meters)) return null;
  const safe = Math.max(0, meters);
  if (units === 'imperial') {
    const miles = safe / 1609.344;
    if (miles < 0.2) return `${Math.round(safe * 3.28084)} ft`;
    return `${miles.toFixed(1).replace('.', ',')} mi`;
  }
  if (safe < 1000) return `${Math.round(safe)} m`;
  return `${(safe / 1000).toFixed(1).replace('.', ',')} km`;
}

function formatEtaMinutes(minutes: number | null | undefined): string | null {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes) || minutes < 0) return null;
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} min`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return `${h}h${String(m).padStart(2, '0')}`;
}

function toDms(value: number, posHemisphere: string, negHemisphere: string): string {
  const hemisphere = value >= 0 ? posHemisphere : negHemisphere;
  const abs = Math.abs(value);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const sec = ((minFloat - min) * 60).toFixed(1);
  return `${deg}°${String(min).padStart(2, '0')}'${sec}"${hemisphere}`;
}

function renderManeuverIcon(kind?: string): React.ReactNode {
  const k = (kind ?? '').toLowerCase();
  if (k.includes('left')) return <CornerUpLeft size={18} aria-hidden="true" />;
  if (k.includes('right')) return <CornerUpRight size={18} aria-hidden="true" />;
  if (k.includes('u-turn') || k.includes('uturn')) return <RotateCcw size={18} aria-hidden="true" />;
  if (k.includes('arrive') || k.includes('finish')) return <Flag size={18} aria-hidden="true" />;
  return <ArrowUp size={18} aria-hidden="true" />;
}

export function ExplorerGpsDrawer({
  activity,
  mode,
  units,
  contrast,
  autoPauseEnabled,
  gpsAccuracyM,
  isDeadReckoning,
  locationPermission = 'prompt',
  onRequestLocation,
  safetyCorridor,
  emergencyNumber = '112',
  onTogglePause,
  onMarkWaypoint,
  onStopActivity,
  onContrastChange,
  onToggleAutoPause,
  onTriggerSos,
  onConfirmSos,
  onCancelSos,
  sportLabel,
  currentCoords = null,
  currentAltitudeM = null,
  currentSpeedKmh = null,
  turnByTurn = null,
  reroute = null,
  onRetryReroute,
  hasArrived = false,
  onAcceptArrival,
  audioMuted = false,
  onToggleAudio,
  climbCard = null,
  beaconActive = false,
  beaconShareUrl = null,
  onToggleBeacon,
  onDropWaypoint,
  layerVisibility,
  onToggleLayer,
  onCapturePhoto,
  onOpenReport,
}: ExplorerGpsDrawerProps) {
  useWakeLock(true);

  const [drawerDetent, setDrawerDetent] = useState<GpsDrawerDetent>('mid');
  const [dragging, setDragging] = useState(false);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const grabDragRef = useRef<{
    pointerId: number;
    startY: number;
    startTime: number;
    lastY: number;
    moved: boolean;
  } | null>(null);
  const suppressGrabClickRef = useRef(false);
  const [waypointPopoverOpen, setWaypointPopoverOpen] = useState(false);
  const repereHoldTimerRef = useRef<number | null>(null);
  const repereLongPressedRef = useRef(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [stopTapHint, setStopTapHint] = useState(false);
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [sosCountdown, setSosCountdown] = useState(SOS_COUNTDOWN_S);
  const [beaconCopied, setBeaconCopied] = useState(false);
  const [coordsCopied, setCoordsCopied] = useState(false);
  const [telemetryOpen, setTelemetryOpen] = useState(false);
  const [safetySosOpen, setSafetySosOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [glovesMode, setGlovesMode] = useState(false);
  const [rainLockActive, setRainLockActive] = useState(false);
  const [bivouacSleepActive, setBivouacSleepActive] = useState(false);
  const [telemetrySamples, setTelemetrySamples] = useState<LiveTelemetrySample[]>([]);
  const [liveSplits, setLiveSplits] = useState<LiveSplitRow[]>([]);
  const splitTrackerRef = useRef<{ lastKm: number; lastTimeS: number; lastEleM: number }>({
    lastKm: 0,
    lastTimeS: 0,
    lastEleM: 0,
  });

  const activeProfile = useMemo(
    () =>
      resolveActivityProfile(
        activity.selection?.catalogSlug || activity.selection?.variantId || activity.sport,
      ),
    [activity.selection?.catalogSlug, activity.selection?.variantId, activity.sport],
  );
  const [customFields, setCustomFields] = useState<string[] | null>(null);
  const effectiveFields = customFields ?? [...activeProfile.ui.cockpitGridFields];

  // Elapsed clock state that freezes cleanly while paused (never resets to 00:00)
  const [clockState, setClockState] = useState(() => ({
    startedAt: activity.startedAt,
    activeNowMs: Date.now(),
    pausedTotalMs: 0,
  }));

  const pauseStartedAtRef = useRef<number | null>(activity.paused ? Date.now() : null);
  const sosConfirmedRef = useRef(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const holdStartRef = useRef<number | null>(null);
  const holdRafRef = useRef<number | null>(null);
  const stopFiredRef = useRef(false);
  const stopHintTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // Garder la bottom bar globale VISIBLE en `peek` et `mid` pour continuer à naviguer
  // librement dans l'app pendant la sortie (masquée uniquement en `full` plein écran).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hideBar = drawerDetent === 'full';
    if (hideBar) {
      document.documentElement.dataset.explorerSheetOpen = 'true';
    } else {
      delete document.documentElement.dataset.explorerSheetOpen;
    }
    window.dispatchEvent(new CustomEvent('lkdv-toggle-bottom-bar', { detail: { hide: hideBar } }));
  }, [drawerDetent]);

  useEffect(() => {
    return () => {
      if (typeof window === 'undefined') return;
      delete document.documentElement.dataset.explorerSheetOpen;
      window.dispatchEvent(new CustomEvent('lkdv-toggle-bottom-bar', { detail: { hide: false } }));
    };
  }, []);

  // Freeze-safe 1 Hz ticker for live active duration (handles pause/resume without resetting to 00:00)
  useEffect(() => {
    if (activity.paused) {
      const pausedMoment = pauseStartedAtRef.current ?? Date.now();
      pauseStartedAtRef.current = pausedMoment;
      const rafId = window.requestAnimationFrame(() => {
        setClockState((prev) =>
          prev.startedAt === activity.startedAt
            ? { ...prev, activeNowMs: Math.max(prev.activeNowMs, pausedMoment) }
            : { startedAt: activity.startedAt, activeNowMs: pausedMoment, pausedTotalMs: 0 },
        );
      });
      return () => window.cancelAnimationFrame(rafId);
    }

    const resumeNow = Date.now();
    const pausedDelta =
      pauseStartedAtRef.current !== null ? Math.max(0, resumeNow - pauseStartedAtRef.current) : 0;
    pauseStartedAtRef.current = null;

    const rafId = window.requestAnimationFrame(() => {
      setClockState((prev) => {
        if (prev.startedAt !== activity.startedAt) {
          return { startedAt: activity.startedAt, activeNowMs: resumeNow, pausedTotalMs: 0 };
        }
        return {
          startedAt: prev.startedAt,
          activeNowMs: resumeNow,
          pausedTotalMs: prev.pausedTotalMs + pausedDelta,
        };
      });
    });

    const intervalId = window.setInterval(() => {
      const now = Date.now();
      setClockState((prev) =>
        prev.startedAt === activity.startedAt
          ? { ...prev, activeNowMs: now }
          : { startedAt: activity.startedAt, activeNowMs: now, pausedTotalMs: 0 },
      );
    }, 1000);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(intervalId);
    };
  }, [activity.paused, activity.startedAt]);

  const cancelStopHold = useCallback((showShortTapHint = false) => {
    const startedAt = holdStartRef.current;
    const fired = stopFiredRef.current;
    holdStartRef.current = null;
    stopFiredRef.current = false;
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setHoldProgress(0);
    if (showShortTapHint && startedAt !== null && !fired && performance.now() - startedAt < STOP_HOLD_MS) {
      setStopTapHint(true);
      if (stopHintTimerRef.current !== null) {
        window.clearTimeout(stopHintTimerRef.current);
      }
      stopHintTimerRef.current = window.setTimeout(() => {
        setStopTapHint(false);
        stopHintTimerRef.current = null;
      }, 2200);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) {
        window.cancelAnimationFrame(holdRafRef.current);
      }
      if (stopHintTimerRef.current !== null) {
        window.clearTimeout(stopHintTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const beginStopHold = useCallback(() => {
    if (holdStartRef.current !== null) return;
    holdStartRef.current = performance.now();
    stopFiredRef.current = false;

    const tick = (now: number) => {
      if (holdStartRef.current === null) return;
      const pct = Math.min(1, (now - holdStartRef.current) / STOP_HOLD_MS);
      setHoldProgress(pct);
      if (pct >= 1) {
        holdStartRef.current = null;
        holdRafRef.current = null;
        if (!stopFiredRef.current) {
          stopFiredRef.current = true;
          setHoldProgress(0);
          onStopActivity();
        }
        return;
      }
      holdRafRef.current = window.requestAnimationFrame(tick);
    };

    holdRafRef.current = window.requestAnimationFrame(tick);
  }, [onStopActivity]);

  // Portaled 3-second SOS countdown modal (single-fire guarded)
  const fireConfirmSosOnce = useCallback(() => {
    if (sosConfirmedRef.current) return;
    sosConfirmedRef.current = true;
    setSosModalOpen(false);
    onConfirmSos();
  }, [onConfirmSos]);

  const openSosCountdown = useCallback(() => {
    sosConfirmedRef.current = false;
    setSosCountdown(SOS_COUNTDOWN_S);
    setSosModalOpen(true);
    onTriggerSos();
  }, [onTriggerSos]);

  const handleAbortSos = useCallback(() => {
    sosConfirmedRef.current = false;
    setSosModalOpen(false);
    setSosCountdown(SOS_COUNTDOWN_S);
    onCancelSos();
  }, [onCancelSos]);

  useEffect(() => {
    if (!sosModalOpen) return;
    if (sosCountdown <= 0) {
      const rafId = window.requestAnimationFrame(() => {
        fireConfirmSosOnce();
      });
      return () => window.cancelAnimationFrame(rafId);
    }
    const timer = window.setTimeout(() => {
      setSosCountdown((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [sosModalOpen, sosCountdown, fireConfirmSosOnce]);

  useEffect(() => {
    if (!sosModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleAbortSos();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sosModalOpen, handleAbortSos]);

  const distanceDisplay = useMemo(() => {
    const meters = Math.max(0, activity.distanceM || 0);
    if (units === 'imperial') {
      const miles = meters / 1609.344;
      return { value: Number(miles.toFixed(2)), suffix: ' mi', decimals: 2 };
    }
    if (meters < 1000) {
      return { value: Math.round(meters), suffix: ' m', decimals: 0 };
    }
    return { value: Number((meters / 1000).toFixed(2)), suffix: ' km', decimals: 2 };
  }, [activity.distanceM, units]);

  const displayedSeconds = useMemo(() => {
    if (activity.movingS > 0) return activity.movingS;
    const activeElapsedMs = Math.max(
      0,
      clockState.activeNowMs - activity.startedAt - clockState.pausedTotalMs,
    );
    return Math.floor(activeElapsedMs / 1000);
  }, [activity.movingS, activity.startedAt, clockState.activeNowMs, clockState.pausedTotalMs]);

  const elevGainM = Math.max(0, Math.round(activity.elevGainM || 0));

  const menuGroups = useMemo<SortMenuGroup[]>(
    () => [
      {
        id: 'contrast',
        label: 'Contraste',
        value: contrast,
        defaultValue: 'standard',
        options: [
          { value: 'standard', label: 'Standard' },
          { value: 'sunlight', label: 'Plein soleil' },
          { value: 'night-red', label: 'Nuit rouge' },
        ],
        onChange: (next) => {
          if (next === 'standard' || next === 'sunlight' || next === 'night-red') {
            onContrastChange(next);
          }
        },
      },
      {
        id: 'safety',
        label: 'Sécurité',
        value: autoPauseEnabled ? 'auto-pause-on' : 'auto-pause-off',
        defaultValue: 'auto-pause-on',
        options: [
          { value: 'sos', label: `Urgence SOS ${emergencyNumber}` },
          {
            value: autoPauseEnabled ? 'auto-pause-off' : 'auto-pause-on',
            label: autoPauseEnabled ? 'Pause auto : ON (couper)' : 'Pause auto : OFF (activer)',
          },
        ],
        onChange: (next) => {
          if (next === 'sos') {
            openSosCountdown();
            return;
          }
          onToggleAutoPause(next === 'auto-pause-on');
        },
      },
    ],
    [contrast, autoPauseEnabled, emergencyNumber, onContrastChange, onToggleAutoPause, openSosCountdown],
  );

  const isPaused = Boolean(activity.paused);
  const isAutoPaused = Boolean(activity.autoPaused && !activity.paused);
  const isNightRed = contrast === 'night-red';
  const isSunlight = contrast === 'sunlight';

  const inkPrimary = isNightRed ? '#FCA5A5' : isSunlight ? 'var(--lkv-forest-950)' : '#172B24';
  const inkSecondary = isNightRed ? '#F87171' : isSunlight ? '#172B24' : '#56665D';

  const hasActiveGuidance = Boolean(
    activity.route?.geojson || turnByTurn?.instruction || (reroute && reroute.state && reroute.state !== 'on_route' && reroute.state !== 'idle'),
  );
  const showRerouteBanner = Boolean(
    hasActiveGuidance &&
      reroute &&
      reroute.state &&
      reroute.state !== 'on_route' &&
      reroute.state !== 'idle',
  );
  const safeAltitudeM =
    currentAltitudeM !== null && Number.isFinite(currentAltitudeM) ? currentAltitudeM : 0;
  const safeSpeedKmh =
    currentSpeedKmh !== null && Number.isFinite(currentSpeedKmh) ? Math.max(0, currentSpeedKmh) : 0;

  // Record lightweight live telemetry curve samples (max 48 pts) & automatic per-km splits
  useEffect(() => {
    const distM = Math.max(0, activity.distanceM || 0);
    setTelemetrySamples((prev) => {
      const now = Date.now();
      const last = prev[prev.length - 1];
      if (
        last &&
        now - last.t < 4000 &&
        Math.abs(distM - last.distanceM) < 8 &&
        Math.abs(safeAltitudeM - last.altitudeM) < 1 &&
        Math.abs(safeSpeedKmh - last.speedKmh) < 0.4
      ) {
        return prev;
      }
      const next = [...prev, { t: now, distanceM: distM, altitudeM: safeAltitudeM, speedKmh: safeSpeedKmh }];
      return next.length > 48 ? next.slice(next.length - 48) : next;
    });

    const completedKm = Math.floor(distM / 1000);
    const tracker = splitTrackerRef.current;
    if (completedKm > tracker.lastKm) {
      const deltaS = Math.max(1, displayedSeconds - tracker.lastTimeS);
      const speed = Number((3600 / deltaS).toFixed(1));
      const min = Math.floor(deltaS / 60);
      const sec = deltaS % 60;
      const paceLabel =
        activeProfile.algorithms.primarySpeedUnit === 'min_per_km'
          ? `${min}:${String(sec).padStart(2, '0')}/km`
          : `${speed.toFixed(1).replace('.', ',')} km/h`;
      const elevDeltaM = Math.round(safeAltitudeM - tracker.lastEleM);
      tracker.lastKm = completedKm;
      tracker.lastTimeS = displayedSeconds;
      tracker.lastEleM = safeAltitudeM;
      setLiveSplits((prev) => [
        ...prev,
        { kmIndex: completedKm, paceLabel, speedKmh: speed, elevDeltaM },
      ]);
    }
  }, [activity.distanceM, safeAltitudeM, safeSpeedKmh, displayedSeconds, activeProfile.algorithms.primarySpeedUnit]);

  const liveGradePct = useMemo(() => {
    if (telemetrySamples.length < 2) return 0;
    const prev = telemetrySamples[telemetrySamples.length - 2];
    const last = telemetrySamples[telemetrySamples.length - 1];
    const dDist = last.distanceM - prev.distanceM;
    if (dDist < 12) return 0;
    const raw = ((last.altitudeM - prev.altitudeM) / dDist) * 100;
    return Math.max(-25, Math.min(25, Number(raw.toFixed(1))));
  }, [telemetrySamples]);

  const sosCoordReadout = useMemo(() => {
    if (!currentCoords || !Number.isFinite(currentCoords[0]) || !Number.isFinite(currentCoords[1])) {
      return null;
    }
    const [lng, lat] = currentCoords;
    return {
      lat,
      lng,
      decimal: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      dms: `${toDms(lat, 'N', 'S')}  ${toDms(lng, 'E', 'W')}`,
    };
  }, [currentCoords]);

  const smsHref = useMemo(() => {
    const parts: string[] = [`URGENCE SOS (${emergencyNumber}) — Besoin d'assistance.`];
    if (sosCoordReadout) {
      parts.push(`Position GPS : ${sosCoordReadout.decimal} (${sosCoordReadout.dms}).`);
    }
    if (currentAltitudeM !== null && Number.isFinite(currentAltitudeM)) {
      parts.push(`Altitude : ${Math.round(currentAltitudeM)} m.`);
    }
    if (gpsAccuracyM !== null && Number.isFinite(gpsAccuracyM)) {
      parts.push(`Précision : ±${Math.round(gpsAccuracyM)} m.`);
    }
    if (sosCoordReadout) {
      parts.push(
        `Carte : https://maps.google.com/?q=${sosCoordReadout.lat.toFixed(5)},${sosCoordReadout.lng.toFixed(5)}`,
      );
      parts.push(
        `OSM : https://www.openstreetmap.org/?mlat=${sosCoordReadout.lat.toFixed(5)}&mlon=${sosCoordReadout.lng.toFixed(5)}#map=16/${sosCoordReadout.lat.toFixed(5)}/${sosCoordReadout.lng.toFixed(5)}`,
      );
    }
    return `sms:?body=${encodeURIComponent(parts.join(' '))}`;
  }, [emergencyNumber, sosCoordReadout, currentAltitudeM, gpsAccuracyM]);

  const handleCopyText = useCallback((text: string, target: 'beacon' | 'coords') => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(text).then(() => {
      if (target === 'beacon') setBeaconCopied(true);
      else setCoordsCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setBeaconCopied(false);
        setCoordsCopied(false);
        copyTimerRef.current = null;
      }, 2000);
    });
  }, []);

  const handlePhotoChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file && onCapturePhoto) {
        onCapturePhoto(file);
      }
      event.target.value = '';
    },
    [onCapturePhoto],
  );

  const cancelRepereHold = useCallback(() => {
    if (repereHoldTimerRef.current !== null) {
      window.clearTimeout(repereHoldTimerRef.current);
      repereHoldTimerRef.current = null;
    }
  }, []);

  const startRepereHold = useCallback(() => {
    cancelRepereHold();
    repereLongPressedRef.current = false;
    repereHoldTimerRef.current = window.setTimeout(() => {
      repereLongPressedRef.current = true;
      repereHoldTimerRef.current = null;
      setWaypointPopoverOpen(true);
    }, 350);
  }, [cancelRepereHold]);

  const handlePeekRepereClick = useCallback(() => {
    if (repereLongPressedRef.current) {
      repereLongPressedRef.current = false;
      return;
    }
    onMarkWaypoint();
  }, [onMarkWaypoint]);

  const handleRepereButtonClick = useCallback(() => {
    if (repereLongPressedRef.current) {
      repereLongPressedRef.current = false;
      return;
    }
    if (onDropWaypoint) {
      setWaypointPopoverOpen((prev) => !prev);
      return;
    }
    onMarkWaypoint();
  }, [onDropWaypoint, onMarkWaypoint]);

  const handleGrabberPointerDown = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    grabDragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startTime: performance.now(),
      lastY: event.clientY,
      moved: false,
    };
    suppressGrabClickRef.current = false;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
    setDragging(true);
    setDragOffsetY(0);
  }, []);

  const handleGrabberPointerMove = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      const ref = grabDragRef.current;
      if (!ref || ref.pointerId !== event.pointerId) return;
      const rawDy = event.clientY - ref.startY;
      ref.lastY = event.clientY;
      if (Math.abs(rawDy) >= 8) ref.moved = true;
      let clamped = rawDy;
      if (drawerDetent === 'full' && rawDy < 0) clamped = rawDy * 0.2;
      else if (drawerDetent === 'peek' && rawDy > 0) clamped = rawDy * 0.2;
      setDragOffsetY(Math.max(-220, Math.min(220, clamped)));
    },
    [drawerDetent],
  );

  const finishGrabberDrag = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
      const ref = grabDragRef.current;
      if (!ref || ref.pointerId !== event.pointerId) return;
      grabDragRef.current = null;
      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        /* ignore */
      }
      setDragging(false);
      setDragOffsetY(0);
      if (cancelled || !ref.moved) return;
      suppressGrabClickRef.current = true;
      const dy = ref.lastY - ref.startY;
      const dt = Math.max(1, performance.now() - ref.startTime);
      const next = resolveGpsDraggedDetent(drawerDetent, dy, dy / dt);
      if (next !== drawerDetent) setDrawerDetent(next);
    },
    [drawerDetent],
  );

  const handleGrabberClick = useCallback(() => {
    if (suppressGrabClickRef.current) {
      suppressGrabClickRef.current = false;
      return;
    }
    setDrawerDetent((prev) => nextGpsTapDetent(prev));
  }, []);

  const toolPillStyle: React.CSSProperties = {
    height: 28,
    padding: '0 8px',
    borderRadius: 999,
    border: isNightRed
      ? '1px solid rgba(248, 113, 113, 0.36)'
      : isSunlight
        ? '1.5px solid var(--lkv-forest-950)'
        : '0.5px solid rgba(23, 64, 44, 0.16)',
    background: isNightRed ? '#220606' : isSunlight ? '#FFFFFF' : 'rgba(255, 255, 255, 0.88)',
    color: inkPrimary,
    fontSize: 11,
    fontWeight: 700,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    cursor: 'pointer',
    flex: 'none',
  };

  const hazardCount = safetyCorridor?.activeHazardsCount ?? 0;

  return (
    <>
      <motion.section
        className="xp20-gps-drawer"
        data-testid="xp20-gps-drawer"
        data-mode={mode}
        data-detent={drawerDetent}
        data-hud-contrast={contrast !== 'standard' ? contrast : undefined}
        aria-label="Suivi GPS actif"
        initial={{ opacity: 0, y: 44, scale: 0.97 }}
        animate={{ opacity: 1, y: dragOffsetY, scale: dragging ? 0.992 : 1 }}
        transition={
          dragging
            ? { duration: 0 }
            : { type: 'spring', stiffness: 420, damping: 34, mass: 0.78 }
        }
        style={{
          position: 'fixed',
          left: 10,
          right: 10,
          bottom:
            drawerDetent === 'full'
              ? 'calc(var(--safe-bottom, 0px) + 10px)'
              : 'calc(var(--safe-bottom, 0px) + 78px)',
          maxWidth: 430,
          maxHeight: drawerDetent === 'full' ? '78dvh' : undefined,
          display: 'flex',
          flexDirection: 'column',
          overflow: drawerDetent === 'full' ? 'hidden' : 'visible',
          margin: '0 auto',
          zIndex: 24,
          borderRadius: 26,
          padding: drawerDetent === 'peek' ? '2px 12px 9px' : '2px 12px 10px',
          background: isNightRed
            ? '#140404'
            : isSunlight
              ? '#FFFFFF'
              : 'linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(251, 250, 246, 0.94) 100%)',
          backdropFilter: isNightRed || isSunlight ? 'none' : 'blur(14px) saturate(1.15)',
          WebkitBackdropFilter: isNightRed || isSunlight ? 'none' : 'blur(14px) saturate(1.15)',
          contain: drawerDetent === 'full' ? 'layout style paint' : undefined,
          willChange: 'transform',
          border: isNightRed
            ? '1px solid rgba(220, 38, 38, 0.5)'
            : isSunlight
              ? '1.5px solid var(--lkv-forest-950)'
              : '0.5px solid rgba(23, 64, 44, 0.14)',
          boxShadow: isNightRed
            ? '0 14px 36px rgba(0, 0, 0, 0.72)'
            : isSunlight
              ? '0 12px 32px rgba(0, 0, 0, 0.25)'
              : 'inset 0 1px 0 rgba(255, 255, 255, 0.98), 0 18px 44px rgba(16, 32, 25, 0.22)',
          color: inkPrimary,
          boxSizing: 'border-box',
        }}
      >
        {/* Centered Explorer-style Grabber Notch (encoche) for peek / mid / full */}
        <button
          type="button"
          className="xp20-gps-grab"
          data-testid="xp20-gps-grabber"
          aria-label={
            drawerDetent === 'peek'
              ? 'Ouvrir le panneau GPS'
              : drawerDetent === 'mid'
                ? 'Agrandir le cockpit GPS'
                : 'Refermer le panneau GPS'
          }
          onPointerDown={handleGrabberPointerDown}
          onPointerMove={handleGrabberPointerMove}
          onPointerUp={(e) => finishGrabberDrag(e, false)}
          onPointerCancel={(e) => finishGrabberDrag(e, true)}
          onClick={handleGrabberClick}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: 12,
            margin: '0 0 2px',
            padding: 0,
            border: 0,
            background: 'transparent',
            cursor: dragging ? 'grabbing' : 'grab',
            touchAction: 'none',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: dragging ? 48 : 36,
              height: 3.5,
              borderRadius: 999,
              background: isNightRed
                ? 'rgba(248, 113, 113, 0.55)'
                : isSunlight
                  ? 'var(--lkv-forest-950)'
                  : dragging
                    ? 'rgba(23, 64, 44, 0.44)'
                    : 'rgba(23, 43, 36, 0.24)',
              transition: 'width 180ms var(--ease-spring), background-color 160ms ease',
            }}
          />
        </button>

        {/* PEEK DETENT: ultra-compact single-row HUD leaving ~88% of map visible */}
        {drawerDetent === 'peek' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <AnimatePresence>
              {waypointPopoverOpen ? (
                <motion.div
                  key="gps-peek-waypoint-popover"
                  role="menu"
                  aria-label="Choisir un type de repère"
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.7 }}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    padding: '6px',
                    borderRadius: 14,
                    background: isNightRed
                      ? 'rgba(127, 29, 29, 0.28)'
                      : isSunlight
                        ? '#F4F6F4'
                        : 'rgba(23, 64, 44, 0.07)',
                    border: isNightRed
                      ? '1px solid rgba(248, 113, 113, 0.35)'
                      : '0.5px solid rgba(23, 64, 44, 0.14)',
                  }}
                >
                  {QUICK_WAYPOINT_CHIPS.map((chip) => (
                    <button
                      key={chip.kind}
                      type="button"
                      role="menuitem"
                      className="xp20-tactile"
                      onClick={() => {
                        if (onDropWaypoint) {
                          onDropWaypoint({ kind: chip.kind, label: chip.label });
                        } else {
                          onMarkWaypoint();
                        }
                        setWaypointPopoverOpen(false);
                      }}
                      style={{
                        height: 28,
                        padding: '0 9px',
                        borderRadius: 999,
                        border: isNightRed
                          ? '1px solid rgba(248, 113, 113, 0.4)'
                          : '0.5px solid rgba(23, 64, 44, 0.16)',
                        background: isNightRed ? '#220606' : '#FFFFFF',
                        color: chip.kind === 'danger' ? (isNightRed ? '#FECACA' : '#991B1B') : inkPrimary,
                        fontSize: 11.5,
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        cursor: 'pointer',
                      }}
                    >
                      {chip.icon}
                      <span>{chip.label}</span>
                    </button>
                  ))}
                </motion.div>
              ) : null}
            </AnimatePresence>
            <motion.div
              key="gps-peek"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.7 }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
            <button
              type="button"
              className="xp20-tactile"
              onClick={() => setDrawerDetent('mid')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                flex: '1 1 auto',
                minWidth: 0,
                border: 0,
                background: 'transparent',
                padding: '2px 0',
                color: inkPrimary,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span
                className={!isPaused ? 'xp20-pulse-dot' : undefined}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background: isPaused ? '#D97706' : '#2E7D4F',
                  color: isPaused ? '#D97706' : '#2E7D4F',
                  flex: 'none',
                }}
              />
              <strong style={{ fontSize: 16, fontWeight: 900, letterSpacing: '-0.02em' }}>
                {distanceDisplay.value}
                {distanceDisplay.suffix}
              </strong>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: inkSecondary }}>
                {formatElapsedClock(displayedSeconds)}
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: inkSecondary }}>
                +{elevGainM} m
              </span>
            </button>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flex: 'none' }}>
              <button
                type="button"
                className="xp20-tactile"
                onClick={onTogglePause}
                aria-label={isPaused ? 'Reprendre' : 'Mettre en pause'}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 999,
                  border: 0,
                  background: isNightRed ? '#7F1D1D' : '#17402C',
                  color: '#FBFAF6',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                {isPaused ? <Play size={15} fill="currentColor" /> : <Pause size={15} />}
              </button>
              <button
                type="button"
                className="xp20-tactile"
                onPointerDown={startRepereHold}
                onPointerUp={cancelRepereHold}
                onPointerLeave={cancelRepereHold}
                onPointerCancel={cancelRepereHold}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setWaypointPopoverOpen(true);
                }}
                onClick={handlePeekRepereClick}
                aria-label="Poser un repère"
                aria-expanded={waypointPopoverOpen}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 999,
                  border: waypointPopoverOpen
                    ? '1px solid #17402C'
                    : '0.5px solid rgba(23, 64, 44, 0.18)',
                  background: isNightRed
                    ? '#220606'
                    : waypointPopoverOpen
                      ? 'rgba(23, 64, 44, 0.12)'
                      : '#FFFFFF',
                  color: inkPrimary,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  userSelect: 'none',
                  touchAction: 'manipulation',
                }}
              >
                <MapPin size={15} />
              </button>
            </div>
          </motion.div>
          </div>
        ) : (
          <motion.div
            key="gps-mid-full"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.75 }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: '1 1 auto',
              minHeight: 0,
            }}
          >
            <div
              style={{
                flex: '1 1 auto',
                minHeight: 0,
                overflowY: drawerDetent === 'full' ? 'auto' : 'visible',
                WebkitOverflowScrolling: 'touch',
                paddingBottom: drawerDetent === 'full' ? 4 : 0,
              }}
            >
        {/* Top HUD Header: Sport pill + Field Tools + Direct SOS (Corridor removed) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            marginBottom: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
            {(() => {
              const noGps = locationPermission === 'denied' || (gpsAccuracyM === null && !isDeadReckoning);
              const labelText = sportLabel || activeProfile.identity.shortLabelFr;
              const pillStyle: React.CSSProperties = {
                height: 28,
                padding: '0 10px',
                borderRadius: 999,
                border: 0,
                background: isNightRed
                  ? 'rgba(127, 29, 29, 0.35)'
                  : noGps
                    ? '#FBF1DC'
                    : isSunlight
                      ? '#F1F5F2'
                      : 'rgba(150, 186, 142, 0.24)',
                color: isNightRed ? '#FECACA' : noGps ? '#8F671E' : '#17402C',
                fontSize: 11.5,
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 196,
                cursor: noGps && onRequestLocation ? 'pointer' : 'default',
              };
              const inner = (
                <>
                  <span
                    className={!isPaused && !noGps ? 'xp20-pulse-dot' : undefined}
                    aria-hidden="true"
                    style={{
                      width: 6.5,
                      height: 6.5,
                      borderRadius: 999,
                      background: noGps ? '#B45309' : isPaused ? '#D97706' : '#2E7D4F',
                      color: noGps ? '#B45309' : isPaused ? '#D97706' : '#2E7D4F',
                      flex: 'none',
                    }}
                  />
                  <ActivityGlyphIcon slugId={activeProfile.identity.slugId} size={13} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {labelText}
                    {noGps ? (locationPermission === 'denied' ? ' · Sans GPS' : ' · GPS…') : ''}
                  </span>
                </>
              );
              return noGps && onRequestLocation ? (
                <button
                  type="button"
                  onClick={onRequestLocation}
                  aria-label="Activer le GPS"
                  style={pillStyle}
                >
                  {inner}
                </button>
              ) : (
                <span style={pillStyle}>{inner}</span>
              );
            })()}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flex: 'none' }}>
            {onToggleAudio ? (
              <button
                type="button"
                className="xp20-tactile"
                onClick={onToggleAudio}
                aria-label={audioMuted ? 'Activer le guidage vocal' : 'Couper le guidage vocal'}
                aria-pressed={!audioMuted}
                style={toolPillStyle}
              >
                {audioMuted ? (
                  <VolumeX size={13} aria-hidden="true" />
                ) : (
                  <Volume2 size={13} aria-hidden="true" />
                )}
              </button>
            ) : null}

            {onToggleBeacon ? (
              <button
                type="button"
                className="xp20-tactile"
                onClick={onToggleBeacon}
                aria-label={beaconActive ? 'Désactiver la balise Live' : 'Activer la balise Live'}
                aria-pressed={beaconActive}
                style={{
                  ...toolPillStyle,
                  background: beaconActive
                    ? isNightRed
                      ? '#7F1D1D'
                      : 'rgba(46, 125, 79, 0.16)'
                    : toolPillStyle.background,
                  color: beaconActive ? (isNightRed ? '#FECACA' : '#17402C') : inkPrimary,
                  border: beaconActive ? '1px solid rgba(46, 125, 79, 0.45)' : toolPillStyle.border,
                }}
              >
                <Radio size={13} aria-hidden="true" />
                {beaconActive ? (
                  <span
                    className="xp20-pulse-dot"
                    aria-hidden="true"
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 999,
                      background: '#2E7D4F',
                      color: '#2E7D4F',
                    }}
                  />
                ) : null}
              </button>
            ) : null}

            {onCapturePhoto ? (
              <>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                  aria-hidden="true"
                  tabIndex={-1}
                />
                <button
                  type="button"
                  className="xp20-tactile"
                  onClick={() => photoInputRef.current?.click()}
                  aria-label="Prendre une photo géolocalisée"
                  style={toolPillStyle}
                >
                  <Camera size={13} aria-hidden="true" />
                </button>
              </>
            ) : null}

            {onOpenReport ? (
              <button
                type="button"
                className="xp20-tactile"
                onClick={onOpenReport}
                aria-label="Signaler un danger terrain"
                style={toolPillStyle}
              >
                <MessageSquareWarning size={13} aria-hidden="true" />
              </button>
            ) : null}

            {/* Direct tactile SOS 112 pill */}
            <button
              type="button"
              className="xp20-tactile"
              onClick={openSosCountdown}
              aria-label={`Urgence SOS ${emergencyNumber}`}
              style={{
                height: 28,
                padding: '0 9px',
                borderRadius: 999,
                border: isNightRed
                  ? '1px solid rgba(248, 113, 113, 0.65)'
                  : '1px solid rgba(185, 28, 28, 0.35)',
                background: isNightRed ? '#7F1D1D' : 'rgba(185, 28, 28, 0.12)',
                color: isNightRed ? '#FECACA' : '#991B1B',
                fontSize: 11,
                fontWeight: 900,
                letterSpacing: '0.02em',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                cursor: 'pointer',
                flex: 'none',
              }}
            >
              <ShieldAlert size={12} aria-hidden="true" />
              <span>SOS</span>
            </button>
          </div>
        </div>

        {/* Live Beacon share URL pill when active */}
        {beaconActive && beaconShareUrl ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '5px 9px',
              marginBottom: 8,
              borderRadius: 12,
              background: isNightRed ? 'rgba(127, 29, 29, 0.28)' : 'rgba(46, 125, 79, 0.1)',
              border: '0.5px solid rgba(46, 125, 79, 0.28)',
              fontSize: 11,
              fontWeight: 700,
              color: isNightRed ? '#FECACA' : '#17402C',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              <Radio size={12} aria-hidden="true" style={{ flex: 'none' }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Balise Live active · {beaconShareUrl}
              </span>
            </span>
            <button
              type="button"
              onClick={() => handleCopyText(beaconShareUrl, 'beacon')}
              style={{
                height: 22,
                padding: '0 8px',
                borderRadius: 999,
                border: 0,
                background: isNightRed ? '#7F1D1D' : '#17402C',
                color: '#FBFAF6',
                fontSize: 10.5,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                cursor: 'pointer',
                flex: 'none',
              }}
            >
              {beaconCopied ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
              <span>{beaconCopied ? 'Copié' : 'Copier'}</span>
            </button>
          </div>
        ) : null}

        {/* Emerald Arrival Celebration Banner */}
        {hasArrived ? (
          <div
            role="status"
            aria-live="polite"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '8px 10px',
              marginBottom: 8,
              borderRadius: 16,
              background: isNightRed
                ? 'rgba(127, 29, 29, 0.32)'
                : 'linear-gradient(135deg, rgba(46, 125, 79, 0.16), rgba(150, 186, 142, 0.28))',
              border: '1px solid rgba(46, 125, 79, 0.35)',
              color: isNightRed ? '#FECACA' : '#14532D',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800 }}>
              <Flag size={15} aria-hidden="true" />
              Arrivée atteinte !
            </span>
            {onAcceptArrival ? (
              <button
                type="button"
                onClick={onAcceptArrival}
                style={{
                  height: 28,
                  padding: '0 11px',
                  borderRadius: 999,
                  border: 0,
                  background: '#17402C',
                  color: '#FBFAF6',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  flex: 'none',
                }}
              >
                Terminer &amp; enregistrer
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Amber Off-Route / Reroute Banner */}
        {showRerouteBanner && reroute ? (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '7px 10px',
              marginBottom: 8,
              borderRadius: 16,
              background: isNightRed ? 'rgba(127, 29, 29, 0.32)' : 'rgba(217, 119, 6, 0.14)',
              border: isNightRed
                ? '1px solid rgba(248, 113, 113, 0.45)'
                : '1px solid rgba(217, 119, 6, 0.38)',
              color: isNightRed ? '#FECACA' : '#92400E',
            }}
          >
            <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 800 }}>
                <AlertTriangle size={14} aria-hidden="true" style={{ flex: 'none' }} />
                {reroute.state === 'recalculating_online'
                  ? 'Recalcul d’itinéraire…'
                  : reroute.state === 'recalculated'
                    ? 'Détour de retour actif'
                    : 'Hors-trace'}
                {reroute.distanceOffRouteM !== null && reroute.distanceOffRouteM !== undefined
                  ? ` · ${formatDistanceShort(reroute.distanceOffRouteM, units)}`
                  : ''}
              </span>
              {reroute.bearingLabel || reroute.error ? (
                <span style={{ fontSize: 11, fontWeight: 600, opacity: 0.92 }}>
                  {[reroute.bearingLabel, reroute.error].filter(Boolean).join(' · ')}
                </span>
              ) : null}
            </div>
            {onRetryReroute ? (
              <button
                type="button"
                onClick={onRetryReroute}
                disabled={reroute.state === 'recalculating_online'}
                style={{
                  height: 28,
                  padding: '0 10px',
                  borderRadius: 999,
                  border: 0,
                  background: isNightRed ? '#7F1D1D' : '#92400E',
                  color: '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  cursor: reroute.state === 'recalculating_online' ? 'default' : 'pointer',
                  opacity: reroute.state === 'recalculating_online' ? 0.7 : 1,
                  flex: 'none',
                }}
              >
                <RefreshCw size={11} aria-hidden="true" />
                Recalculer
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Crisp Liquid Glass Turn-by-Turn Banner */}
        {hasActiveGuidance && turnByTurn && turnByTurn.instruction ? (
          <div
            data-testid="xp20-tbt-banner"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 9,
              padding: '8px 10px',
              marginBottom: 8,
              borderRadius: 18,
              background: isNightRed
                ? 'rgba(127, 29, 29, 0.24)'
                : isSunlight
                  ? '#F4F6F4'
                  : 'linear-gradient(180deg, rgba(23, 64, 44, 0.09), rgba(23, 64, 44, 0.05))',
              border: isNightRed
                ? '1px solid rgba(248, 113, 113, 0.35)'
                : isSunlight
                  ? '1px solid var(--lkv-forest-950)'
                  : '0.5px solid rgba(23, 64, 44, 0.14)',
            }}
          >
            <div
              aria-hidden="true"
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                background: isNightRed ? '#7F1D1D' : '#17402C',
                color: isNightRed ? '#FECACA' : '#FBFAF6',
                display: 'grid',
                placeItems: 'center',
                flex: 'none',
              }}
            >
              {renderManeuverIcon(turnByTurn.kind)}
            </div>

            <div style={{ minWidth: 0, flex: '1 1 auto' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, minWidth: 0 }}>
                {turnByTurn.distanceM !== null ? (
                  <span
                    style={{
                      fontSize: 13.5,
                      fontWeight: 900,
                      color: inkPrimary,
                      fontVariantNumeric: 'tabular-nums',
                      flex: 'none',
                    }}
                  >
                    {formatDistanceShort(turnByTurn.distanceM, units)}
                  </span>
                ) : null}
                <strong
                  style={{
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: inkPrimary,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {turnByTurn.instruction}
                </strong>
              </div>
              {turnByTurn.nextInstruction ? (
                <div
                  style={{
                    marginTop: 1,
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: inkSecondary,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Puis : {turnByTurn.nextInstruction}
                </div>
              ) : null}
            </div>

            {turnByTurn.remainingM !== undefined || turnByTurn.etaMinutes !== undefined ? (
              <div
                style={{
                  flex: 'none',
                  textAlign: 'right',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.2,
                }}
              >
                {formatDistanceShort(turnByTurn.remainingM, units) ? (
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: inkPrimary }}>
                    {formatDistanceShort(turnByTurn.remainingM, units)}
                  </div>
                ) : null}
                {formatEtaMinutes(turnByTurn.etaMinutes) ? (
                  <div style={{ fontSize: 10, fontWeight: 700, color: inkSecondary }}>
                    ETA {formatEtaMinutes(turnByTurn.etaMinutes)}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Compact Climb Progress Chip */}
        {hasActiveGuidance &&
        climbCard &&
        (climbCard.name ||
          climbCard.remainingGainM !== null ||
          climbCard.avgGradePct !== null) ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '5px 10px',
              marginBottom: 8,
              borderRadius: 12,
              background: isNightRed ? 'rgba(127, 29, 29, 0.22)' : 'rgba(150, 186, 142, 0.2)',
              color: inkPrimary,
              fontSize: 11,
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              <TrendingUp size={12} aria-hidden="true" style={{ flex: 'none' }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {climbCard.name || 'Montée en cours'}
              </span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, flex: 'none' }}>
              {climbCard.remainingGainM !== null && climbCard.remainingGainM !== undefined ? (
                <span>+{Math.round(climbCard.remainingGainM)} m</span>
              ) : null}
              {climbCard.avgGradePct !== null && climbCard.avgGradePct !== undefined ? (
                <span>{climbCard.avgGradePct.toFixed(1).replace('.', ',')} %</span>
              ) : null}
              {formatDistanceShort(climbCard.remainingDistM, units) ? (
                <span style={{ color: inkSecondary }}>
                  {formatDistanceShort(climbCard.remainingDistM, units)}
                </span>
              ) : null}
            </span>
          </div>
        ) : null}

        {/* Active SOS status banner if SOS armed */}
        {mode === 'SOS' ? (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '7px 10px',
              marginBottom: 8,
              borderRadius: 14,
              background: 'rgba(185, 28, 28, 0.14)',
              border: '1px solid rgba(220, 38, 38, 0.36)',
              color: isNightRed ? '#FECACA' : '#991B1B',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ShieldAlert size={15} aria-hidden="true" />
              SOS actif ({emergencyNumber})
            </span>
            <button
              type="button"
              onClick={handleAbortSos}
              style={{
                height: 26,
                padding: '0 10px',
                borderRadius: 999,
                border: 0,
                background: '#991B1B',
                color: '#FFFFFF',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Annuler
            </button>
          </div>
        ) : null}

        {/* Short-tap helper hint for Stop 0,8 s */}
        {stopTapHint ? (
          <div
            role="status"
            aria-live="polite"
            style={{
              marginBottom: 8,
              padding: '5px 10px',
              borderRadius: 12,
              background: 'rgba(185, 28, 28, 0.1)',
              color: isNightRed ? '#FECACA' : '#991B1B',
              fontSize: 11.5,
              fontWeight: 700,
              textAlign: 'center',
            }}
          >
            Maintenez « Stop 0,8 s » pour terminer la sortie
          </div>
        ) : null}

        {/* Top row: 3 large AnimatedNumber tabular KPIs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 6,
            padding: '2px 2px 8px',
            textAlign: 'center',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 21,
                fontWeight: 800,
                lineHeight: 1.1,
                letterSpacing: '-0.02em',
                color: inkPrimary,
              }}
            >
              <AnimatedNumber
                value={distanceDisplay.value}
                suffix={distanceDisplay.suffix}
                maximumFractionDigits={distanceDisplay.decimals}
              />
            </div>
            <div style={{ marginTop: 2, fontSize: 10, fontWeight: 700, color: inkSecondary }}>
              Distance
            </div>
          </div>

          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 21,
                fontWeight: 800,
                lineHeight: 1.1,
                letterSpacing: '-0.02em',
                color: inkPrimary,
              }}
            >
              {formatElapsedClock(displayedSeconds)}
            </div>
            {isPaused ? (
              <span
                style={{
                  display: 'inline-block',
                  marginTop: 2,
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: isNightRed ? 'rgba(248, 113, 113, 0.22)' : 'rgba(180, 83, 9, 0.14)',
                  color: isNightRed ? '#FECACA' : '#92400E',
                  fontSize: 9.5,
                  fontWeight: 800,
                }}
              >
                En pause
              </span>
            ) : isAutoPaused ? (
              <span
                style={{
                  display: 'inline-block',
                  marginTop: 2,
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: isNightRed ? 'rgba(248, 113, 113, 0.2)' : 'rgba(23, 64, 44, 0.1)',
                  color: inkSecondary,
                  fontSize: 9.5,
                  fontWeight: 700,
                }}
              >
                Pause auto
              </span>
            ) : (
              <div style={{ marginTop: 2, fontSize: 10, fontWeight: 700, color: inkSecondary }}>
                Durée
              </div>
            )}
          </div>

          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 21,
                fontWeight: 800,
                lineHeight: 1.1,
                letterSpacing: '-0.02em',
                color: inkPrimary,
              }}
            >
              <AnimatedNumber value={elevGainM} prefix="+" suffix=" m" />
            </div>
            <div style={{ marginTop: 2, fontSize: 10, fontWeight: 700, color: inkSecondary }}>
              Dénivelé +
            </div>
          </div>
        </div>

        {/* 2nd telemetry row: Altitude + Speed (always shows 0 instead of dashes) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            padding: '4px 10px 8px',
            fontSize: 11.5,
            fontWeight: 700,
            color: inkSecondary,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Mountain size={12} aria-hidden="true" />
            {units === 'imperial'
              ? `${Math.round(safeAltitudeM * 3.28084)} ft`
              : `${Math.round(safeAltitudeM)} m`}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Gauge size={12} aria-hidden="true" />
            {units === 'imperial'
              ? `${(safeSpeedKmh * 0.621371).toFixed(1).replace('.', ',')} mph`
              : `${safeSpeedKmh.toFixed(1).replace('.', ',')} km/h`}
          </span>
        </div>

        {/* Full detent: Adaptive cockpit + GPS telemetry + 3 expert buttons */}
        <AnimatePresence initial={false}>
        {drawerDetent === 'full' ? (
          <motion.div
            key="gps-full-cockpit"
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.75 }}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              padding: '8px 10px',
              marginBottom: 10,
              borderRadius: 16,
              background: isNightRed
                ? 'rgba(127, 29, 29, 0.22)'
                : isSunlight
                  ? '#F4F6F4'
                  : 'rgba(23, 64, 44, 0.06)',
              fontSize: 11.5,
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Droplets size={12} aria-hidden="true" />
                Eau {safetyCorridor?.waterCount ?? 0}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Home size={12} aria-hidden="true" />
                Abris {safetyCorridor?.shelterCount ?? 0}
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  color:
                    hazardCount > 0
                      ? isNightRed
                        ? '#FCA5A5'
                        : '#B91C1C'
                      : inkPrimary,
                }}
              >
                <AlertTriangle size={12} aria-hidden="true" />
                Risques {hazardCount}
              </span>
            </div>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                color: isDeadReckoning ? '#B98A2E' : inkSecondary,
              }}
            >
              <Radio size={11} aria-hidden="true" />
              {isDeadReckoning
                ? 'Estimé'
                : gpsAccuracyM !== null
                  ? `±${Math.round(gpsAccuracyM)} m`
                  : 'GPS'}
            </span>

            {/* Cockpit adaptatif & vue spécialisée sport (Muscu Hevy / Piscine SWOLF / Ski / Multisport) */}
            <div style={{ width: '100%', marginTop: 6, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Suspense fallback={null}>
                {activeProfile.ui.defaultView === 'strength_logger_hevy' ? (
                  <LazyStrengthLoggerHevyView />
                ) : activeProfile.ui.defaultView === 'pool_laps_swolf' ? (
                  <LazyPoolLapsSwolfView />
                ) : activeProfile.ui.defaultView === 'ski_runs_lifts' ? (
                  <LazySkiRunsLiftsView
                    runsCount={0}
                    verticalDescentM={0}
                    liftAscentExcludedM={0}
                    maxSpeedKmh={currentSpeedKmh ?? 0}
                  />
                ) : activeProfile.ui.defaultView === 'multisport_legs' ? (
                  <LazyMultisportLegsView />
                ) : (
                  <GpsCockpitGrid
                    profile={activeProfile}
                    units={units}
                    customFieldOrder={effectiveFields}
                    layerVisibility={layerVisibility}
                    onToggleLayer={onToggleLayer}
                    telemetry={{
                      distanceM: activity.distanceM || 0,
                      movingS: displayedSeconds,
                      elevGainM,
                      altitudeM: currentAltitudeM,
                      speedKmh: safeSpeedKmh,
                      gradePct: liveGradePct,
                      etaMinutes: turnByTurn?.etaMinutes ?? null,
                    }}
                  />
                )}
              </Suspense>

              {/* 3 boutons 1-tap vers les sous-tiroirs experts */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                <button
                  type="button"
                  className="xp20-tactile"
                  onClick={() => setTelemetryOpen(true)}
                  style={{ ...toolPillStyle, height: 36, width: '100%' }}
                >
                  <BarChart3 size={13} aria-hidden="true" />
                  <span>Télémétrie</span>
                </button>
                <button
                  type="button"
                  className="xp20-tactile"
                  onClick={() => setSafetySosOpen(true)}
                  style={{ ...toolPillStyle, height: 36, width: '100%' }}
                >
                  <ShieldAlert size={13} aria-hidden="true" />
                  <span>Fiche SOS</span>
                </button>
                <button
                  type="button"
                  className="xp20-tactile"
                  onClick={() => setControlsOpen(true)}
                  style={{ ...toolPillStyle, height: 36, width: '100%' }}
                >
                  <SlidersHorizontal size={13} aria-hidden="true" />
                  <span>Contrôles</span>
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
        </AnimatePresence>
            </div>

            {/* Footer épinglé : Repères rapides + Pause / Repère / Stop 0,8 s toujours visible */}
            <div
              data-testid="xp20-gps-action-footer"
              style={{
                flex: 'none',
                paddingTop: drawerDetent === 'full' ? 8 : 0,
                borderTop:
                  drawerDetent === 'full'
                    ? isNightRed
                      ? '0.5px solid rgba(248, 113, 113, 0.25)'
                      : '0.5px solid rgba(23, 64, 44, 0.1)'
                    : undefined,
              }}
            >
        {/* Quick wrapped Waypoint chip popover (all 5 chips visible with zero clipping) */}
        <AnimatePresence>
        {waypointPopoverOpen && onDropWaypoint ? (
          <motion.div
            key="gps-waypoint-popover"
            role="menu"
            aria-label="Choisir un type de repère"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.7 }}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '7px 7px',
              marginBottom: 8,
              borderRadius: 16,
              background: isNightRed
                ? 'rgba(127, 29, 29, 0.28)'
                : isSunlight
                  ? '#F4F6F4'
                  : 'rgba(23, 64, 44, 0.07)',
              border: isNightRed
                ? '1px solid rgba(248, 113, 113, 0.35)'
                : '0.5px solid rgba(23, 64, 44, 0.14)',
            }}
          >
            {QUICK_WAYPOINT_CHIPS.map((chip, idx) => (
              <motion.button
                key={chip.kind}
                type="button"
                role="menuitem"
                className="xp20-tactile"
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 480, damping: 30, delay: idx * 0.025 }}
                onClick={() => {
                  onDropWaypoint({ kind: chip.kind, label: chip.label });
                  setWaypointPopoverOpen(false);
                }}
                style={{
                  flex: '0 1 auto',
                  height: 30,
                  padding: '0 10px',
                  borderRadius: 999,
                  border: isNightRed
                    ? '1px solid rgba(248, 113, 113, 0.4)'
                    : '0.5px solid rgba(23, 64, 44, 0.16)',
                  background: isNightRed ? '#220606' : '#FFFFFF',
                  color: chip.kind === 'danger' ? (isNightRed ? '#FECACA' : '#991B1B') : inkPrimary,
                  fontSize: 11.5,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {chip.icon}
                <span>{chip.label}</span>
              </motion.button>
            ))}
          </motion.div>
        ) : null}
        </AnimatePresence>

        {/* Bottom action row: 3 sleek 40px pills + SortMenuButton */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          {/* Pause / Reprendre */}
          <button
            type="button"
            className="xp20-tactile"
            onClick={onTogglePause}
            aria-label={isPaused ? 'Reprendre' : 'Mettre en pause'}
            style={{
              flex: '1 1 0',
              minHeight: 40,
              borderRadius: 999,
              border: isNightRed
                ? '1px solid rgba(248, 113, 113, 0.45)'
                : isSunlight
                  ? '1.5px solid var(--lkv-forest-950)'
                  : '0.5px solid rgba(255, 255, 255, 0.24)',
              background: isNightRed
                ? '#7F1D1D'
                : isSunlight
                  ? 'var(--lkv-forest-950)'
                  : 'linear-gradient(180deg, #1f543a, #17402c)',
              color: isNightRed ? '#FECACA' : '#FBFAF6',
              fontSize: 12,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              cursor: 'pointer',
              padding: '0 8px',
            }}
          >
            {isPaused ? (
              <Play size={14} fill="currentColor" aria-hidden="true" />
            ) : (
              <Pause size={14} aria-hidden="true" />
            )}
            <span>{isPaused ? 'Reprendre' : 'Pause'}</span>
          </button>

          {/* Repère */}
          <button
            type="button"
            className="xp20-tactile"
            onPointerDown={startRepereHold}
            onPointerUp={cancelRepereHold}
            onPointerLeave={cancelRepereHold}
            onPointerCancel={cancelRepereHold}
            onContextMenu={(e) => {
              e.preventDefault();
              setWaypointPopoverOpen(true);
            }}
            onClick={handleRepereButtonClick}
            aria-label="Poser un repère"
            aria-expanded={onDropWaypoint ? waypointPopoverOpen : undefined}
            style={{
              flex: '0.85 1 0',
              minHeight: 40,
              borderRadius: 999,
              border: isNightRed
                ? '1px solid rgba(248, 113, 113, 0.36)'
                : isSunlight
                  ? '1.5px solid var(--lkv-forest-950)'
                  : waypointPopoverOpen
                    ? '1px solid #17402C'
                    : '0.5px solid rgba(23, 64, 44, 0.16)',
              background: isNightRed
                ? '#1F0606'
                : isSunlight
                  ? '#FFFFFF'
                  : waypointPopoverOpen
                    ? 'rgba(23, 64, 44, 0.12)'
                    : 'rgba(255, 255, 255, 0.88)',
              color: inkPrimary,
              fontSize: 12,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              cursor: 'pointer',
              padding: '0 8px',
            }}
          >
            <MapPin size={14} aria-hidden="true" />
            <span>Repère</span>
          </button>

          {/* Stop (0,8 s hold) */}
          <button
            type="button"
            aria-label="Maintenir 0,8 seconde pour arrêter"
            onPointerDown={(e) => {
              if (e.button !== 0 && e.pointerType === 'mouse') return;
              beginStopHold();
            }}
            onPointerUp={() => cancelStopHold(true)}
            onPointerCancel={() => cancelStopHold(false)}
            onPointerLeave={() => cancelStopHold(false)}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                e.preventDefault();
                beginStopHold();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                cancelStopHold(true);
              }
            }}
            style={{
              position: 'relative',
              overflow: 'hidden',
              flex: '1 1 0',
              minHeight: 40,
              borderRadius: 999,
              border: isNightRed
                ? '1px solid rgba(248, 113, 113, 0.5)'
                : isSunlight
                  ? '1.5px solid #991B1B'
                  : '0.5px solid rgba(185, 28, 28, 0.24)',
              background: isNightRed ? '#2B0808' : 'rgba(185, 28, 28, 0.10)',
              color: isNightRed ? '#FECACA' : '#991B1B',
              fontSize: 12,
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              cursor: 'pointer',
              padding: '0 8px',
              userSelect: 'none',
              touchAction: 'none',
            }}
          >
            {/* Visual hold fill bar */}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                width: `${Math.round(holdProgress * 100)}%`,
                background: 'rgba(185, 28, 28, 0.28)',
                transition: holdProgress === 0 ? 'width 120ms ease' : 'none',
                pointerEvents: 'none',
              }}
            />
            <Square size={13} fill="currentColor" aria-hidden="true" style={{ position: 'relative' }} />
            <span style={{ position: 'relative', whiteSpace: 'nowrap' }}>Stop 0,8 s</span>
          </button>

          {/* Bottom-right SortMenuButton: Contrast + Safety */}
          <SortMenuButton
            value={contrast}
            defaultValue="standard"
            options={[]}
            onChange={() => {}}
            groups={menuGroups}
            label="Contraste et sécurité"
          />
        </div>
            </div>
          </motion.div>
        )}
      </motion.section>

      {/* Sous-tiroirs experts lazy-loaded (Télémétrie / Fiche SOS / Contrôles & @dnd-kit) */}
      {telemetryOpen ? (
        <Suspense fallback={null}>
          <LazyGpsTelemetrySubDrawer
            open={telemetryOpen}
            onOpenChange={setTelemetryOpen}
            profile={activeProfile}
            distanceM={activity.distanceM || 0}
            movingS={displayedSeconds}
            elevGainM={elevGainM}
            altitudeM={safeAltitudeM}
            speedKmh={safeSpeedKmh}
            gpsAccuracyM={gpsAccuracyM}
            isDeadReckoning={isDeadReckoning}
            units={units}
            samples={telemetrySamples}
            gradePct={liveGradePct}
            splits={liveSplits}
            contrast={contrast}
            glovesMode={glovesMode}
          />
        </Suspense>
      ) : null}

      {safetySosOpen ? (
        <Suspense fallback={null}>
          <LazyGpsSafetySosSubDrawer
            open={safetySosOpen}
            onOpenChange={setSafetySosOpen}
            coords={currentCoords}
            altitudeM={currentAltitudeM}
            accuracyM={gpsAccuracyM}
            beaconActive={beaconActive}
            beaconShareUrl={beaconShareUrl}
            onToggleBeacon={onToggleBeacon}
            onOpenTerrainReport={onOpenReport}
            emergencyNumber={emergencyNumber}
            contrast={contrast}
            glovesMode={glovesMode}
          />
        </Suspense>
      ) : null}

      {controlsOpen ? (
        <Suspense fallback={null}>
          <LazyGpsTerrainControlsSubDrawer
            open={controlsOpen}
            onOpenChange={setControlsOpen}
            sportSlug={activeProfile.identity.slugId}
            contrast={contrast}
            onContrastChange={onContrastChange}
            glovesMode={glovesMode}
            onToggleGlovesMode={setGlovesMode}
            rainLockActive={rainLockActive}
            onToggleRainLock={setRainLockActive}
            bivouacSleepActive={bivouacSleepActive}
            onToggleBivouacSleep={() => setBivouacSleepActive((v) => !v)}
            audioMuted={audioMuted}
            onToggleAudio={onToggleAudio}
            autoPauseEnabled={autoPauseEnabled}
            onToggleAutoPause={onToggleAutoPause}
            cockpitFields={effectiveFields}
            onReorderCockpitFields={setCustomFields}
          />
        </Suspense>
      ) : null}

      {/* Portaled 3-second SOS countdown modal with Coordinates Readout & SMS share */}
      {sosModalOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="Déclenchement Urgence SOS"
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 9999,
                background: 'rgba(11, 20, 16, 0.68)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
              }}
            >
              <div
                style={{
                  width: '100%',
                  maxWidth: 360,
                  borderRadius: 28,
                  padding: 20,
                  background: 'rgba(251, 250, 246, 0.98)',
                  border: '1px solid rgba(185, 28, 28, 0.3)',
                  boxShadow: '0 24px 60px rgba(11, 31, 23, 0.38)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 13,
                  color: '#172B24',
                }}
              >
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    background: 'rgba(185, 28, 28, 0.14)',
                    color: '#991B1B',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 26,
                    fontWeight: 900,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {sosCountdown}
                </div>

                <div>
                  <strong style={{ display: 'block', fontSize: 17, fontWeight: 900, color: '#991B1B' }}>
                    Urgence SOS {emergencyNumber}
                  </strong>
                  <span style={{ display: 'block', marginTop: 3, fontSize: 12.5, color: '#56665D' }}>
                    Déclenchement automatique dans {sosCountdown} s
                  </span>
                </div>

                {/* High-contrast GPS coordinates readout card for 112 / PGHM voice relay */}
                <div
                  style={{
                    width: '100%',
                    borderRadius: 18,
                    padding: '10px 12px',
                    background: 'rgba(23, 43, 36, 0.06)',
                    border: '0.5px solid rgba(23, 64, 44, 0.14)',
                    textAlign: 'left',
                    fontVariantNumeric: 'tabular-nums',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#56665D' }}>
                      Position à dicter (112 / PGHM)
                    </span>
                    {sosCoordReadout ? (
                      <button
                        type="button"
                        onClick={() => handleCopyText(`${sosCoordReadout.decimal} (${sosCoordReadout.dms})`, 'coords')}
                        style={{
                          height: 22,
                          padding: '0 7px',
                          borderRadius: 999,
                          border: '0.5px solid rgba(23, 64, 44, 0.18)',
                          background: '#FFFFFF',
                          color: '#172B24',
                          fontSize: 10.5,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          cursor: 'pointer',
                        }}
                      >
                        {coordsCopied ? <Check size={10} aria-hidden="true" /> : <Copy size={10} aria-hidden="true" />}
                        {coordsCopied ? 'Copié' : 'Copier'}
                      </button>
                    ) : null}
                  </div>

                  {sosCoordReadout ? (
                    <>
                      <div style={{ fontSize: 15.5, fontWeight: 900, color: '#172B24', letterSpacing: '-0.01em' }}>
                        {sosCoordReadout.decimal}
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#394D43' }}>
                        {sosCoordReadout.dms}
                      </div>
                    </>
                  ) : (
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#92400E' }}>
                      Position GPS en cours d’acquisition…
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      paddingTop: 4,
                      borderTop: '0.5px solid rgba(23, 64, 44, 0.1)',
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#172B24',
                    }}
                  >
                    <span>
                      Alt.{' '}
                      {currentAltitudeM !== null && Number.isFinite(currentAltitudeM)
                        ? `${Math.round(currentAltitudeM)} m`
                        : '0 m'}
                    </span>
                    <span>
                      Précision{' '}
                      {gpsAccuracyM !== null && Number.isFinite(gpsAccuracyM)
                        ? `±${Math.round(gpsAccuracyM)} m`
                        : isDeadReckoning
                          ? 'Estimé'
                          : '±0 m'}
                    </span>
                  </div>
                </div>

                {/* SMS share button */}
                <a
                  href={smsHref}
                  style={{
                    width: '100%',
                    height: 44,
                    borderRadius: 999,
                    border: '1px solid rgba(23, 64, 44, 0.22)',
                    background: '#FFFFFF',
                    color: '#17402C',
                    fontSize: 13.5,
                    fontWeight: 800,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 7,
                  }}
                >
                  <Send size={14} aria-hidden="true" />
                  <span>Partager ma position (SMS)</span>
                </a>

                {/* Cancel + Single-trigger Call button (no double tel: firing) */}
                <div style={{ display: 'flex', width: '100%', gap: 8 }}>
                  <button
                    type="button"
                    onClick={handleAbortSos}
                    style={{
                      flex: 1,
                      height: 46,
                      borderRadius: 999,
                      border: '0.5px solid rgba(23, 64, 44, 0.2)',
                      background: '#FFFFFF',
                      color: '#172B24',
                      fontSize: 14,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      cursor: 'pointer',
                    }}
                  >
                    <X size={15} aria-hidden="true" />
                    Annuler
                  </button>

                  <button
                    type="button"
                    onClick={fireConfirmSosOnce}
                    style={{
                      flex: 1,
                      height: 46,
                      borderRadius: 999,
                      border: 0,
                      background: '#991B1B',
                      color: '#FFFFFF',
                      fontSize: 14,
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      cursor: 'pointer',
                    }}
                  >
                    <Phone size={15} aria-hidden="true" />
                    Appeler {emergencyNumber}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

export default ExplorerGpsDrawer;
