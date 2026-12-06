/**
 * Chip / ChipRow — filtres basculables (aria-pressed) ; défilement horizontal marqué data-hscroll (n'entre pas en conflit avec le swipe de page).
 * Sur carte : variante `onMap` en verre. L'état actif ne repose pas que sur la couleur : coche + graisse.
 */
import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export function Chip({ label, pressed, onToggle, icon, onMap, count, ...rest }: { label: string; pressed?: boolean; onToggle?: () => void; icon?: IconName | string; onMap?: boolean; count?: number; 'data-testid'?: string }) {
  return (
    <button type="button" className="l-chip" aria-pressed={pressed ?? undefined} onClick={onToggle} data-on-map={onMap ? 'true' : undefined} data-testid={rest['data-testid']}>
      {pressed ? <span className="l-chip-check"><Icon name="check" size={15} /></span> : icon ? <Icon name={icon} size={15} /> : null}
      {label}
      {count !== undefined ? <span className="c2 t-num">{count}</span> : null}
    </button>
  );
}
export function ChipRow({ children, label }: { children: ReactNode; label: string }) {
  return <div className="l-chips" role="group" aria-label={label} data-hscroll="true">{children}</div>;
}
