'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, CloudOff, Compass, Send, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { buildExplorerTwinV1, evaluateCortex, type ProactiveProposal } from '@/brains';
import { CortexProposalPill } from '@/brains/proposals/CortexProposalPill';
import { resolveActivityContract } from '../brain/coupledFatigue';
import { saveOfflineFieldPack } from '../brain/offlineFieldPack';
import type { OfflineFieldPack, RouteVariantRole } from '../brain/types';
import type { CompasV6Plan } from '../types';

interface CompasBrainPanelProps {
  plan: CompasV6Plan;
  onPlanChange?: (next: CompasV6Plan) => void;
}

/**
 * Panneau natif Compas Brain V6 dans la vue d'ensemble :
 * - Statut des 7 invariants (Vérifié / Abstention / À confirmer)
 * - 3 variantes comparables actives sur le plan + apprentissage Bradley-Terry live (POST /api/compas/feedback)
 * - Guide Complet (pièges locaux, pépites vérifiées sur vrais POIs, conseil sac)
 * - Barre Copilot Replan en 1 phrase (POST /api/compas/replan)
 * - Sauvegarde 1-clic du Pack Terrain Offline dans IndexedDB + Plans B
 */
export function CompasBrainPanel({ plan, onPlanChange }: CompasBrainPanelProps) {
  const brain = plan.brain;
  const [selectedRole, setSelectedRole] = useState<RouteVariantRole>(
    brain?.variants[0]?.role ?? 'recommended'
  );
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [showPlansB, setShowPlansB] = useState(false);
  const [replanInput, setReplanInput] = useState('');
  const [replanBusy, setReplanBusy] = useState(false);
  const [replanMessage, setReplanMessage] = useState<string | null>(null);

  const [dbCortexProposals, setDbCortexProposals] = useState<ProactiveProposal[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/cortex/proposals?surface=compas')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; proposals?: ProactiveProposal[] } | null) => {
        if (!cancelled && data?.ok && Array.isArray(data.proposals)) {
          setDbCortexProposals(data.proposals);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [plan.tripId]);

  const cortexProposals = useMemo<ProactiveProposal[]>(() => {
    const localProposals: ProactiveProposal[] = [];
    const firstDay = plan.days[0];
    if (firstDay) {
      const twin = buildExplorerTwinV1({
        userId: 'compas-member',
        level: 'regulier',
        archetype: 'polyvalent',
        sessions: [],
        gearSummary: { basePackKg: 8.2, sleepingBagComfortC: 5, criticalWearAlerts: 0 },
        wishes: [],
        clubs: [],
        pokedexKingdoms: [],
        typicalDailyBudgetEur: Math.round((plan.budgetPerPersonEur || 100) / Math.max(1, plan.durationDays || 1)),
      });
      localProposals.push(
        ...evaluateCortex({
          trigger: 'trip_plan',
          surface: 'explorer',
          twin,
          targetEntityType: 'trip',
          targetEntityId: plan.tripId ?? null,
          context: {
            stage: {
              distanceKm: firstDay.distanceKm ?? 15,
              elevationGainM: firstDay.elevationGainM ?? 650,
              departHour: 9,
              sunsetHour: 19.5,
              mode: 'trail',
            },
          },
        }).proposals
      );
    }

    const seen = new Set<string>();
    const merged: ProactiveProposal[] = [];
    for (const p of [...dbCortexProposals, ...localProposals]) {
      if (seen.has(p.headline)) continue;
      seen.add(p.headline);
      merged.push(p);
    }
    return merged;
  }, [plan, dbCortexProposals]);

  if (!brain) return null;

  const passedCount = brain.invariants.filter((c) => c.passed).length;
  const totalInvariants = brain.invariants.length;
  const briefing = brain.copilotBriefing;
  const needsVerifiedRepli = resolveActivityContract(plan.activity, plan.nights).requiresPlanB;

  async function handleSelectVariant(role: RouteVariantRole) {
    if (!brain) return;
    setSelectedRole(role);
    const chosen = brain.variants.find((v) => v.role === role);
    const baseline = brain.variants[0];
    const rejected = brain.variants.find((v) => v.role !== role);
    if (!chosen) return;

    if (onPlanChange && baseline && baseline.totalKm > 0) {
      const kmRatio = chosen.totalKm / baseline.totalKm;
      const dplusRatio = baseline.totalDplusM > 0 ? chosen.totalDplusM / baseline.totalDplusM : kmRatio;
      const updatedDays = plan.days.map((d) => ({
        ...d,
        distanceKm: d.distanceKm != null ? Number(Math.max(1.5, d.distanceKm * kmRatio).toFixed(1)) : d.distanceKm,
        elevationGainM: d.elevationGainM != null ? Math.round(d.elevationGainM * dplusRatio) : d.elevationGainM,
      }));
      onPlanChange({
        ...plan,
        days: updatedDays,
        budgetPerPersonEur: chosen.estimatedBudgetEur,
        totalBudgetEur: chosen.estimatedBudgetEur * Math.max(1, plan.partySize),
      });
    }

    try {
      await fetch('/api/compas/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId: plan.tripId ?? undefined,
          eventType: 'variant_chosen',
          contextVector: chosen.contextVector,
          rejectedContextVector: rejected?.contextVector,
          reward: 0.8,
          metadata: { role, destination: plan.destination },
        }),
      });
      setFeedbackSaved(true);
    } catch {
      // Hors-ligne ou non connecté : silencieux
    }
  }

  async function handleCopilotReplan(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = replanInput.trim();
    if (!trimmed || replanBusy) return;
    setReplanBusy(true);
    setReplanMessage(null);
    try {
      const res = await fetch('/api/compas/replan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instruction: trimmed, plan }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        updatedPlan?: CompasV6Plan;
        patch?: { explanation?: string };
      };
      if (res.ok && json.ok && json.updatedPlan && onPlanChange) {
        onPlanChange(json.updatedPlan);
        setReplanMessage(json.patch?.explanation ?? 'Itinéraire ajusté.');
        setReplanInput('');
      } else {
        setReplanMessage('Impossible d’appliquer cette consigne pour le moment.');
      }
    } catch {
      setReplanMessage('Copilote indisponible hors-ligne.');
    } finally {
      setReplanBusy(false);
    }
  }

  async function handleSaveOfflinePack() {
    if (!brain) return;
    const pack: OfflineFieldPack = {
      schemaVersion: 1,
      tripId: plan.tripId ?? `local-${plan.destination.toLowerCase().replace(/\s+/g, '-')}`,
      generatedAtIso: new Date().toISOString(),
      destination: plan.destination,
      activity: plan.activity,
      days: brain.dayStates,
      refuges: [],
      waterPoints: [],
      escapeAnchors: [],
      weatherByDay: [],
      learningState: {
        paceUpFactor: 1.0,
        paceDownFactor: 1.0,
        packSensitivity: 1.0,
      },
    };
    const ok = await saveOfflineFieldPack(pack);
    if (ok) setOfflineSaved(true);
  }

  const shortVariantLabel = (role: RouteVariantRole, fallback: string) => {
    if (role === 'balanced_recommended') return 'Équilibré';
    if (role === 'gentler_comfort') return 'Doux';
    if (role === 'safer_sheltered') return 'Abrité';
    return fallback.split(' ')[0];
  };

  return (
    <section
      aria-label="Analyse Compas Brain"
      style={{
        borderRadius: 18,
        background: 'rgba(255, 255, 255, 0.92)',
        border: '1px solid rgba(23, 64, 44, 0.09)',
        padding: '12px 13px',
        display: 'flex',
        flexDirection: 'column',
        gap: 11,
      }}
    >
      {/* Ligne 1 : Statut certification + Pack hors-ligne */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span
          className="cp6-chip"
          data-tone={brain.abstained || needsVerifiedRepli ? 'warn' : brain.invariantsAllPassed ? 'good' : 'neutral'}
        >
          {brain.abstained || needsVerifiedRepli ? (
            <ShieldAlert size={12} aria-hidden="true" />
          ) : (
            <ShieldCheck size={12} aria-hidden="true" />
          )}
          {brain.abstained
            ? 'Abstention sécurité'
            : needsVerifiedRepli
              ? 'Brouillon · repli non vérifié'
              : `Contrôles ${passedCount}/${totalInvariants}`}
        </span>
        <button
          type="button"
          onClick={handleSaveOfflinePack}
          aria-label="Enregistrer le pack terrain hors-ligne"
          style={{
            border: '1px solid rgba(23, 64, 44, 0.14)',
            background: offlineSaved ? 'rgba(34, 97, 72, 0.12)' : 'transparent',
            color: '#17402C',
            borderRadius: 9999,
            padding: '4px 10px',
            fontSize: 11.5,
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer',
          }}
        >
          <CloudOff size={12} aria-hidden="true" />
          <span>{offlineSaved ? 'Pack prêt ✓' : 'Pack hors-ligne'}</span>
        </button>
      </div>

      {brain.abstentionReason && (
        <p className="cp6-note" role="alert" style={{ margin: 0 }}>
          {brain.abstentionReason}
        </p>
      )}

      {cortexProposals.length > 0 && (
        <CortexProposalPill
          proposals={cortexProposals}
          onApply={async (proposal) => {
            if (proposal.actionPatch.routeRole === 'sheltered') {
              if (needsVerifiedRepli) {
                setReplanMessage('Aucun itinéraire de repli vérifié ; cette suggestion n’a pas modifié le tracé.');
                return;
              }
              void handleSelectVariant('safer_sheltered');
            }
            try {
              await fetch('/api/cortex/proposals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ proposalId: proposal.id, decision: 'applied' }),
              });
            } catch {
              /* offline silencieux */
            }
          }}
          onIgnore={async (proposal) => {
            try {
              await fetch('/api/cortex/proposals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ proposalId: proposal.id, decision: 'ignored' }),
              });
            } catch {
              /* offline silencieux */
            }
          }}
        />
      )}

      {/* Ligne 2 : 3 variantes en grille 3 colonnes égales ultra-propres */}
      {brain.variants.length > 1 && (
        <div
          role="group"
          aria-label="Variantes comparables"
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.min(3, brain.variants.length)}, minmax(0, 1fr))`,
            gap: 6,
          }}
        >
          {brain.variants.map((v) => {
            const active = selectedRole === v.role;
            return (
              <button
                key={v.role}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectVariant(v.role)}
                style={{
                  border: active ? '1.5px solid #17402C' : '1px solid rgba(23, 64, 44, 0.1)',
                  borderRadius: 14,
                  padding: '9px 8px',
                  background: active ? '#17402C' : 'rgba(23, 64, 44, 0.035)',
                  color: active ? '#ffffff' : '#172920',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 3,
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all 160ms ease',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 11,
                    fontWeight: 700,
                    opacity: active ? 0.95 : 0.78,
                  }}
                >
                  {active ? <Check size={11} aria-hidden="true" /> : <Sparkles size={11} aria-hidden="true" />}
                  {shortVariantLabel(v.role, v.label)}
                </span>
                <strong
                  style={{
                    fontSize: 13,
                    fontVariantNumeric: 'tabular-nums',
                    lineHeight: 1.15,
                  }}
                >
                  {Math.round(v.totalKm)} km
                </strong>
                <span
                  style={{
                    fontSize: 10.5,
                    opacity: active ? 0.82 : 0.65,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {Math.round(v.estimatedBudgetEur)} €
                </span>
              </button>
            );
          })}
        </div>
      )}

      {feedbackSaved && (
        <p style={{ fontSize: 11.5, color: 'var(--cp6-brand)', margin: 0 }}>
          Préférence enregistrée pour tes prochains voyages.
        </p>
      )}

      {/* Ligne 3 : Barre Copilot Replan en 1 phrase */}
      {onPlanChange && (
        <form onSubmit={handleCopilotReplan} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            type="text"
            className="cp6-inline-input"
            value={replanInput}
            onChange={(e) => setReplanInput(e.target.value)}
            placeholder="Adapter en 1 phrase (ex. J3 plus cool)…"
            aria-label="Ajuster l’itinéraire avec le copilote"
          />
          <button
            type="submit"
            className="cp6-btn-primary"
            disabled={replanBusy || !replanInput.trim()}
            style={{ minHeight: 36, width: 38, padding: 0, borderRadius: 12, flexShrink: 0 }}
            aria-label="Appliquer l’ajustement copilote"
          >
            <Send size={13} aria-hidden="true" />
          </button>
        </form>
      )}

      {replanMessage && (
        <p style={{ fontSize: 12, color: 'var(--cp6-brand)', margin: 0, display: 'flex', alignItems: 'center', gap: 5 }}>
          <Sparkles size={11} aria-hidden="true" /> {replanMessage}
        </p>
      )}

      {/* Pépites & pièges éventuels */}
      {briefing.curatedGems && briefing.curatedGems.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {briefing.curatedGems.slice(0, 3).map((g, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#172920' }}>
              <Compass size={12} color="#226148" aria-hidden="true" />
              <span>
                <strong>J{g.day} · {g.name}</strong> — {g.why}
              </span>
            </div>
          ))}
        </div>
      )}

      {briefing.localTraps && briefing.localTraps.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {briefing.localTraps.slice(0, 2).map((t, i) => (
            <div key={i} style={{ fontSize: 12, color: 'var(--cp6-warn)' }}>
              • {t}
            </div>
          ))}
        </div>
      )}

      {/* Accordéon sobre Plans B terrain */}
      {brain.dayStates.length > 0 && (
        <div style={{ borderTop: '1px solid rgba(23, 64, 44, 0.07)', paddingTop: 8 }}>
          <button
            type="button"
            onClick={() => setShowPlansB((prev) => !prev)}
            aria-expanded={showPlansB}
            style={{
              width: '100%',
              border: 0,
              background: 'transparent',
              padding: '2px 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
              fontWeight: 700,
              color: '#17402C',
              cursor: 'pointer',
            }}
          >
            <span>Plans B terrain ({brain.dayStates.length} j)</span>
            <span style={{ fontSize: 11, fontWeight: 600, opacity: 0.65 }}>
              {showPlansB ? 'Masquer' : 'Voir'}
            </span>
          </button>
          {showPlansB && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 8 }}>
              {brain.dayStates.map((d) => (
                <div
                  key={d.dayIndex}
                  style={{
                    fontSize: 11.5,
                    color: '#394D43',
                    padding: '6px 8px',
                    borderRadius: 10,
                    background: 'rgba(23, 64, 44, 0.04)',
                  }}
                >
                  <strong>J{d.dayIndex}</strong> · Aucun itinéraire de repli vérifié
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
