'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CompasTripChoice } from '../server/myTrips';
import type {
  CompasDeduction,
  CompasHardSettings,
  CompasSseEvent,
  CompasV6Plan,
  PersonalizedRecommendation,
} from './types';
import { CompasWelcome } from './components/CompasWelcome';
import { GenerationStreamOverlay } from './components/GenerationStreamOverlay';
import { CompasLivingWorkspace } from './components/CompasLivingWorkspace';
import { HardSettingsDrawer } from './components/HardSettingsDrawer';
import { TripsSwitcherDrawer } from './components/TripsSwitcherDrawer';
import './compas-v6.css';

const OFFLINE_CACHE_KEY = 'lkdv.compas.v6.offline_plan';

export function CompasV6Root({
  displayName,
  profileLabel,
  recommendations,
  initialPlan,
  initialTrips = [],
  forceWelcome = false,
}: {
  displayName: string | null;
  profileLabel: string;
  recommendations: PersonalizedRecommendation[];
  initialPlan: CompasV6Plan | null;
  initialTrips?: CompasTripChoice[];
  forceWelcome?: boolean;
}) {
  const [plan, setPlanState] = useState<CompasV6Plan | null>(initialPlan);
  const [undoStack, setUndoStack] = useState<CompasV6Plan[]>([]);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'offline'>('idle');
  const [trips, setTrips] = useState<CompasTripChoice[]>(initialTrips);
  const [tripsOpen, setTripsOpen] = useState(false);
  const [loadingTripId, setLoadingTripId] = useState<string | null>(null);

  const [view, setView] = useState<'welcome' | 'streaming' | 'workspace'>(
    initialPlan && !forceWelcome ? 'workspace' : 'welcome'
  );
  const [hardSettings, setHardSettings] = useState<CompasHardSettings>({});
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [activePrompt, setActivePrompt] = useState('');
  const [activeStage, setActiveStage] = useState(1);
  const [stageDetail, setStageDetail] = useState('');
  const [streamDeductions, setStreamDeductions] = useState<CompasDeduction[]>([]);
  const [fusionStats, setFusionStats] = useState<{
    ownedCount: number;
    wornCount: number;
    socialOfferCount: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Relecture offline si aucun plan serveur et hors-ligne
  useEffect(() => {
    if (plan) {
      try {
        window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(plan));
      } catch {
        /* ignore */
      }
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      try {
        const cached = window.localStorage.getItem(OFFLINE_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as CompasV6Plan;
          if (parsed && Array.isArray(parsed.days)) {
            setPlanState(parsed);
            setView('workspace');
            setSaveState('offline');
          }
        }
      } catch {
        /* ignore */
      }
    }
  }, [plan]);

  // Persistance debouncée automatique sur toute retouche manuelle (`PATCH /api/compas/plan`)
  const persistPlan = useCallback((next: CompasV6Plan) => {
    try {
      window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    if (!next.tripId) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSaveState('offline');
      return;
    }
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSaveState('saving');
    saveTimerRef.current = setTimeout(() => {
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

  // Raccourci clavier Ctrl/⌘+Z pour annuler la dernière retouche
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

  const handleSelectTrip = useCallback(async (tripId: string) => {
    setLoadingTripId(tripId);
    setError(null);
    try {
      const res = await fetch(`/api/compas/plan?tripId=${encodeURIComponent(tripId)}`);
      const json = (await res.json()) as { success?: boolean; plan?: CompasV6Plan; error?: string };
      if (!res.ok || !json.plan) {
        setError(json.error ?? 'Impossible de charger ce voyage.');
      } else {
        setPlanState(json.plan);
        setUndoStack([]);
        setView('workspace');
        setTripsOpen(false);
      }
    } catch {
      setError('Erreur réseau lors du chargement du voyage.');
    } finally {
      setLoadingTripId(null);
    }
  }, []);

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
            setView('welcome');
          }
        }
      } catch {
        setError('Impossible de supprimer ce voyage.');
      }
    },
    [plan?.tripId]
  );

  const runGeneration = useCallback(
    async (prompt: string, existingTripId?: string | null) => {
      setError(null);
      setActivePrompt(prompt);
      setActiveStage(1);
      setStageDetail('Initialisation du copilote…');
      setStreamDeductions([]);
      setFusionStats(null);
      setView('streaming');

      try {
        const res = await fetch('/api/compas/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            tripId: existingTripId ?? null,
            hardSettings,
          }),
        });

        if (!res.ok || !res.body) {
          throw new Error('Impossible de lancer la génération.');
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split('\n\n');
          buffer = parts.pop() ?? '';

          for (const part of parts) {
            const line = part.trim();
            if (!line.startsWith('data:')) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            const ev = JSON.parse(jsonStr) as CompasSseEvent;
            if (ev.type === 'stage') {
              setActiveStage(ev.stage);
              setStageDetail(ev.detail);
            } else if (ev.type === 'deductions') {
              setStreamDeductions(ev.deductions);
            } else if (ev.type === 'fusion_stats') {
              setFusionStats({
                ownedCount: ev.ownedCount,
                wornCount: ev.wornCount,
                socialOfferCount: ev.socialOfferCount,
              });
            } else if (ev.type === 'done') {
              setPlanState(ev.plan);
              setUndoStack([]);
              setSaveState('saved');
              setView('workspace');
              if (ev.plan.tripId) {
                setTrips((prev) => {
                  const exists = prev.some((t) => t.id === ev.plan.tripId);
                  if (exists) {
                    return prev.map((t) =>
                      t.id === ev.plan.tripId
                        ? { ...t, title: ev.plan.title, startDate: ev.plan.startDate, endDate: ev.plan.endDate }
                        : t
                    );
                  }
                  return [
                    {
                      id: ev.plan.tripId!,
                      slug: ev.plan.tripSlug ?? '',
                      title: ev.plan.title,
                      startDate: ev.plan.startDate,
                      endDate: ev.plan.endDate,
                      role: 'owner',
                    },
                    ...prev,
                  ];
                });
              }
            } else if (ev.type === 'error') {
              setError(ev.message);
              setView(plan ? 'workspace' : 'welcome');
            }
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erreur inattendue lors de la préparation.');
        setView(plan ? 'workspace' : 'welcome');
      }
    },
    [hardSettings, plan]
  );

  return (
    <div className="cp6-root">
      <div className="cp6-bg" aria-hidden="true" />

      {error && (
        <div
          role="alert"
          className="cp6-panel cp6-panel-warn"
          style={{
            position: 'fixed',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 600,
            maxWidth: 'calc(100% - 32px)',
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600 }}>{error}</span>
        </div>
      )}

      {view === 'welcome' && (
        <CompasWelcome
          displayName={displayName}
          profileLabel={profileLabel}
          recommendations={recommendations}
          hardSettings={hardSettings}
          hasSavedPlan={Boolean(plan) || trips.length > 0}
          escapeDisabled={settingsOpen || tripsOpen}
          onOpenSettings={() => setSettingsOpen(true)}
          onSubmitPrompt={(p) => void runGeneration(p, null)}
          onResumeSaved={() => {
            if (plan) setView('workspace');
            else setTripsOpen(true);
          }}
          onClose={() => {
            if (plan) {
              setView('workspace');
              return;
            }
            if (typeof window !== 'undefined') {
              window.location.assign('/explorer');
            }
          }}
        />
      )}

      {view === 'streaming' && (
        <GenerationStreamOverlay
          prompt={activePrompt}
          activeStage={activeStage}
          stageDetail={stageDetail}
          deductions={streamDeductions}
          fusionStats={fusionStats}
        />
      )}

      {view === 'workspace' && plan && (
        <CompasLivingWorkspace
          plan={plan}
          saveState={saveState}
          canUndo={undoStack.length > 0}
          onUndo={handleUndo}
          onOpenTrips={() => setTripsOpen(true)}
          onPlanChange={handlePlanChange}
          onRefinePrompt={(p) => void runGeneration(p, plan.tripId)}
          onOpenSettings={() => setSettingsOpen(true)}
          onNewTrip={() => setView('welcome')}
        />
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
        onNewTrip={() => setView('welcome')}
        onClose={() => setTripsOpen(false)}
      />
    </div>
  );
}
