'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Compass,
  Moon,
  ShieldAlert,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { CompasV6Plan } from '@/features/compas/v6/types';
import { setSharedActiveTripId } from '@/features/compas/v6/engine/activeTripSync';
import { reconcilePlanDestination } from '@/features/compas/v6/engine/realStagesFallback';
import {
  applyBudgetMitigation,
  computePointOfNoReturn,
  evaluateLiveBudgetConsequences,
  generateEveningBriefing,
  type EveningBriefingResult,
} from '@/features/compas/v6/brain/fieldBriefingEngine';

const OFFLINE_CACHE_KEY = 'lkdv.compas.v6.offline_plan';

type FieldTab = 'terrain' | 'budget' | 'soir';

function readCachedPlan(expectedTripId?: string | null): CompasV6Plan | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CompasV6Plan;
    if (parsed && Array.isArray(parsed.days)) {
      if (expectedTripId && parsed.tripId && parsed.tripId !== expectedTripId) {
        return null;
      }
      return reconcilePlanDestination(parsed);
    }
  } catch {
    /* ignore */
  }
  return null;
}

export interface CompasFieldCockpitCardProps {
  tripId?: string | null;
  currentDay: number;
  currentHour?: number;
  spentFromHubEur?: number;
}

/**
 * Cockpit Temps Réel Compas × Hub (100 % Mode Clair Apple Liquid Glass, offline-first) :
 * - Point de non-retour & intervalle conforme [P10–P90] + Plan B 1 tap
 * - Suivi budget live avec alertes de conséquences sur la suite du voyage + bascules éco 1 tap
 * - Briefing du soir (RPE / météo demain) replanifiant le lendemain hors-ligne
 */
export function CompasFieldCockpitCard({
  tripId = null,
  currentDay,
  currentHour = 11,
  spentFromHubEur = 0,
}: CompasFieldCockpitCardProps) {
  const [plan, setPlan] = useState<CompasV6Plan | null>(() => readCachedPlan(tripId));
  const [tab, setTab] = useState<FieldTab>('terrain');
  const [extraSpentEur, setExtraSpentEur] = useState<number>(0);
  const [quickSpendInput, setQuickSpendInput] = useState<string>('');
  const [rpe, setRpe] = useState<number>(5);
  const [tomorrowStorm, setTomorrowStorm] = useState<boolean>(false);
  const [painReported, setPainReported] = useState<boolean>(false);
  const [briefing, setBriefing] = useState<EveningBriefingResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!tripId) return;
    setSharedActiveTripId(tripId);
    setPlan((prev) => (prev && prev.tripId && prev.tripId !== tripId ? null : prev));
    let active = true;
    void fetch(`/api/compas/plan?tripId=${encodeURIComponent(tripId)}&optional=1`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { plan?: CompasV6Plan | null } | null) => {
        if (!active) return;
        if (!json?.plan) {
          setPlan((prev) => (prev && prev.tripId !== tripId ? null : prev));
          return;
        }
        const reconciled = reconcilePlanDestination(json.plan);
        setPlan(reconciled);
        try {
          window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(reconciled));
        } catch {
          /* ignore */
        }
      })
      .catch(() => {
        /* offline fallback already loaded */
      });
    return () => {
      active = false;
    };
  }, [tripId]);

  const persistUpdatedPlan = (next: CompasV6Plan, msg: string) => {
    setPlan(next);
    setToast(msg);
    try {
      window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    if (next.tripId && typeof navigator !== 'undefined' && navigator.onLine !== false) {
      void fetch('/api/compas/plan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripId: next.tripId, plan: next }),
      }).catch(() => {});
    }
  };

  const dayState = useMemo(() => {
    if (!plan?.brain?.dayStates?.length) return null;
    return (
      plan.brain.dayStates.find((s) => s.dayIndex === currentDay) ??
      plan.brain.dayStates[0] ??
      null
    );
  }, [plan, currentDay]);

  const pnr = useMemo(
    () =>
      computePointOfNoReturn({
        dayState,
        currentTimeMin: Math.max(360, Math.min(22 * 60, Math.round(currentHour * 60))),
      }),
    [dayState, currentHour]
  );

  const totalSpentEur = Math.max(0, Math.round(spentFromHubEur + extraSpentEur));

  const budgetConsequences = useMemo(() => {
    if (!plan) return null;
    return evaluateLiveBudgetConsequences({
      plan,
      spentEur: totalSpentEur,
      currentDay,
    });
  }, [plan, totalSpentEur, currentDay]);

  if (!plan) return null;

  return (
    <section
      aria-label="Cockpit terrain temps réel Compas"
      className="pb-24"
      style={{
        marginTop: 12,
        padding: '14px 15px',
        paddingBottom: 'calc(max(24px, var(--bottom-nav-height, 68px)) + 24px)',
        borderRadius: 22,
        background: 'rgba(255, 255, 255, 0.84)',
        backdropFilter: 'blur(22px) saturate(165%)',
        WebkitBackdropFilter: 'blur(22px) saturate(165%)',
        border: '1px solid rgba(23, 64, 44, 0.12)',
        boxShadow: '0 10px 28px rgba(23, 64, 44, 0.08)',
        color: '#172B24',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 9999,
              background: 'rgba(23, 64, 44, 0.1)',
              color: '#17402C',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Compass size={15} aria-hidden="true" />
          </span>
          <div style={{ minWidth: 0 }}>
            <strong style={{ fontSize: 13.5, color: '#17402C', display: 'block' }}>
              Cockpit terrain · {plan.title}
            </strong>
            <span style={{ fontSize: 11, color: '#56665D' }}>
              J{currentDay}/{plan.durationDays} · Offline prêt
            </span>
          </div>
        </div>
        <Link
          href="/explorer?compas=1"
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: '#17402C',
            background: 'rgba(23, 64, 44, 0.08)',
            padding: '5px 10px',
            borderRadius: 9999,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          Ouvrir Compas ↗
        </Link>
      </div>

      {/* Sous-volets compacts */}
      <div
        role="tablist"
        aria-label="Modes cockpit terrain Compas"
        style={{
          display: 'inline-flex',
          padding: 3,
          borderRadius: 9999,
          background: 'rgba(23, 64, 44, 0.07)',
          gap: 3,
          alignSelf: 'flex-start',
        }}
      >
        {(
          [
            { id: 'terrain', label: 'Point non-retour', icon: <Clock size={12} /> },
            { id: 'budget', label: 'Budget live', icon: <Wallet size={12} /> },
            { id: 'soir', label: 'Briefing soir', icon: <Moon size={12} /> },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              style={{
                border: 0,
                borderRadius: 9999,
                padding: '5px 10px',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: active ? '#17402C' : 'transparent',
                color: active ? '#ffffff' : '#394D43',
              }}
            >
              {item.icon}
              {item.label}
            </button>
          );
        })}
      </div>

      {toast && (
        <div
          role="status"
          style={{
            padding: '7px 10px',
            borderRadius: 12,
            background: 'rgba(34, 97, 72, 0.1)',
            color: '#17402C',
            fontSize: 11.5,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <CheckCircle2 size={13} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* Onglet 1 : Point de non-retour & Intervalle Conforme [P10–P90] */}
      {tab === 'terrain' && pnr && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
            <div style={{ padding: '8px 10px', borderRadius: 14, background: 'rgba(23, 64, 44, 0.05)' }}>
              <span style={{ fontSize: 10, color: '#56665D', display: 'block' }}>Non-retour</span>
              <strong style={{ fontSize: 14, color: pnr.status === 'turnaround_now' ? '#B94C20' : '#17402C' }}>
                {pnr.turnaroundLabel}
              </strong>
            </div>
            <div style={{ padding: '8px 10px', borderRadius: 14, background: 'rgba(23, 64, 44, 0.05)' }}>
              <span style={{ fontSize: 10, color: '#56665D', display: 'block' }}>ETA P10–P90</span>
              <strong style={{ fontSize: 12.5, color: '#17402C' }}>
                {pnr.etaP10Label}–{pnr.etaP90Label}
              </strong>
            </div>
            <div style={{ padding: '8px 10px', borderRadius: 14, background: 'rgba(23, 64, 44, 0.05)' }}>
              <span style={{ fontSize: 10, color: '#56665D', display: 'block' }}>Coucher</span>
              <strong style={{ fontSize: 14, color: '#17402C' }}>{pnr.sunsetLabel}</strong>
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.4, color: '#394D43' }}>{pnr.advisory}</p>
          <button
            type="button"
            onClick={() => {
              const res = generateEveningBriefing({
                plan,
                currentDay: Math.max(0, currentDay - 1),
                observedRpe: 9,
                painReported: true,
              });
              persistUpdatedPlan(res.updatedPlan, `Plan B activé hors-ligne : ${pnr.planBLabel}`);
            }}
            style={{
              alignSelf: 'flex-start',
              border: 0,
              borderRadius: 9999,
              padding: '7px 12px',
              background: pnr.status === 'turnaround_now' ? '#B94C20' : 'rgba(23, 64, 44, 0.1)',
              color: pnr.status === 'turnaround_now' ? '#ffffff' : '#17402C',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <ShieldAlert size={13} aria-hidden="true" />
            Activer Plan B · {pnr.planBLabel}
          </button>
        </div>
      )}

      {/* Onglet 2 : Suivi Budget Live & Conséquences sur la suite du voyage */}
      {tab === 'budget' && budgetConsequences && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div>
              <strong style={{ fontSize: 17, color: budgetConsequences.severity === 'overrun' ? '#B94C20' : '#17402C' }}>
                {budgetConsequences.spentEur} € / {budgetConsequences.targetEur} €
              </strong>
              <span style={{ fontSize: 11, color: '#56665D', display: 'block' }}>
                Projection fin de séjour : {budgetConsequences.projectedEndEur} € (~{budgetConsequences.remainingDailyAllowanceEur} €/j restant)
              </span>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <input
                type="number"
                min={1}
                placeholder="+ €"
                aria-label="Ajouter une dépense terrain en euros"
                value={quickSpendInput}
                onChange={(e) => setQuickSpendInput(e.target.value)}
                style={{
                  width: 64,
                  height: 30,
                  borderRadius: 10,
                  border: '1px solid rgba(23, 64, 44, 0.18)',
                  padding: '0 8px',
                  fontSize: 12,
                  background: '#ffffff',
                  color: '#172B24',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  const n = Number(quickSpendInput);
                  if (Number.isFinite(n) && n > 0) {
                    setExtraSpentEur((prev) => prev + Math.round(n));
                    setQuickSpendInput('');
                  }
                }}
                style={{
                  border: 0,
                  borderRadius: 10,
                  padding: '0 10px',
                  height: 30,
                  background: '#17402C',
                  color: '#ffffff',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                +
              </button>
            </div>
          </div>

          <div
            style={{
              padding: '8px 10px',
              borderRadius: 12,
              background:
                budgetConsequences.severity === 'overrun'
                  ? 'rgba(185, 76, 32, 0.1)'
                  : 'rgba(23, 64, 44, 0.05)',
              color: budgetConsequences.severity === 'overrun' ? '#8C3514' : '#394D43',
              fontSize: 11.5,
              lineHeight: 1.4,
              display: 'flex',
              gap: 6,
            }}
          >
            {budgetConsequences.severity === 'overrun' && (
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
            )}
            <span>{budgetConsequences.consequenceText}</span>
          </div>

          {budgetConsequences.mitigationActions.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {budgetConsequences.mitigationActions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => {
                    const updated = applyBudgetMitigation(plan, act);
                    persistUpdatedPlan(updated, `Plan ajusté : ${act.label}`);
                  }}
                  style={{
                    border: '1px solid rgba(23, 64, 44, 0.18)',
                    borderRadius: 9999,
                    padding: '5px 10px',
                    background: 'rgba(255, 255, 255, 0.9)',
                    color: '#17402C',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ↪ {act.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Onglet 3 : Briefing du Soir (Replanification offline de demain) */}
      {tab === 'soir' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#172B24', display: 'flex', justifyContent: 'space-between' }}>
            <span>Fatigue ressentie aujourd’hui (RPE)</span>
            <strong style={{ color: '#17402C' }}>{rpe} / 10</strong>
          </label>
          <input
            type="range"
            min={1}
            max={10}
            value={rpe}
            onChange={(e) => setRpe(Number(e.target.value))}
            aria-label="Fatigue ressentie RPE"
            style={{ accentColor: '#17402C' }}
          />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, cursor: 'pointer' }}>
              <input type="checkbox" checked={tomorrowStorm} onChange={(e) => setTomorrowStorm(e.target.checked)} />
              Orage / vent annoncé demain
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, cursor: 'pointer' }}>
              <input type="checkbox" checked={painReported} onChange={(e) => setPainReported(e.target.checked)} />
              Douleur / alerte physique
            </label>
          </div>
          <button
            type="button"
            onClick={() => {
              const res = generateEveningBriefing({
                plan,
                currentDay,
                observedRpe: rpe,
                painReported,
                tomorrowStorm,
              });
              setBriefing(res);
              if (res.adapted) {
                persistUpdatedPlan(res.updatedPlan, res.headline);
              }
            }}
            style={{
              alignSelf: 'flex-start',
              border: 0,
              borderRadius: 9999,
              padding: '7px 13px',
              background: '#17402C',
              color: '#ffffff',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Sparkles size={13} aria-hidden="true" />
            Recalculer demain (hors-ligne)
          </button>
          {briefing && (
            <div
              style={{
                padding: '8px 10px',
                borderRadius: 12,
                background: 'rgba(23, 64, 44, 0.06)',
                fontSize: 11.5,
                lineHeight: 1.4,
              }}
            >
              <strong style={{ display: 'block', color: '#17402C' }}>{briefing.headline}</strong>
              <span>{briefing.details}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
