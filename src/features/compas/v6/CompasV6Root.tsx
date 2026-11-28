'use client';

import { useCallback, useState } from 'react';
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
import './compas-v6.css';

export function CompasV6Root({
  displayName,
  profileLabel,
  recommendations,
  initialPlan,
  forceWelcome = false,
}: {
  displayName: string | null;
  profileLabel: string;
  recommendations: PersonalizedRecommendation[];
  initialPlan: CompasV6Plan | null;
  forceWelcome?: boolean;
}) {
  const [plan, setPlan] = useState<CompasV6Plan | null>(initialPlan);
  const [view, setView] = useState<'welcome' | 'streaming' | 'workspace'>(
    initialPlan && !forceWelcome ? 'workspace' : 'welcome'
  );
  const [hardSettings, setHardSettings] = useState<CompasHardSettings>({});
  const [settingsOpen, setSettingsOpen] = useState(false);

  // État du streaming temps réel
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
              setPlan(ev.plan);
              setView('workspace');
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
          hasSavedPlan={Boolean(plan)}
          onOpenSettings={() => setSettingsOpen(true)}
          onSubmitPrompt={(p) => void runGeneration(p, null)}
          onResumeSaved={plan ? () => setView('workspace') : undefined}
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
          onPlanChange={setPlan}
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
    </div>
  );
}
