'use client';

import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Map as MapLibreMap } from 'maplibre-gl';
import {
  ArrowUp,
  Compass,
  FolderOpen,
  Mic,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { CompasTripChoice } from '../../server/myTrips';
import { useOverlayEntry } from '@/hooks/useOverlayEntry';
import { useKeyboardInset } from '@/hooks/useKeyboardInset';
import type {
  CompasHardSettings,
  CompasSseEvent,
  CompasV6Day,
  CompasV6Plan,
} from '../types';
import {
  CompasLiveBuildChoreographer,
  clearCompasOverlayData,
  type LiveBuildPhaseEvent,
} from '../map/compasLiveBuildChoreographer';
import { getSharedActiveTripId, setSharedActiveTripId } from '../engine/activeTripSync';
import { reconcilePlanDestination } from '../engine/realStagesFallback';
import { fetchMyTripsCoalesced } from '@/features/trips/client/fetchMyTrips';
import { CompasLivingWorkspace } from './CompasLivingWorkspace';
const HardSettingsDrawer = dynamic(
  () => import('./HardSettingsDrawer').then((m) => m.HardSettingsDrawer),
  { ssr: false },
);
const TripsSwitcherDrawer = dynamic(
  () => import('./TripsSwitcherDrawer').then((m) => m.TripsSwitcherDrawer),
  { ssr: false },
);
import '../compas-v6.css';

const OFFLINE_CACHE_KEY = 'lkdv.compas.v6.offline_plan';
const ACTIVE_VIEW_KEY = 'lkdv.compas.v6.active_view';

function readCachedCompasPlan(): CompasV6Plan | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CompasV6Plan;
    if (parsed && Array.isArray(parsed.days) && Array.isArray(parsed.kit)) {
      return parsed;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function setPersistedActiveView(v: 'workspace' | 'prompt') {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVE_VIEW_KEY, v);
  } catch {
    /* ignore */
  }
}

type HudView = 'prompt' | 'building' | 'workspace';

class CompasHudErrorBoundary extends Component<
  { children: ReactNode; onReset: () => void },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('[ExplorerCompasHud caught]', error);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          role="alert"
          className="cp6-glass-capsule"
          style={{
            position: 'fixed',
            left: 16,
            right: 16,
            bottom: 24,
            maxWidth: 420,
            margin: '0 auto',
            zIndex: 40,
            padding: '16px 18px',
            borderRadius: 20,
            background: 'rgba(255, 255, 255, 0.96)',
            color: '#172B24',
            pointerEvents: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            boxShadow: '0 16px 40px rgba(16, 36, 26, 0.24)',
          }}
        >
          <strong style={{ fontSize: 15 }}>Le panneau Compas a rencontré un imprévu</strong>
          <span style={{ fontSize: 12, color: '#56665D' }}>
            {this.state.error.message || 'Erreur inattendue lors de l’ouverture du voyage.'}
          </span>
          <button
            type="button"
            onClick={() => {
              this.setState({ error: null });
              this.props.onReset();
            }}
            style={{
              height: 38,
              borderRadius: 9999,
              border: 0,
              background: '#17402C',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Revenir à l’invite Compas
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface ExplorerCompasHudProps {
  mapInstance: MapLibreMap | null;
  initialPrompt?: string | null;
  initialTripId?: string | null;
  forceNewPrompt?: boolean;
  /** Lance automatiquement la génération dès l'ouverture (pont « Je veux vivre ça ») */
  autoStart?: boolean;
  /** Origine d'inspiration (post, story, carnet, club_event, pokedex) */
  inspirationSource?: string | null;
  /** Bouton œil carte : false = uniquement les POIs essentiels sur le tracé, true = tous les POIs */
  showAllMapPois?: boolean;
  onClose: () => void;
}

export function ExplorerCompasHud({
  mapInstance,
  initialPrompt = null,
  initialTripId = null,
  forceNewPrompt = false,
  autoStart = false,
  inspirationSource = null,
  showAllMapPois = false,
  onClose,
}: ExplorerCompasHudProps) {
  const [initialBoot] = useState<{ view: HudView; plan: CompasV6Plan | null }>(() => {
    if (forceNewPrompt || initialTripId) {
      return { view: 'prompt', plan: null };
    }
    const wantsPrompt =
      typeof window !== 'undefined' &&
      window.localStorage.getItem(ACTIVE_VIEW_KEY) === 'prompt';
    if (wantsPrompt) return { view: 'prompt', plan: null };
    const cached = readCachedCompasPlan();
    const sharedTripId = getSharedActiveTripId();
    if (cached) {
      if (sharedTripId && cached.tripId && cached.tripId !== sharedTripId) {
        return { view: 'prompt', plan: null };
      }
      return { view: 'workspace', plan: reconcilePlanDestination(cached) };
    }
    return { view: 'prompt', plan: null };
  });

  const [view, setView] = useState<HudView>(initialBoot.view);
  const keyboardInset = useKeyboardInset({ enabled: view === 'prompt' });
  const [promptText, setPromptText] = useState(initialPrompt ?? '');
  const [plan, setPlanState] = useState<CompasV6Plan | null>(initialBoot.plan);
  const [undoStack, setUndoStack] = useState<CompasV6Plan[]>([]);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'offline'>('idle');
  const [trips, setTrips] = useState<CompasTripChoice[]>([]);
  const [tripsOpen, setTripsOpen] = useState(false);
  const [loadingTripId, setLoadingTripId] = useState<string | null>(null);
  const [hardSettings, setHardSettings] = useState<CompasHardSettings>({});
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [livePhase, setLivePhase] = useState<LiveBuildPhaseEvent>({
    phase: 'idle',
    badge: 'Compas IA',
    title: 'Initialisation…',
    progress: 0,
  });

  const choreographerRef = useRef<CompasLiveBuildChoreographer | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPlanSyncRef = useRef<CompasV6Plan | null>(null);
  const mapRef = useRef<MapLibreMap | null>(mapInstance);
  mapRef.current = mapInstance;

  // Promesse de fin d'animation cinématique (pour ne pas couper brutalement Acte 2/3 quand `done` arrive vite)
  const pendingFinalPlanRef = useRef<CompasV6Plan | null>(null);
  const animationChainRef = useRef<Promise<void>>(Promise.resolve());
  const skippedRef = useRef(false);

  // En mode COMPAS, la bottom bar mobile est STRICTEMENT interdite
  const dismissHudRef = useRef<() => void>(() => {});
  useOverlayEntry(true, {
    hidesTabbar: true,
    onDismiss: () => dismissHudRef.current(),
  });

  // Nettoyage cinématique & couches carte à la sortie du mode Compas
  useEffect(() => {
    return () => {
      choreographerRef.current?.abort(mapRef.current);
      if (mapRef.current) {
        clearCompasOverlayData(mapRef.current);
      }
    };
  }, []);

  // Chargement de la liste des voyages sauvegardés + synchronisation du voyage actif partagé
  useEffect(() => {
    let active = true;
    const sharedTripId = getSharedActiveTripId();
    let loadedTrips: CompasTripChoice[] = [];
    const applyLoadedPlan = (rawPlan: CompasV6Plan, tripList: CompasTripChoice[] = loadedTrips) => {
      const match = tripList.find((t) => t.id === rawPlan.tripId);
      const reconciled = reconcilePlanDestination(
        rawPlan,
        match
          ? {
              title: match.title,
              destinationName: match.destination_name ?? match.destination ?? null,
              countryCode: match.destination_country_code ?? null,
            }
          : undefined
      );
      setPlanState(reconciled);
      if (reconciled.tripId) {
        setSharedActiveTripId(reconciled.tripId);
      }
      setView('workspace');
      setPersistedActiveView('workspace');
      try {
        window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(reconciled));
      } catch {
        /* ignore */
      }
    };

    const wantsPrompt =
      typeof window !== 'undefined' &&
      window.localStorage.getItem(ACTIVE_VIEW_KEY) === 'prompt';
    const explicitTripPromise =
      initialTripId && !forceNewPrompt
        ? fetch(`/api/compas/plan?tripId=${encodeURIComponent(initialTripId)}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((json: { plan?: CompasV6Plan } | null) => {
              if (!active || !json?.plan) return;
              applyLoadedPlan(json.plan, loadedTrips);
            })
            .catch(() => {
              /* reste sur prompt */
            })
        : null;

    const controller = new AbortController();
    void fetchMyTripsCoalesced(controller.signal)
      .then((json: { trips?: CompasTripChoice[]; items?: CompasTripChoice[] } | null) => {
        if (!active || !json) return;
        const list = Array.isArray(json.trips)
          ? json.trips
          : Array.isArray(json.items)
            ? json.items
            : [];
        loadedTrips = list;
        setTrips(list);

        if (initialBoot.plan) {
          const match = list.find((t) => t.id === initialBoot.plan?.tripId);
          if (match) {
            const reconciledCached = reconcilePlanDestination(initialBoot.plan, {
              title: match.title,
              destinationName: match.destination_name ?? match.destination ?? null,
              countryCode: match.destination_country_code ?? null,
            });
            setPlanState(reconciledCached);
          }
          if (initialBoot.plan.tripId) {
            setSharedActiveTripId(initialBoot.plan.tripId);
          }
        }

        const targetTripId =
          initialTripId ??
          (sharedTripId && list.some((t) => t.id === sharedTripId) ? sharedTripId : null) ??
          list[0]?.id ??
          null;
        const alreadyFetchedInitial = Boolean(explicitTripPromise && targetTripId === initialTripId);
        const needsLoad =
          !forceNewPrompt &&
          !wantsPrompt &&
          !alreadyFetchedInitial &&
          Boolean(targetTripId) &&
          (!initialBoot.plan || initialBoot.plan.tripId !== targetTripId);

        if (needsLoad && targetTripId) {
          void fetch(`/api/compas/plan?tripId=${encodeURIComponent(targetTripId)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((d: { plan?: CompasV6Plan } | null) => {
              if (!active || !d?.plan) return;
              applyLoadedPlan(d.plan, list);
            })
            .catch(() => {
              /* silencieux */
            });
        }
      })
      .catch(() => {
        /* silencieux */
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [initialTripId, forceNewPrompt, initialBoot.plan]);

  const flushPendingSync = useCallback(() => {
    const pending = pendingPlanSyncRef.current;
    if (!pending?.tripId) return;
    pendingPlanSyncRef.current = null;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    try {
      void fetch('/api/compas/plan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripId: pending.tripId, plan: pending }),
        keepalive: true,
      });
    } catch {
      /* ignore */
    }
  }, []);

  // Sauvegarde garantie à la fermeture de l'onglet/app ou quand on quitte le mode Compas
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHide = () => flushPendingSync();
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      flushPendingSync();
    };
  }, [flushPendingSync]);

  const persistPlan = useCallback((next: CompasV6Plan) => {
    try {
      window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(next));
      setPersistedActiveView('workspace');
    } catch {
      /* ignore */
    }
    if (!next.tripId) return;
    pendingPlanSyncRef.current = next;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSaveState('offline');
      return;
    }
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSaveState('saving');
    saveTimerRef.current = setTimeout(() => {
      pendingPlanSyncRef.current = null;
      void fetch('/api/compas/plan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripId: next.tripId, plan: next }),
      })
        .then((res) => setSaveState(res.ok ? 'saved' : 'offline'))
        .catch(() => setSaveState('offline'));
    }, 650);
  }, []);

  const handlePlanChange = useCallback(
    (next: CompasV6Plan) => {
      setPlanState((prev) => {
        if (prev) setUndoStack((st) => [...st.slice(-19), prev]);
        return next;
      });
      persistPlan(next);
    },
    [persistPlan]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((st) => {
      if (st.length === 0) return st;
      const previous = st[st.length - 1];
      setPlanState(previous);
      persistPlan(previous);
      return st.slice(0, -1);
    });
  }, [persistPlan]);

  // Raccourci clavier Ctrl/⌘+Z
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
      const t = e.target;
      if (t instanceof Element && t.closest('input, textarea, select')) return;
      if (undoStack.length === 0) return;
      e.preventDefault();
      handleUndo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, undoStack.length]);

  const handleSelectTrip = useCallback(
    async (tripId: string) => {
      setLoadingTripId(tripId);
      setError(null);
      try {
        const res = await fetch(`/api/compas/plan?tripId=${encodeURIComponent(tripId)}`);
        const json = (await res.json()) as { success?: boolean; plan?: CompasV6Plan; error?: string };
        if (!res.ok || !json.plan) {
          setError(json.error ?? 'Impossible de charger ce voyage.');
        } else {
          const match = trips.find((t) => t.id === tripId);
          const reconciled = reconcilePlanDestination(
            json.plan,
            match
              ? {
                  title: match.title,
                  destinationName: match.destination_name ?? match.destination ?? null,
                  countryCode: match.destination_country_code ?? null,
                }
              : undefined
          );
          setPlanState(reconciled);
          setSharedActiveTripId(tripId);
          setUndoStack([]);
          setView('workspace');
          setPersistedActiveView('workspace');
          try {
            window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(reconciled));
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.set('compas', '1');
              url.searchParams.set('tripId', tripId);
              url.searchParams.delete('nouvelle');
              window.history.replaceState(window.history.state, '', url.toString());
            }
          } catch {
            /* ignore */
          }
          setTripsOpen(false);
        }
      } catch {
        setError('Erreur réseau lors du chargement du voyage.');
      } finally {
        setLoadingTripId(null);
      }
    },
    [trips]
  );

  const handleDeleteTrip = useCallback(
    async (tripId: string) => {
      try {
        const res = await fetch(`/api/compas/plan?tripId=${encodeURIComponent(tripId)}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          setTrips((prev) => prev.filter((t) => t.id !== tripId));
          if (plan?.tripId === tripId) {
            setPlanState(null);
            setView('prompt');
          }
        }
      } catch {
        setError('Impossible de supprimer ce voyage.');
      }
    },
    [plan?.tripId]
  );

  const speechRecRef = useRef<{ stop: () => void } | null>(null);

  const handleVoiceDictate = () => {
    if (typeof window === 'undefined') return;
    if (listening && speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore
      }
      speechRecRef.current = null;
      setListening(false);
      return;
    }
    type SpeechRecCtor = new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: ((ev: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setError('Dictée web indisponible ici — utilise le bouton micro du clavier de ton téléphone.');
      return;
    }
    try {
      setError(null);
      const rec = new Ctor();
      rec.lang = 'fr-FR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      speechRecRef.current = rec;
      setListening(true);
      rec.onresult = (ev) => {
        const text = ev.results?.[0]?.[0]?.transcript?.trim();
        if (text) setPromptText((prev) => (prev ? `${prev} ${text}` : text));
      };
      rec.onerror = (ev) => {
        speechRecRef.current = null;
        setListening(false);
        if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
          setError('Accès au micro refusé — autorise le micro ou utilise la dictée du clavier.');
        } else {
          setError('Dictée interrompue — réessaie ou utilise le clavier.');
        }
      };
      rec.onend = () => {
        speechRecRef.current = null;
        setListening(false);
      };
      rec.start();
    } catch {
      speechRecRef.current = null;
      setListening(false);
      setError('Impossible de démarrer la dictée vocale sur cet appareil.');
    }
  };

  const commitFinalPlan = useCallback((finalPlan: CompasV6Plan) => {
    const reconciled = reconcilePlanDestination(finalPlan);
    setPlanState(reconciled);
    setSaveState(reconciled.persisted ? 'saved' : 'offline');
    setPersistedActiveView('workspace');
    if (reconciled.tripId) {
      setSharedActiveTripId(reconciled.tripId);
    }
    try {
      window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(reconciled));
    } catch {
      /* ignore */
    }
    if (reconciled.tripId) {
      setTrips((prev) => {
        const filtered = prev.filter((t) => t.id !== reconciled.tripId);
        return [
          {
            id: reconciled.tripId as string,
            slug: reconciled.tripSlug ?? '',
            title: reconciled.title,
            destination: reconciled.destination,
            destination_name: reconciled.destination,
            startDate: reconciled.startDate,
            endDate: reconciled.endDate,
            daysCount: reconciled.durationDays,
            budgetEur: reconciled.totalBudgetEur,
            updatedAt: reconciled.generatedAt,
          },
          ...filtered,
        ];
      });
    }
    setView('workspace');
  }, []);

  const runLiveGeneration = useCallback(
    async (prompt: string, existingTripId?: string | null) => {
      const trimmed = prompt.trim();
      if (trimmed.length < 2) return;

      setError(null);
      setView('building');
      skippedRef.current = false;
      pendingFinalPlanRef.current = null;

      if (!choreographerRef.current) {
        choreographerRef.current = new CompasLiveBuildChoreographer();
      }
      const choreographer = choreographerRef.current;
      const map = mapRef.current;

      // ACTE 1 : Dézoom immédiat sur le globe terrestre entier pendant que l'API démarre
      if (map) {
        choreographer.startOrbitalPullback(map, setLivePhase);
      } else {
        setLivePhase({
          phase: 'orbital',
          badge: 'Orbite terrestre',
          title: 'Localisation de ta destination…',
          progress: 0.1,
        });
      }

      animationChainRef.current = Promise.resolve();
      let diveTriggered = false;
      let povTriggered = false;

      const enqueueDive = (target: { destination: string; lat: number; lon: number }) => {
        if (diveTriggered || skippedRef.current || !mapRef.current) return;
        diveTriggered = true;
        animationChainRef.current = animationChainRef.current.then(() => {
          if (skippedRef.current || !mapRef.current) return;
          return choreographer.playAtmosphericDive(mapRef.current, target, setLivePhase);
        });
      };

      const enqueuePovBuild = (payload: {
        destination: string;
        days: CompasV6Day[];
        routeGeojson: { type: 'LineString'; coordinates: [number, number][] } | null;
      }) => {
        if (povTriggered || skippedRef.current || !mapRef.current) return;
        povTriggered = true;
        const coords: [number, number][] =
          payload.routeGeojson?.coordinates && payload.routeGeojson.coordinates.length >= 2
            ? payload.routeGeojson.coordinates
            : payload.days
                .filter((d) => typeof d.lat === 'number' && typeof d.lon === 'number')
                .map((d) => [d.lon as number, d.lat as number]);

        animationChainRef.current = animationChainRef.current.then(() => {
          if (skippedRef.current || !mapRef.current) return;
          return choreographer.playLivePovTraceBuild(mapRef.current, {
            destination: payload.destination,
            routeCoords: coords,
            days: payload.days,
            onPhase: setLivePhase,
          });
        });
      };

      try {
        const res = await fetch('/api/compas/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: trimmed,
            tripId: existingTripId ?? undefined,
            hardSettings,
          }),
        });

        if (!res.ok || !res.body) {
          const text = await res.text().catch(() => '');
          let msg = 'Impossible de générer ce voyage pour le moment.';
          try {
            const parsed = JSON.parse(text) as { error?: string };
            if (parsed.error) msg = parsed.error;
          } catch {
            /* ignore */
          }
          choreographer.abort(mapRef.current);
          setError(msg);
          setView(plan ? 'workspace' : 'prompt');
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            const line = frame
              .split('\n')
              .find((l) => l.startsWith('data:'));
            if (!line) continue;
            const raw = line.slice(5).trim();
            if (!raw) continue;
            let event: CompasSseEvent;
            try {
              event = JSON.parse(raw) as CompasSseEvent;
            } catch {
              continue;
            }

            if (event.type === 'destination_locked') {
              enqueueDive({
                destination: event.destination,
                lat: event.lat,
                lon: event.lon,
              });
            } else if (event.type === 'route_ready') {
              enqueuePovBuild({
                destination: event.destination,
                days: event.days,
                routeGeojson: event.routeGeojson,
              });
            } else if (event.type === 'stage' && !diveTriggered) {
              setLivePhase((prev) => ({
                ...prev,
                title: event.label,
                detail: event.detail,
              }));
            } else if (event.type === 'done') {
              pendingFinalPlanRef.current = event.plan;
              // Si jamais destination_locked / route_ready n'étaient pas encore passés, on lance la séquence
              const firstDay = event.plan.days.find(
                (d) => typeof d.lat === 'number' && typeof d.lon === 'number'
              );
              if (!diveTriggered && firstDay) {
                enqueueDive({
                  destination: event.plan.destination,
                  lat: firstDay.lat as number,
                  lon: firstDay.lon as number,
                });
              }
              if (!povTriggered) {
                enqueuePovBuild({
                  destination: event.plan.destination,
                  days: event.plan.days,
                  routeGeojson: event.plan.routeGeojson ?? null,
                });
              }

              // Attend la fin propre du tracé POV (max ~2 s) puis ouvre le workspace complet
              await animationChainRef.current;
              if (!skippedRef.current) {
                commitFinalPlan(event.plan);
              }
            } else if (event.type === 'error') {
              choreographer.abort(mapRef.current);
              setError(event.message);
              setView(plan ? 'workspace' : 'prompt');
            }
          }
        }
      } catch {
        choreographer.abort(mapRef.current);
        setError('Connexion interrompue pendant la génération. Réessaie dans un instant.');
        setView(plan ? 'workspace' : 'prompt');
      }
    },
    [hardSettings, plan, commitFinalPlan]
  );

  // Auto-démarrage immédiat depuis le pont d'inspiration « Je veux vivre ça » (autostart=1)
  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (!autoStart || !initialPrompt || autoStartedRef.current) return;
    const trimmed = initialPrompt.trim();
    if (trimmed.length < 2) return;
    autoStartedRef.current = true;
    setPromptText(trimmed);
    if (inspirationSource) {
      setLivePhase((prev) => ({
        ...prev,
        badge: 'Je veux vivre ça',
        title: 'Création de ton voyage inspiré…',
      }));
    }
    void runLiveGeneration(trimmed);
  }, [autoStart, initialPrompt, inspirationSource, runLiveGeneration]);

  // Échap (Escape) depuis Nouveau voyage (+) : restaure le voyage actif si présent,
  // sinon ferme proprement Compas (jamais de piège sans issue).
  const handleDismissPrompt = useCallback(() => {
    if (plan) {
      setView('workspace');
      setPersistedActiveView('workspace');
      return;
    }
    onClose();
  }, [plan, onClose]);

  dismissHudRef.current = () => {
    if (view !== 'prompt' || settingsOpen || tripsOpen) return;
    handleDismissPrompt();
  };

  const handleSkipCinematic = () => {
    skippedRef.current = true;
    choreographerRef.current?.abort(mapRef.current);
    if (pendingFinalPlanRef.current) {
      commitFinalPlan(pendingFinalPlanRef.current);
    }
  };

  return (
    <div
      className="cp6-root cp6-explorer-hud"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 28,
        pointerEvents: 'none',
        background: 'transparent',
      }}
    >
      {/* Effet Motion Design d'entrée atmosphérique (Acte 2 : lignes radiales + halo bleu doux) */}
      {view === 'building' && livePhase.phase === 'diving' && (
        <div
          className="cp6-atmo-dive-overlay"
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 29,
            pointerEvents: 'none',
            background:
              'radial-gradient(circle at 50% 45%, rgba(255,255,255,0) 44%, rgba(56,189,248,0.08) 78%, rgba(9,22,40,0.16) 100%)',
            animation: 'cp6AtmoFlash 2800ms ease-out forwards',
          }}
        />
      )}

      {/* ÉTAT 1 : INVITE DE COMMANDE FLOTTANTE MINIMALISTE TOUT EN BAS (ZÉRO PAGE D'ACCUEIL, ZÉRO BOTTOM BAR) */}
      {view === 'prompt' && (
        <>
          <div
            className="cp6-hud-prompt-top"
            style={{
              position: 'fixed',
              top: 'calc(var(--safe-top, 0px) + 12px)',
              right: 64,
              zIndex: 35,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              pointerEvents: 'auto',
            }}
          >
            {plan && (
              <button
                type="button"
                className="cp6-glass-capsule"
                onClick={handleDismissPrompt}
                aria-label="Revenir au voyage actif"
                style={{
                  height: 38,
                  padding: '0 12px',
                  border: '0.5px solid rgba(23, 43, 36, 0.12)',
                  background: 'rgba(255, 255, 255, 0.88)',
                  color: '#17402C',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Compass size={14} aria-hidden="true" />
                Revenir au voyage
              </button>
            )}
            <button
              type="button"
              className="cp6-icon-btn cp6-glass-capsule"
              aria-label="Fermer Compas"
              title="Fermer Compas"
              onClick={onClose}
              style={{
                width: 38,
                height: 38,
                background: 'rgba(255, 255, 255, 0.88)',
                color: '#17402C',
                border: '0.5px solid rgba(23, 43, 36, 0.12)',
              }}
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          {error && (
            <div
              role="alert"
              className="cp6-glass-capsule"
              style={{
                position: 'fixed',
                left: 16,
                right: 16,
                bottom:
                  keyboardInset > 0
                    ? `${keyboardInset + 82}px`
                    : 'calc(max(18px, env(safe-area-inset-bottom, 18px)) + 74px)', // lkdv-safe-area-ok (bottom bar interdite en mode Compas)
                transition: 'bottom 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                maxWidth: 520,
                margin: '0 auto',
                zIndex: 34,
                padding: '10px 14px',
                borderRadius: 16,
                fontSize: 12.5,
                fontWeight: 600,
                color: '#9A3412',
                background: 'rgba(255, 247, 237, 0.94)',
                pointerEvents: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Fermer l'alerte"
                style={{ border: 0, background: 'transparent', cursor: 'pointer', color: '#9A3412' }}
              >
                <X size={14} />
              </button>
            </div>
          )}

          <form
            data-testid="cp6-floating-prompt"
            onSubmit={(e) => {
              e.preventDefault();
              void runLiveGeneration(promptText);
            }}
            className="cp6-glass-capsule cp6-animate-in"
            style={{
              position: 'fixed',
              left: 14,
              right: 14,
              bottom:
                keyboardInset > 0
                  ? `${keyboardInset + 12}px`
                  : 'max(18px, env(safe-area-inset-bottom, 18px))', // lkdv-safe-area-ok (bottom bar interdite en mode Compas)
              transition: 'bottom 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              maxWidth: 560,
              margin: '0 auto',
              zIndex: 35,
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 8px 7px 12px',
              borderRadius: 9999,
              background: 'rgba(255, 255, 255, 0.90)',
              backdropFilter: 'blur(28px) saturate(1.25)',
              WebkitBackdropFilter: 'blur(28px) saturate(1.25)',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.96), 0 14px 36px rgba(16, 36, 26, 0.22)',
              border: '1px solid rgba(23, 64, 44, 0.14)',
            }}
          >
            <Compass size={17} color="#17402C" style={{ flexShrink: 0 }} aria-hidden="true" />
            <input
              type="text"
              autoFocus
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDismissPrompt();
                }
              }}
              placeholder="Où veux-tu partir ? (ex. 3j dans les Écrins…)"
              aria-label="Décris ton envie de voyage Compas"
              style={{
                flex: '1 1 auto',
                minWidth: 0,
                minHeight: 44,
                border: 0,
                outline: 'none',
                background: 'transparent',
                fontSize: 14,
                fontWeight: 500,
                color: '#172920',
                padding: '10px 4px',
              }}
            />

            {trips.length > 0 && (
              <button
                type="button"
                className="cp6-icon-btn"
                aria-label={`Mes voyages sauvegardés (${trips.length})`}
                title="Mes voyages"
                onClick={() => setTripsOpen(true)}
              >
                <FolderOpen size={16} />
              </button>
            )}

            <button
              type="button"
              className="cp6-icon-btn"
              aria-label="Réglages avancés Compas"
              title="Réglages en dur"
              onClick={() => setSettingsOpen(true)}
            >
              <SlidersHorizontal size={16} />
            </button>

            <button
              type="button"
              className="cp6-icon-btn"
              aria-label="Dicter à la voix"
              onClick={handleVoiceDictate}
              style={
                listening
                  ? { background: 'var(--cp6-warn-bg)', color: 'var(--cp6-warn)' }
                  : undefined
              }
            >
              <Mic size={16} />
            </button>

            <button
              type="submit"
              className="cp6-icon-btn"
              data-primary="true"
              disabled={promptText.trim().length < 2}
              aria-label="Lancer la création live du voyage"
              style={{
                background: promptText.trim().length >= 2 ? '#17402C' : 'rgba(23,64,44,0.16)',
                color: '#ffffff',
              }}
            >
              <ArrowUp size={17} />
            </button>
          </form>
        </>
      )}

      {/* ÉTAT 2 : PILULE TÉLÉMÉTRIE CINÉMATIQUE LIVE (ZÉRO MODALE PLEIN ÉCRAN) */}
      {view === 'building' && (
        <div
          role="status"
          aria-live="polite"
          data-testid="cp6-live-telemetry-pill"
          className="cp6-glass-capsule cp6-animate-in"
          style={{
            position: 'fixed',
            left: 14,
            right: 14,
            bottom: 'max(22px, env(safe-area-inset-bottom, 22px))', // lkdv-safe-area-ok (bottom bar interdite en mode Compas)
            width: 'fit-content',
            margin: '0 auto',
            zIndex: 35,
            pointerEvents: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 14px',
            borderRadius: 9999,
            maxWidth: 'calc(100vw - 28px)',
            background: 'rgba(17, 36, 27, 0.88)',
            color: '#F5F7F5',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            boxShadow: '0 14px 36px rgba(9, 22, 16, 0.34)',
            border: '1px solid rgba(255, 255, 255, 0.16)',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 8,
              height: 8,
              borderRadius: 9999,
              background: '#34D399',
              boxShadow: '0 0 12px #34D399',
              flexShrink: 0,
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: '#A7F3D0',
              }}
            >
              {livePhase.badge}
            </span>
            <strong
              style={{
                fontSize: 13,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: 210,
              }}
            >
              {livePhase.title}
            </strong>
          </div>
          {pendingFinalPlanRef.current && (
            <button
              type="button"
              onClick={handleSkipCinematic}
              style={{
                border: 0,
                borderRadius: 9999,
                padding: '5px 10px',
                fontSize: 11.5,
                fontWeight: 700,
                background: 'rgba(255,255,255,0.16)',
                color: '#ffffff',
                cursor: 'pointer',
              }}
            >
              Passer
            </button>
          )}
        </div>
      )}

      {/* ÉTAT 3 : WORKSPACE COMPAS V6 COMPLET SUR LA CARTE PARTAGÉE EXPLORER (100 % DES FONCTIONS) */}
      {view === 'workspace' && plan && (
        <CompasHudErrorBoundary
          onReset={() => {
            setView('prompt');
            if (mapRef.current) clearCompasOverlayData(mapRef.current);
          }}
        >
          <CompasLivingWorkspace
            plan={plan}
            saveState={saveState}
            canUndo={undoStack.length > 0}
            onUndo={handleUndo}
            onOpenTrips={() => setTripsOpen(true)}
            onPlanChange={handlePlanChange}
            onRefinePrompt={(refined) => void runLiveGeneration(refined, plan.tripId)}
            onOpenSettings={() => setSettingsOpen(true)}
            onNewTrip={() => {
              setPromptText('');
              setView('prompt');
              setPersistedActiveView('prompt');
              if (mapRef.current) clearCompasOverlayData(mapRef.current);
            }}
            showAllPois={showAllMapPois}
            externalMap={mapInstance}
            onExitCompas={onClose}
          />
        </CompasHudErrorBoundary>
      )}

      <HardSettingsDrawer
        open={settingsOpen}
        settings={hardSettings}
        onChange={setHardSettings}
        onReset={() => setHardSettings({})}
        onClose={() => setSettingsOpen(false)}
      />

      <TripsSwitcherDrawer
        open={tripsOpen}
        trips={trips}
        activeTripId={plan?.tripId ?? null}
        loadingId={loadingTripId}
        onSelectTrip={(id) => void handleSelectTrip(id)}
        onDeleteTrip={(id) => void handleDeleteTrip(id)}
        onNewTrip={() => {
          setTripsOpen(false);
          setPromptText('');
          setView('prompt');
          setPersistedActiveView('prompt');
          if (mapRef.current) clearCompasOverlayData(mapRef.current);
        }}
        onClose={() => setTripsOpen(false)}
      />
    </div>
  );
}
