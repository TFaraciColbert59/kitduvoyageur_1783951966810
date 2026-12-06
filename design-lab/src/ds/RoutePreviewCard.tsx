/**
 * RoutePreviewCard — aperçu d'itinéraire flottant (planche 02-Explorer) : vignette, titre, « km · durée · D+ »,
 * mini-profil altimétrique (min → max), bouton « Voir le parcours » + favori. Bloc canonique « Aperçu Sortie/Itinéraire ».
 * Équivalent produit : src/features/explorer-v2 (carte de résultat) — voir docs/handoff/components.md.
 */
import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { Thumb } from './Thumb';
import { km, dur, dplus } from '../core/format';

export function MiniProfile({ alts }: { alts: number[] }) {
  if (alts.length < 2) return null;
  const min = Math.min(...alts), max = Math.max(...alts);
  const n = 48, step = (alts.length - 1) / (n - 1);
  const pts = Array.from({ length: n }, (_, i) => alts[Math.round(i * step)]);
  const y = (a: number) => 30 - ((a - min) / Math.max(1, max - min)) * 26;
  const d = pts.map((a, i) => `${i === 0 ? 'M' : 'L'}${(i / (n - 1)) * 100},${y(a).toFixed(1)}`).join(' ');
  const iMax = pts.indexOf(Math.max(...pts));
  const start = pts[0], end = pts[pts.length - 1];
  return (
    <div className="l-miniprofile" role="img" aria-label={`Profil : de ${Math.round(start)} m à ${Math.round(end)} m, point haut ${Math.round(max)} m`}>
      <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden>
        <path d={d} fill="none" stroke="var(--theme-forest-route)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
      </svg>
      <i aria-hidden style={{ position: 'absolute', left: -3, top: `calc(${(y(start) / 32) * 100}% - 3px)`, width: 6, height: 6, borderRadius: 3, background: 'var(--theme-forest-route)' }} />
      <i aria-hidden style={{ position: 'absolute', left: `calc(${(iMax / (n - 1)) * 100}% - 3px)`, top: `calc(${(y(max) / 32) * 100}% - 3px)`, width: 6, height: 6, borderRadius: 3, background: 'var(--theme-forest-route)' }} />
      <span style={{ left: 0, top: '100%', marginTop: 2 }}>{fmtAlt(start)}</span>
      <span style={{ right: 0, bottom: `calc(100% - ${(y(max) / 32) * 100}% - 18px)` }}>{fmtAlt(max)}</span>
    </div>
  );
}
const fmtAlt = (a: number) => `${Math.round(a).toLocaleString('fr-FR').replace(/ /g, ' ')} m`;

export function RoutePreviewCard({ title, distanceKm, durationMin, gainM, alts, thumbSeed, thumbSrc, thumbKind, onOpen, favorite, onFavorite, badge, testId, marine }:
  { title: string; distanceKm: number; durationMin: number; gainM: number; alts: number[]; thumbSeed: string; thumbSrc?: string; thumbKind?: 'mountain' | 'lake' | 'sea' | 'snow' | 'forest';
    onOpen: () => void; favorite: boolean; onFavorite: () => void; badge?: ReactNode; testId?: string; marine?: boolean }) {
  return (
    <article className="l-routecard" data-testid={testId} aria-label={title}>
      <div className="l-routecard-top">
        <Thumb seed={thumbSeed} src={thumbSrc} kind={thumbKind} w={110} h={108} radius={16} label="" />
        <div className="l-routecard-main">
          <h3 className="l-routecard-title clamp2">{title}</h3>
          <p className="l-routecard-stats t-num">{km(distanceKm)} · {dur(durationMin)}{marine ? '' : ` · ${dplus(gainM).replace('D+ ', '+')}`}</p>
          {badge ? <div className="l-routecard-badge">{badge}</div> : null}
          {!marine ? <MiniProfile alts={alts} /> : null}
        </div>
      </div>
      <div className="l-routecard-actions">
        <button type="button" className="l-btn" data-block="true" onClick={onOpen} data-testid={testId ? `${testId}-open` : undefined}>
          <Icon name="route-pins" size={20} stroke={1.5} /><span>Voir le parcours</span>
        </button>
        <button type="button" className="l-btn l-routecard-fav" aria-pressed={favorite} aria-label={favorite ? 'Retirer des favoris' : 'Enregistrer'} onClick={onFavorite} data-testid={testId ? `${testId}-fav` : undefined}>
          <Icon name={favorite ? 'bookmark-check' : 'bookmark'} size={21} stroke={1.5} />
        </button>
      </div>
    </article>
  );
}
