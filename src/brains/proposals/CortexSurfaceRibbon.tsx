'use client';

import React from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { CortexProposalPill } from './CortexProposalPill';
import { useCortexSurface, type UseCortexSurfaceOptions } from './useCortexSurface';

export interface CortexSurfaceRibbonProps extends UseCortexSurfaceOptions {
  /** Affiche une capsule verte discrète même quand aucune action/alerte n'est requise. */
  showNominalBadge?: boolean;
  nominalLabel?: string;
  className?: string;
}

/**
 * Ruban Liquid Glass universel LKDV Cortex (100 % mode clair vert forêt, zéro noir pur).
 * Monte n'importe quelle escouade des 13 agents sur une surface UI avec :
 * - Bandeau Veto clair (sécurité / confidentialité EPZ / anti-triche)
 * - Pilule proactive 1-tap `CortexProposalPill`
 * - Badge nominal discret optionnel
 */
export function CortexSurfaceRibbon({
  showNominalBadge = false,
  nominalLabel = 'Cortex actif · vérifications OK',
  className = '',
  ...options
}: CortexSurfaceRibbonProps) {
  const {
    proposals,
    vetoes,
    abstainRecommended,
    activeAgentCount,
    applyProposal,
    ignoreProposal,
  } = useCortexSurface(options);

  const hasContent = proposals.length > 0 || vetoes.length > 0;
  if (!hasContent && !showNominalBadge) return null;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {vetoes.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#B45309]/30 bg-[#FEF7EC]/90 px-3.5 py-2.5 text-[#172B24] backdrop-blur-md"
        >
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#B45309]/15 text-[#92400E]">
            <ShieldAlert className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold leading-snug text-[#92400E]">
              {abstainRecommended ? 'Garde-fou Cortex activé' : 'Point de vigilance Cortex'}
            </p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-[#172B24]/80">
              {vetoes[0]?.reason}
            </p>
          </div>
        </div>
      )}

      {proposals.length > 0 && (
        <CortexProposalPill
          proposals={proposals}
          onApply={applyProposal}
          onIgnore={ignoreProposal}
        />
      )}

      {!hasContent && showNominalBadge && (
        <div
          role="status"
          className="inline-flex items-center gap-2 self-start rounded-full border border-[#226148]/20 bg-[#F3F8F5]/85 px-3 py-1.5 text-[11.5px] font-medium text-[#17402C] backdrop-blur-md"
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#226148]" />
          <span>
            {nominalLabel}
            {activeAgentCount > 0 ? ` · ${activeAgentCount} agents` : ''}
          </span>
        </div>
      )}
    </div>
  );
}
