'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ShieldAlert, Sparkles, X } from 'lucide-react';
import type { ProactiveProposal } from './proposalEngine';

function toastMessageForProposal(proposal: ProactiveProposal): string {
  const patch = proposal.actionPatch ?? {};
  if (patch.routeRole === 'sheltered') return 'Variante abritée activée · Cortex mémorise ta préférence';
  if (typeof patch.departHour === 'number') return `Départ ajusté à ${patch.departHour}h00 · Cortex mémorise ta préférence`;
  if (patch.iataBlockedItems || patch.addWaterResupplyStop) return 'Rappel sécurité enregistré · prêt pour le départ';
  return 'Proposition appliquée · Cortex mémorise ta préférence';
}

export interface CortexProposalPillProps {
  proposals: readonly ProactiveProposal[];
  onApply: (proposal: ProactiveProposal) => void | Promise<void>;
  onIgnore?: (proposal: ProactiveProposal) => void | Promise<void>;
  className?: string;
}

/**
 * Pilule Liquid Glass sobre de proposition proactive 1-Tap (`LKDV Cortex`).
 * Respecte strictement la Bible Design LKDV : 100 % mode clair vert forêt (`#172B24`, `#17402C`, `#226148`),
 * zéro noir pur, zéro popup bloquante, confirmation explicite en 1 geste.
 */
export function CortexProposalPill({
  proposals,
  onApply,
  onIgnore,
  className = '',
}: CortexProposalPillProps) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [appliedToast, setAppliedToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const visible = proposals.filter(
    (p) => p.status === 'pending' && !dismissedIds.includes(p.id)
  );
  const current = visible[0];
  if (!current && !appliedToast) return null;

  if (!current && appliedToast) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex items-center gap-2 rounded-2xl border border-[#226148]/25 bg-[#F3F8F5]/90 px-3.5 py-2 text-[12px] font-medium text-[#17402C] backdrop-blur-md ${className}`}
      >
        <Check className="h-3.5 w-3.5 shrink-0 text-[#226148]" />
        <span>{appliedToast}</span>
      </div>
    );
  }

  if (!current) return null;

  const isSafety = current.priority === 'safety';

  async function handleAction(decision: 'applied' | 'ignored') {
    if (!current || busyId) return;
    setBusyId(current.id);
    try {
      if (decision === 'applied') {
        await onApply(current);
        setAppliedToast(toastMessageForProposal(current));
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setAppliedToast(null), 2600);
      } else if (onIgnore) {
        await onIgnore(current);
      }
      setDismissedIds((prev) => [...prev, current.id]);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border px-3.5 py-2.5 backdrop-blur-md transition-all ${
        isSafety
          ? 'border-[#B45309]/30 bg-[#FEF7EC]/85 text-[#172B24]'
          : 'border-[#226148]/20 bg-[#F3F8F5]/85 text-[#172B24]'
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
              isSafety
                ? 'bg-[#B45309]/15 text-[#92400E]'
                : 'bg-[#226148]/12 text-[#17402C]'
            }`}
          >
            {isSafety ? <ShieldAlert className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold leading-snug text-[#172B24]">
              {current.headline}
            </p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-[#172B24]/75">
              {current.impactSummary}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            disabled={busyId === current.id}
            onClick={() => void handleAction('applied')}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#226148] px-3 py-1.5 text-[12px] font-semibold text-[#FBFAF6] shadow-sm transition hover:bg-[#17402C] disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Appliquer</span>
          </button>
          <button
            type="button"
            disabled={busyId === current.id}
            aria-label="Ignorer la proposition"
            onClick={() => void handleAction('ignored')}
            className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[#17402C]/15 bg-[#FBFAF6]/80 text-[#17402C] transition hover:bg-[#E7F1EC] disabled:opacity-50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
