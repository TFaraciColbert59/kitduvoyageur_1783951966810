/**
 * En-tête des planches LKDV : ligne 1 = logo « LKDV » + boutons ronds en verre (actions) ;
 * ligne 2 (si `title`) = pastille de verre pleine largeur « ‹ Titre » (retour + titre de l'écran).
 * `floating` : posé sur la carte/photo, sans fond. LargeTitle : titre d'écran + sous-titre (texte blanc, ombre portée légère).
 */
import type { ReactNode } from 'react';
import { IconButton } from './Button';
import { back } from '../core/router';

export function Brand() {
  return (
    <span className="l-brand" aria-label="LKDV">
      <svg width="30" height="14" viewBox="0 0 30 14" aria-hidden><path d="M1 13 L8 4 L12 9 L17 2 L22 8 L25 5.5 L29 13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" /></svg>
      LKDV
    </span>
  );
}

export function AppHeader({ title, onBack, backLabel = 'Retour', actions, floating, titleTrailing }: { title?: string; onBack?: (() => void) | false; backLabel?: string; actions?: ReactNode; floating?: boolean; brand?: boolean; titleTrailing?: ReactNode }) {
  return (
    <header className="l-header" data-floating={floating ? 'true' : undefined}>
      <div className="l-header-top"><Brand /><div className="l-header-actions">{actions}</div></div>
      {title !== undefined ? (
        <div className="l-titlepill">
          {onBack !== false ? <IconButton icon="chevron-left" label={backLabel} onClick={() => (onBack ? onBack() : back())} data-testid="header-back" /> : <span style={{ width: 6 }} />}
          <h1 className="l-header-title ellipsis" style={{ margin: 0 }}>{title}</h1>
          {titleTrailing}
        </div>
      ) : null}
    </header>
  );
}
export function LargeTitle({ title, sub, eyebrow, trailing }: { title: string; sub?: ReactNode; eyebrow?: string; trailing?: ReactNode }) {
  return (
    <div className="l-largetitle row between gap3" style={{ alignItems: 'flex-end' }}>
      <div style={{ minWidth: 0 }}>
        {eyebrow ? <div className="t-eyebrow">{eyebrow}</div> : null}
        <h2 className="t-title1" style={{ margin: 0 }}>{title}</h2>
        {sub ? <p className="t-sub c2" style={{ margin: '2px 0 0' }}>{sub}</p> : null}
      </div>
      {trailing}
    </div>
  );
}
