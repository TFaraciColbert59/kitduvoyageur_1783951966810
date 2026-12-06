/** Primitives locales du domaine clubs (manques DS : panneau de champ à icône, radio en verre, état simulé chargement/erreur, statistiques). */
import type { ReactNode } from 'react';
import { Icon } from '../../ds/Icon';
import { Skeleton, ErrorState } from '../../ds/States';
import { Banner } from '../../ds/Banner';
import { useDemo } from '../../core/store';
import { useClubs } from './data';
import './clubs.css';

/** Panneau de verre « icône + contenu » (planches 11.3 / 11.4). */
export function FieldPanel({ icon, label, children, hint }: { icon: string; label?: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="cl-panel">
      <span className="cl-panel-ic"><Icon name={icon} size={22} stroke={1.5} /></span>
      <div className="cl-panel-body">{label ? <div className="cl-panel-label">{label}</div> : null}{children}{hint ? <div className="t-cap c2 mt1">{hint}</div> : null}</div>
    </div>
  );
}

export function Radio({ checked, onChange, title, sub, name }: { checked: boolean; onChange: () => void; title: string; sub: string; name: string }) {
  return (
    <button type="button" role="radio" aria-checked={checked} className="cl-radio" data-on={checked} onClick={onChange} data-testid={`${name}-${title}`}>
      <span className="cl-radio-dot" aria-hidden>{checked ? <i /> : null}</span>
      <span style={{ minWidth: 0 }}><span className="cl-radio-t">{title}</span><span className="cl-radio-s">{sub}</span></span>
    </button>
  );
}

export function Stat({ icon, value, label }: { icon: string; value: string; label: string }) {
  return <div className="cl-stat"><Icon name={icon} size={22} stroke={1.5} /><div><div className="cl-stat-v">{value}</div><div className="cl-stat-l">{label}</div></div></div>;
}

export function Skel() {
  return <div className="stack gap3 mt3" aria-busy="true" role="status" aria-label="Chargement"><Skeleton h={150} r={22} /><Skeleton h={64} r={18} /><Skeleton h={64} r={18} /><Skeleton h={64} r={18} /></div>;
}

/** Garde commune : chargement / erreur simulés (récupérable) ; renvoie un nœud à afficher à la place du contenu, ou null. */
export function useSimGate(): ReactNode | null {
  const sim = useClubs((s) => s.sim);
  const net = useDemo((s) => s.env.net);
  if (sim === 'loading') return <Skel />;
  if (sim === 'error') return (
    <ErrorState title="Impossible de charger" testId="clubs-error"
      onRetry={() => { if (net === 'offline') { useDemo.getState().toast({ tone: 'warning', textFr: 'Toujours hors ligne : réessayez avec du réseau.' }); return; } useClubs.getState().set((d) => { d.sim = 'ready'; }); }}>
      {net === 'offline' ? 'Vous êtes hors ligne. Réessayez quand le réseau revient.' : 'Le chargement a échoué. Vos données locales sont conservées.'}
    </ErrorState>
  );
  return null;
}

export function OfflineNote({ what }: { what: string }) {
  const net = useDemo((s) => s.env.net), guest = useDemo((s) => s.env.session === 'guest');
  if (guest) return <Banner tone="info" title="Compte requis" testId="guest-banner">{what} nécessite un compte. Vous pouvez consulter sans vous connecter.</Banner>;
  if (net === 'offline') return <Banner tone="warning" title="Hors ligne" testId="offline-banner">{what} demande du réseau : l’action est refusée tant que la connexion est coupée.</Banner>;
  return null;
}
/** Action réseau interdite ? (hors ligne ou invité) — renvoie le message de refus. */
export function blockedReason(): string | null {
  const e = useDemo.getState().env;
  if (e.session === 'guest') return 'Connectez-vous pour effectuer cette action.';
  if (e.net === 'offline') return 'Hors ligne : action refusée, rien n’a été modifié.';
  return null;
}
export function refuse(msg: string) { useDemo.getState().toast({ tone: 'warning', textFr: msg }); }

import { Thumb } from '../../ds/Thumb';
export function CThumb({ seed, kind, src, w = 56, h = 56, label }: { seed: string; kind: 'mountain' | 'lake' | 'snow' | 'forest'; src?: string; w?: number | string; h?: number | string; label?: string }) {
  return <Thumb seed={seed} kind={kind} src={src} w={w} h={h} radius={12} label={label} />;
}
/** Sélecteur natif stylé (verre + chevron). */
export function Select({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { id: string; label: string }[]; label: string }) {
  return (
    <div className="cl-selwrap">
      <select className="cl-inner" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>{options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
      <Icon name="chevron-down" size={18} />
    </div>
  );
}
