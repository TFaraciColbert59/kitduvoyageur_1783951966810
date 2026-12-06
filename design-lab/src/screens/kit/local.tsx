/** Primitives locales du domaine kit (manque DS : jauge de poids, case à cocher en ligne, bandeau hors ligne/invité). */
import type { ReactNode } from 'react';
import { useDemo } from '../../core/store';
import { Banner } from '../../ds/Banner';
import { EvidenceBadge as DsEvidence, type Evidence } from '../../ds/Badge';
import { Icon } from '../../ds/Icon';
import { kg } from '../../core/format';
import { catIcon, type GearItem } from './kitData';

export function EnvBanners({ offlineText }: { offlineText?: string }) {
  const env = useDemo((s) => s.env);
  return (
    <>
      {env.net === 'offline' ? <div className="px4 mt2"><Banner tone="warning" title="Hors ligne" testId="kit-offline">{offlineText ?? 'L’inventaire est conservé sur l’appareil. Rien n’est perdu.'}</Banner></div> : null}
      {env.session === 'guest' ? <div className="px4 mt2"><Banner tone="info" title="Mode invité" testId="kit-guest">Votre matériel reste sur cet appareil. Connectez-vous pour le synchroniser entre appareils.</Banner></div> : null}
    </>
  );
}

/** Vignette d'objet : pictogramme de catégorie sur verre (pas de photo, pas de marque). */
export function GearGlyph({ item, size = 48 }: { item: Pick<GearItem, 'cat' | 'labelFr'>; size?: number }) {
  return <span aria-hidden style={{ width: size, height: size, borderRadius: 14, display: 'grid', placeItems: 'center', flex: 'none', background: 'var(--glass)', border: '1px solid rgba(255,255,255,0.25)' }}><Icon name={catIcon(item.cat)} size={Math.round(size * 0.46)} /></span>;
}

/** Case ronde cochable (planche : pastille verte cochée / cercle vide). Vrai <button role=checkbox>, cible 44 px. */
export function RoundCheck({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} style={{ width: 44, height: 44, display: 'grid', placeItems: 'center', background: 'none', border: 0, flex: 'none', color: 'inherit', cursor: 'pointer' }}>
      <span style={{ width: 24, height: 24, borderRadius: 12, display: 'grid', placeItems: 'center', border: checked ? '0' : '2px solid var(--ink-2)', background: checked ? 'var(--theme-forest-accent)' : 'transparent', color: 'var(--theme-forest-deep, #17402C)' }}>{checked ? <Icon name="check" size={15} stroke={3} /> : null}</span>
    </button>
  );
}

/** Jauge en arc (poids / objectif). Texte alternatif complet ; jamais la couleur seule (la valeur est écrite). */
export function WeightGauge({ valueG, targetG, label }: { valueG: number; targetG: number; label: string }) {
  const R = 74, C = Math.PI * R; const ratio = Math.min(1, valueG / Math.max(1, targetG)); const over = valueG > targetG;
  return (
    <div style={{ position: 'relative', width: 200, height: 118, flex: 'none' }} role="img" aria-label={label}>
      <svg width="200" height="118" viewBox="0 0 200 118" aria-hidden>
        <path d="M26 104 A74 74 0 0 1 174 104" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="14" strokeLinecap="round" />
        <path d="M26 104 A74 74 0 0 1 174 104" fill="none" stroke={over ? 'var(--color-warning, #E9B949)' : 'var(--theme-forest-accent)'} strokeWidth="14" strokeLinecap="round" strokeDasharray={`${C * ratio} ${C}`} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6 }}>
        <span className="t-title1" style={{ lineHeight: 1 }} data-testid="gauge-value">{kg(valueG)}</span>
        <span className="t-foot c2">/ {kg(targetG)}</span>
      </div>
    </div>
  );
}

export function Bar({ pct, tone = 'accent', label }: { pct: number; tone?: 'accent' | 'warn' | 'danger'; label: string }) {
  const color = tone === 'danger' ? 'var(--color-danger, #E58A7B)' : tone === 'warn' ? 'var(--color-warning, #E9B949)' : 'var(--theme-forest-accent)';
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} style={{ height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}><div style={{ width: `${Math.min(100, Math.max(0, pct))}%`, height: '100%', background: color, borderRadius: 4 }} /></div>;
}

export function Panel({ children, pad = 14, testId }: { children: ReactNode; pad?: number; testId?: string }) {
  return <div className="l-card" style={{ padding: pad }} data-testid={testId}>{children}</div>;
}

/** Manque/bug DS : EvidenceBadge impose une couleur sombre en style inline, illisible sur le verre vert. On force le texte clair localement. */
export function EvidenceBadge({ kind, detail }: { kind: Evidence; detail?: string }) {
  return <span className="kit-ev"><style>{'.kit-ev .l-evidence{color:var(--ink) !important}'}</style><DsEvidence kind={kind} detail={detail} /></span>;
}
