'use client';

import { CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import type { CompasDeduction } from '../types';

const STAGES: Array<{ id: 1 | 2 | 3 | 4 | 5; label: string }> = [
  { id: 1, label: 'Compréhension & déductions automatiques' },
  { id: 2, label: 'Scan profil, inventaire, usure & abonnés' },
  { id: 3, label: 'Itinéraire jour par jour & carte 3D' },
  { id: 4, label: 'Sac intelligent & offres réseau / boutique' },
  { id: 5, label: 'Budget, météo, sécurité & réservations intégrées' },
];

export function GenerationStreamOverlay({
  prompt,
  activeStage,
  stageDetail,
  deductions,
  fusionStats,
}: {
  prompt: string;
  activeStage: number;
  stageDetail: string;
  deductions: CompasDeduction[];
  fusionStats: { ownedCount: number; wornCount: number; socialOfferCount: number } | null;
}) {
  return (
    <main className="cp6-stream-wrap" aria-live="polite">
      <section className="cp6-stream-card cp6-glass-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Sparkles size={20} color="var(--cp6-brand)" />
          <div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: 'var(--cp6-brand)' }}>
              Préparation complète en cours…
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--cp6-ink2)' }}>
              « {prompt} »
            </p>
          </div>
        </div>

        <div className="cp6-stage-list">
          {STAGES.map((st) => {
            const state = activeStage > st.id ? 'done' : activeStage === st.id ? 'active' : 'pending';
            return (
              <div key={st.id} className="cp6-stage-row" data-state={state}>
                {state === 'done' ? (
                  <CheckCircle2 size={18} />
                ) : state === 'active' ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <span style={{ width: 18, height: 18, display: 'inline-block', opacity: 0.3 }}>•</span>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span>{st.label}</span>
                  {state === 'active' && stageDetail && (
                    <small style={{ fontWeight: 400, opacity: 0.85 }}>{stageDetail}</small>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {fusionStats && (
          <div className="cp6-panel cp6-panel-good">
            <strong style={{ fontSize: 13, color: 'var(--cp6-good)' }}>
              Fusion profil & réseau active
            </strong>
            <span style={{ fontSize: 13 }}>
              {fusionStats.ownedCount} objets prêts dans ton sac · {fusionStats.wornCount} alerte(s)
              usure/entretien · {fusionStats.socialOfferCount} offre(s) trouvée(s) chez tes abonnés
            </span>
          </div>
        )}

        {deductions.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {deductions.slice(0, 5).map((d) => (
              <span key={d.key} className="cp6-chip">
                {d.label} : {d.value}
              </span>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
