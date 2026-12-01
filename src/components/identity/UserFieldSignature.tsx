'use client';

/**
 * USER FIELD SIGNATURE — affichage réutilisable de l'empreinte (ADR-010, Lot C.4)
 * ===============================================================================
 * Rendu = sceau + texte descriptif. À poser UNIQUEMENT là où une identité a du
 * sens (en-tête /compte, auteur de lignée dans KitSheet, feed, fiche membre) —
 * JAMAIS dans une liste triée, JAMAIS à côté d'un chiffre comparatif.
 *
 * Respecte le consentement via /api/identity/signature : si non autorisé ou
 * sous le plancher → rien d'embarrassant (label neutre), aucune coordonnée.
 */

import React, { useEffect, useState } from 'react';
import FieldSeal from './FieldSeal';
import { Spinner } from '@/components/ui';
import type { FieldSignatureRow } from '@/features/identity/fieldSignature';

interface UserFieldSignatureProps {
  userId: string;
  /** taille de l'avatar */
  sealSize?: number;
  ariaLabel?: string;
}

type State =
  | { kind: 'loading' }
  | { kind: 'empty'; label: string }
  | { kind: 'ok'; sig: FieldSignatureRow; text: string };

const SIGNATURE_TTL_MS = 60_000;
const signatureCache = new Map<string, { state: State; at: number }>();
const signatureInFlight = new Map<string, Promise<State>>();

export function fetchIdentitySignatureDeduped(userId: string): Promise<State> {
  const cached = signatureCache.get(userId);
  if (cached && Date.now() - cached.at < SIGNATURE_TTL_MS) {
    return Promise.resolve(cached.state);
  }
  const existing = signatureInFlight.get(userId);
  if (existing) return existing;
  const req = fetch(`/api/identity/signature?userId=${encodeURIComponent(userId)}`)
    .then((res) => res.json())
    .then((data): State => {
      if (data?.signature) {
        return { kind: 'ok', sig: data.signature, text: data.text ?? '' };
      }
      return { kind: 'empty', label: data?.label ?? 'pas encore d’empreinte' };
    })
    .catch((): State => ({ kind: 'empty', label: 'pas encore d’empreinte' }))
    .then((nextState) => {
      signatureCache.set(userId, { state: nextState, at: Date.now() });
      return nextState;
    })
    .finally(() => {
      signatureInFlight.delete(userId);
    });
  signatureInFlight.set(userId, req);
  return req;
}

export default function UserFieldSignature({ userId, sealSize = 40, ariaLabel }: UserFieldSignatureProps) {
  const [state, setState] = useState<State>(() => signatureCache.get(userId)?.state ?? { kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    void fetchIdentitySignatureDeduped(userId).then((nextState) => {
      if (!cancelled) setState(nextState);
    });
    return () => { cancelled = true; };
  }, [userId]);

  if (state.kind === 'loading') {
    return (
      <span className="inline-flex items-center gap-[var(--space-2)] text-[color:var(--lkv-text-muted)]" role="status">
        <Spinner size="sm" label="" />
        <span className="text-[length:var(--lkv-text-caption)]" aria-live="polite">…</span>
      </span>
    );
  }

  if (state.kind === 'empty') {
    return (
      <span className="inline-flex items-center gap-[var(--space-2)] text-[color:var(--lkv-text-muted)]">
        <FieldSeal userId={userId} size={Math.min(sealSize, 32)} />
        <span className="text-[length:var(--lkv-text-caption)] italic">{state.label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-[var(--space-2)]">
      <FieldSeal userId={userId} signature={state.sig} size={sealSize} ariaLabel={ariaLabel} />
      <span className="text-[length:var(--lkv-text-body-sm)] text-[color:var(--lkv-forest-600-ink)]">{state.text}</span>
    </span>
  );
}