/** Primitives locales du domaine journal/atlas (manques DS signalés : ListCard à vignette, Barres, Anneau de progression, Pastille de verre). */
import type { ReactNode } from 'react';
import { useDemo } from '../../core/store';
import { Icon } from '../../ds/Icon';
import { Thumb } from '../../ds/Thumb';
import type { ThumbKind } from './data';
import './journal.css';

/** Source de carte : même règle que l'Explorer (repli local si tuiles en échec ou hors ligne sans zone). */
export function useMapSrc(): 'online' | 'fallback' {
  const net = useDemo((s) => s.env.net), tiles = useDemo((s) => s.env.tiles), zone = useDemo((s) => s.downloads.vanoise?.state === 'installed');
  return tiles === 'failed' || (net === 'offline' && !zone) ? 'fallback' : 'online';
}

export function Pill({ icon, children, onClick, pressed, label, testId, dir }: { icon?: string; children?: ReactNode; onClick?: () => void; pressed?: boolean; label?: string; testId?: string; dir?: 'down' }) {
  return (
    <button type="button" className="jr-pill" onClick={onClick} aria-pressed={pressed} aria-label={label} data-testid={testId}>
      {icon ? <Icon name={icon} size={16} stroke={1.6} /> : null}{children ? <span>{children}</span> : null}{dir ? <Icon name="chevron-down" size={14} stroke={1.6} /> : null}
    </button>
  );
}

/** Ligne de formulaire en verre : icône · étiquette + valeur · chevron (planches 13.2 / 33.4). */
export function FormRow({ icon, label, value, onClick, testId, trailing }: { icon: string; label: string; value: ReactNode; onClick?: () => void; testId?: string; trailing?: ReactNode }) {
  const inner = (
    <>
      <Icon name={icon} size={20} stroke={1.5} className="jr-fr-ic" />
      <span className="jr-fr-main"><span className="jr-fr-l">{label}</span><span className="jr-fr-v">{value}</span></span>
      {trailing ?? (onClick ? <Icon name="chevron-right" size={18} className="l-row-chev" /> : null)}
    </>
  );
  return onClick ? <button type="button" className="jr-formrow" onClick={onClick} data-testid={testId}>{inner}</button> : <div className="jr-formrow" data-testid={testId}>{inner}</div>;
}

/** Anneau de progression : coche (confirmée) ou arc partiel (en attente) ; jamais la couleur seule (libellé accessible). */
export function Ring({ done, label }: { done: boolean; label: string }) {
  return (
    <span className="jr-ring" role="img" aria-label={label} data-done={done}>
      {done ? <Icon name="circle-check" size={26} stroke={1.5} /> : <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden><circle cx="13" cy="13" r="10.5" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="2" /><path d="M13 2.5a10.5 10.5 0 0 1 10.5 10.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>}
    </span>
  );
}

export function SpeciesThumb({ seed, kind, size = 52 }: { seed: string; kind: ThumbKind; size?: number }) {
  return <Thumb seed={seed} kind={kind} w={size} h={size} radius={12} />;
}

/** Barres hebdomadaires (manque DS « BarChart »). */
export function Bars({ values, labels, unit, label }: { values: number[]; labels: string[]; unit: string; label: string }) {
  const max = Math.max(...values, 1), top = Math.ceil(max / 15) * 15;
  return (
    <figure className="jr-bars" aria-label={label} style={{ margin: 0 }}>
      <div className="jr-bars-grid">
        {[1, 0.75, 0.5, 0.25, 0].map((f) => <div key={f} className="jr-bars-line"><span>{Math.round(top * f)} {unit}</span></div>)}
        <div className="jr-bars-cols">{values.map((v, i) => <div key={i} className="jr-bar-col"><i style={{ height: `${(v / top) * 100}%` }} title={`${labels[i]} : ${v} ${unit}`} /></div>)}</div>
      </div>
      <div className="jr-bars-x">{labels.map((l) => <span key={l}>{l}</span>)}</div>
      <table className="sr-only"><caption>{label}</caption><tbody>{values.map((v, i) => <tr key={i}><th>{labels[i]}</th><td>{v} {unit}</td></tr>)}</tbody></table>
    </figure>
  );
}


/** Hauteur du clavier simulé : le contenu défilant garde le bouton principal atteignable. */
export const useKbPad = (): React.CSSProperties | undefined => { const kb = useDemo((s) => s.env.keyboard); return kb ? { paddingBottom: kb + 24 } : undefined; };
