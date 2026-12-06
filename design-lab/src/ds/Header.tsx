/**
 * AppHeader — retour natif (chevron + libellé facultatif), titre centré compact, actions à droite (≤ 2 + menu).
 * `floating` : posé sur la carte, chaque contrôle en verre. LargeTitle : titre d'écran 28-34 px + sous-titre.
 */
import type { ReactNode } from 'react';
import { IconButton } from './Button';
import { back } from '../core/router';

export function AppHeader({ title, onBack, backLabel = 'Retour', actions, floating, brand }: { title?: string; onBack?: (() => void) | false; backLabel?: string; actions?: ReactNode; floating?: boolean; brand?: boolean }) {
  const v = floating ? 'glass' : 'plain';
  return (
    <header className="l-header" data-floating={floating ? 'true' : undefined}>
      {onBack !== false ? <IconButton icon="chevron-left" label={backLabel} variant={v} onClick={() => (onBack ? onBack() : back())} data-testid="header-back" /> : brand ? <span className="l-brand" aria-label="LKDV"><svg width="26" height="14" viewBox="0 0 26 14" aria-hidden><path d="M1 13 L8 3 L12 9 L16 4 L25 13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>LKDV</span> : <span style={{ width: 44 }} />}
      <div className="l-header-title ellipsis">{title}</div>
      <div className="row gap1">{actions ?? <span style={{ width: 44 }} />}</div>
    </header>
  );
}
export function LargeTitle({ title, sub, eyebrow, trailing }: { title: string; sub?: ReactNode; eyebrow?: string; trailing?: ReactNode }) {
  return (
    <div className="l-largetitle row between gap3" style={{ alignItems: 'flex-end' }}>
      <div style={{ minWidth: 0 }}>
        {eyebrow ? <div className="t-eyebrow">{eyebrow}</div> : null}
        <h1 className="t-large" style={{ margin: 0 }}>{title}</h1>
        {sub ? <p className="t-sub c2" style={{ margin: '2px 0 0' }}>{sub}</p> : null}
      </div>
      {trailing}
    </div>
  );
}
