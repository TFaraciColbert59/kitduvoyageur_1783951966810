'use client';

import { useState } from 'react';
import { Check, CloudOff, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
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
 * - Sauvegarde 1-clic du Pack Terrain Offline dans IndexedDB
 * - Aperçu des Plans B géolocalisés par journée
 */
export function CompasBrainPanel({ plan, onPlanChange }: CompasBrainPanelProps) {
  const brain = plan.brain;
  const [selectedRole, setSelectedRole] = useState<RouteVariantRole>(
    brain?.variants[0]?.role ?? 'recommended'
  );
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [showPlansB, setShowPlansB] = useState(false);

  if (!brain) return null;

  const passedCount = brain.invariants.filter((c) => c.passed).length;
  const totalInvariants = brain.invariants.length;

  async function handleSelectVariant(role: RouteVariantRole) {
    if (!brain) return;
    setSelectedRole(role);
    const chosen = brain.variants.find((v) => v.role === role);
    const baseline = brain.variants[0];
    const rejected = brain.variants.find((v) => v.role !== role);
    if (!chosen) return;

    // Applique immédiatement la variante choisie sur le plan actif (km, D+, budget)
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
      escapeAnchors: brain.dayStates.map((d) => d.planB.bailoutCoord),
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

  return (
    <section className="cp6-card" aria-label="Analyse Compas Brain">
      <div className="cp6-card-head">
        <span className="cp6-chip" data-tone={brain.abstained ? 'warn' : brain.invariantsAllPassed ? 'good' : 'neutral'}>
          {brain.abstained ? (
            <ShieldAlert size={12} aria-hidden="true" />
          ) : (
            <ShieldCheck size={12} aria-hidden="true" />
          )}
          {brain.abstained
            ? 'Abstention sécurité'
            : brain.invariantsAllPassed
              ? `Certifié ${passedCount}/${totalInvariants}`
              : `Contrôles ${passedCount}/${totalInvariants}`}
        </span>
        <button
          type="button"
          className="cp6-deduced-chip"
          onClick={handleSaveOfflinePack}
          aria-label="Enregistrer le pack terrain hors-ligne"
        >
          <CloudOff size={12} aria-hidden="true" />
          <span>{offlineSaved ? 'Pack hors-ligne prêt' : 'Pack hors-ligne'}</span>
        </button>
      </div>

      {brain.abstentionReason && (
        <p className="cp6-note" role="alert">
          {brain.abstentionReason}
        </p>
      )}

      {brain.variants.length > 1 && (
        <div className="cp6-deduced-grid" role="group" aria-label="Variantes comparables">
          {brain.variants.map((v) => {
            const active = selectedRole === v.role;
            return (
              <button
                key={v.role}
                type="button"
                className="cp6-deduced-chip"
                aria-pressed={active}
                onClick={() => handleSelectVariant(v.role)}
              >
                <span className="cp6-deduced-chip-k">
                  {active ? <Check size={11} aria-hidden="true" /> : <Sparkles size={11} aria-hidden="true" />}{' '}
                  {v.label}
                </span>
                <strong>
                  {v.totalKm} km · D+{v.totalDplusM} m · {v.estimatedBudgetEur} €
                </strong>
              </button>
            );
          })}
        </div>
      )}

      {feedbackSaved && (
        <p className="cp6-note">
          Préférence enregistrée pour calibrer tes prochains itinéraires.
        </p>
      )}

      {brain.dayStates.length > 0 && (
        <div>
          <button
            type="button"
            className="cp6-deduced-chip"
            onClick={() => setShowPlansB((prev) => !prev)}
            aria-expanded={showPlansB}
          >
            <span>
              {showPlansB ? 'Masquer les Plans B' : `Plans B terrain (${brain.dayStates.length} j)`}
            </span>
          </button>
          {showPlansB && (
            <div className="cp6-highlight-pills">
              {brain.dayStates.map((d) => (
                <span key={d.dayIndex} className="cp6-chip" data-tone={d.planB.source === 'verified_anchor' ? 'good' : 'warn'}>
                  J{d.dayIndex} : {d.planB.label} ({d.planB.distanceKm} km · ~{d.planB.durationMin} min)
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
