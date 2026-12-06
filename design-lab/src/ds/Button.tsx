/**
 * Button / IconButton — un seul bouton `primary` par écran (règle). Cible tactile ≥ 44 px (iOS) / 48 dp (Android via padding).
 * États : défaut, pressé (scale 0.97, désactivé en mouvement réduit), désactivé, occupé (aria-busy + spinner).
 * Équivalent produit : src/components/ui (Button) — voir docs/handoff/components.md.
 */
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'plain' | 'destructive' | 'glass';
export function Button({ variant = 'primary', size = 'md', block, icon, busy, children, className = '', ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: 'sm' | 'md' | 'lg'; block?: boolean; icon?: IconName; busy?: boolean; children: ReactNode; ref?: Ref<HTMLButtonElement> }) {
  return (
    <button type="button" {...rest} className={`l-btn ${variant === 'glass' ? 'glass' : ''} ${className}`} data-variant={variant} data-size={size} data-block={block ? 'true' : undefined} aria-busy={busy || undefined} disabled={rest.disabled || busy}>
      {busy ? <Icon name="refresh" size={18} className="spin" /> : icon ? <Icon name={icon} size={18} /> : null}
      <span>{children}</span>
    </button>
  );
}

export function IconButton({ icon, label, variant = 'plain', dot, size = 22, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string; variant?: 'plain' | 'glass' | 'tinted' | 'solid'; dot?: boolean; size?: number }) {
  return (
    <button type="button" {...rest} className={`l-iconbtn ${rest.className ?? ''}`} data-variant={variant} aria-label={label} title={label}>
      <Icon name={icon} size={size} />
      {dot ? <span className="l-dot" aria-hidden /> : null}
    </button>
  );
}
