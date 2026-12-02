'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: React.ReactNode;
  id?: string;
  className?: string;
  'aria-label'?: string;
}

/**
 * Switch — primitive canonique de bascule binaire (Phase 2, Lot 6).
 * Rôle `switch`, clavier natif Espace/Entrée, focus visible, cible ≥ 44 px,
 * couleurs/rayon/motion pilotés par les tokens.
 */
export function Switch({
  checked,
  onCheckedChange,
  disabled = false,
  label,
  id,
  className,
  'aria-label': ariaLabel,
}: SwitchProps) {
  const generatedId = React.useId();
  const controlId = id ?? `switch-${generatedId}`;
  const labelId = `${controlId}-label`;
  const hasLabel = label !== undefined && label !== null;

  const toggle = () => {
    if (!disabled) onCheckedChange(!checked);
  };

  return (
    <div
      className={cn(
        'flex min-h-[var(--lkv-touch-min)] items-center gap-[var(--space-3)]',
        hasLabel && 'w-full justify-between',
        className
      )}
    >
      {hasLabel && (
        <span
          id={labelId}
          onClick={toggle}
          className={cn(
            'min-w-0 flex-1 select-none text-[13px] font-medium leading-[1.35] text-[#172B24]',
            disabled ? 'cursor-not-allowed' : 'cursor-pointer'
          )}
        >
          {label}
        </span>
      )}
      <button
        type="button"
        id={controlId}
        role="switch"
        aria-checked={checked}
        aria-label={hasLabel ? undefined : ariaLabel}
        aria-labelledby={hasLabel ? labelId : undefined}
        disabled={disabled}
        onClick={toggle}
        className={cn(
          'relative inline-flex min-h-[var(--lkv-touch-min)] min-w-[var(--lkv-touch-min)] shrink-0 touch-manipulation select-none items-center justify-end rounded-[var(--lkv-radius-full)]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lkv-focus-ring)]',
          disabled && 'pointer-events-none opacity-[var(--opacity-disabled)]'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'relative inline-flex h-[26px] w-[44px] items-center rounded-[var(--lkv-radius-full)] transition-all [transition-duration:var(--motion-control-duration)] [transition-timing-function:var(--motion-ease-standard)] motion-reduce:transition-none',
            checked
              ? 'bg-[#3D7A52] shadow-[inset_0_1px_2px_rgba(16,32,25,0.22)]'
              : 'bg-[rgba(23,43,36,0.16)] shadow-[inset_0_1px_2px_rgba(16,32,25,0.12)]'
          )}
        >
          <span
            className={cn(
              'pointer-events-none absolute top-1/2 block h-[22px] w-[22px] -translate-y-1/2 rounded-[var(--lkv-radius-full)] bg-white shadow-[0_2px_6px_rgba(16,32,25,0.24)] transition-transform [transition-duration:var(--motion-control-duration)] [transition-timing-function:var(--motion-ease-decelerate)] motion-reduce:transition-none',
              checked ? 'translate-x-[20px]' : 'translate-x-[2px]'
            )}
          />
        </span>
      </button>
    </div>
  );
}

export default Switch;
