/**
 * Badge, EvidenceBadge, DemoBadge.
 * EvidenceBadge est OBLIGATOIRE sur toute info terrain : il distingue confirmé / observé / recommandé / non confirmé / inconnu / interdit,
 * avec icône + libellé (jamais la couleur seule) et, si fourni, la date ou la source.
 */
import { Icon, type IconName } from './Icon';
import type { ReactNode } from 'react';

export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';
export function Badge({ tone = 'neutral', icon, children }: { tone?: Tone; icon?: IconName; children: ReactNode }) {
  return <span className="l-badge" data-tone={tone}>{icon ? <Icon name={icon} size={13} /> : null}{children}</span>;
}

export type Evidence = 'confirmed' | 'observed' | 'recommended' | 'unconfirmed' | 'unknown' | 'blocked';
export const EVIDENCE: Record<Evidence, { labelFr: string; icon: IconName; color: string; helpFr: string }> = {
  confirmed: { labelFr: 'Confirmé', icon: 'circle-check', color: 'var(--color-evidence-confirmed)', helpFr: 'Source identifiée et datée.' },
  observed: { labelFr: 'Observé', icon: 'eye', color: 'var(--color-evidence-observed)', helpFr: 'Signalé par un membre ou un capteur : ponctuel, peut avoir changé.' },
  recommended: { labelFr: 'Suggestion', icon: 'sparkles', color: 'var(--color-evidence-recommended)', helpFr: 'Proposition de LKDV, pas un fait.' },
  unconfirmed: { labelFr: 'À confirmer', icon: 'circle-help', color: 'var(--color-evidence-unconfirmed)', helpFr: 'Information ancienne ou incomplète.' },
  unknown: { labelFr: 'Inconnu', icon: 'circle-help', color: 'var(--color-evidence-unknown)', helpFr: 'Aucune donnée : ne pas en déduire que c’est praticable.' },
  blocked: { labelFr: 'Fermé', icon: 'octagon-x', color: 'var(--color-evidence-blocked)', helpFr: 'Fermeture ou interdiction confirmée.' },
};
export function EvidenceBadge({ kind, detail }: { kind: Evidence; detail?: string }) {
  const e = EVIDENCE[kind];
  return (
    <span className="l-evidence" data-kind={kind} style={{ color: e.color }} title={e.helpFr} data-testid={`evidence-${kind}`}>
      <Icon name={e.icon} size={13} />
      <span>{e.labelFr}{detail ? <span style={{ fontWeight: 500 }}> · {detail}</span> : null}</span>
    </span>
  );
}
export function DemoBadge({ children = 'Démo' }: { children?: ReactNode }) {
  return <span className="l-demo-badge" title="Données de démonstration, non vérifiées">{children}</span>;
}
