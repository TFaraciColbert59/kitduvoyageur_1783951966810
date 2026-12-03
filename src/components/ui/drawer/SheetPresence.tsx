'use client';

import React, { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/design/motion';

export type SheetPresenceState = 'opening' | 'open' | 'closing';

export const DEFAULT_SHEET_EXIT_MS = 220;

export interface UseSheetPresenceOptions {
  /** Durée de la transition de sortie en ms (défaut : 220 ms ; 0 ms si prefers-reduced-motion). */
  exitMs?: number;
  /** Callback invoqué une fois le démontage effectif terminé. */
  onExited?: () => void;
}

export interface SheetPresenceSnapshot {
  mounted: boolean;
  state: SheetPresenceState;
}

/**
 * Machine à états CSS `opening → open → closing` réutilisable, SSR-safe et
 * respectueuse de `prefers-reduced-motion` (démontage immédiat à 0 ms).
 *
 * Ajuste `mounted` de façon synchrone au passage `open: false → true` afin
 * que les refs (focus trap, aria) soient attachées dès le premier commit.
 */
export function useSheetPresence(
  open: boolean,
  options: UseSheetPresenceOptions = {},
): SheetPresenceSnapshot {
  const { exitMs = DEFAULT_SHEET_EXIT_MS, onExited } = options;
  const [prevOpen, setPrevOpen] = useState(open);
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState<SheetPresenceState>(open ? 'opening' : 'closing');
  const onExitedRef = useRef(onExited);
  onExitedRef.current = onExited;
  const pendingImmediateExitRef = useRef(false);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      pendingImmediateExitRef.current = false;
      setMounted(true);
      setState(prefersReducedMotion() ? 'open' : 'opening');
    } else if (mounted) {
      const immediate = prefersReducedMotion() || exitMs <= 0;
      setState('closing');
      if (immediate) {
        setMounted(false);
        pendingImmediateExitRef.current = true;
      }
    }
  }

  useEffect(() => {
    if (open) {
      if (prefersReducedMotion() || typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
        setState('open');
        return;
      }
      const rafId = window.requestAnimationFrame(() => {
        setState('open');
      });
      return () => {
        window.cancelAnimationFrame(rafId);
      };
    }

    if (pendingImmediateExitRef.current) {
      pendingImmediateExitRef.current = false;
      onExitedRef.current?.();
      return;
    }

    if (!mounted) return;

    const effectiveExitMs = prefersReducedMotion() ? 0 : Math.max(0, exitMs);
    if (effectiveExitMs === 0) {
      setMounted(false);
      onExitedRef.current?.();
      return;
    }

    const timerId = window.setTimeout(() => {
      setMounted(false);
      onExitedRef.current?.();
    }, effectiveExitMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [open, mounted, exitMs]);

  return { mounted, state };
}

export interface SheetPresenceProps extends UseSheetPresenceOptions {
  open: boolean;
  className?: string;
  children?: React.ReactNode | ((state: SheetPresenceState) => React.ReactNode);
}

/**
 * Enveloppe de présence pour tiroirs / feuilles : évite les démontages secs
 * (`if (!open) return null`) en maintenant l'enfant monté en état `closing`
 * pendant `exitMs` avant de le retirer du DOM.
 */
export function SheetPresence({
  open,
  exitMs = DEFAULT_SHEET_EXIT_MS,
  onExited,
  className,
  children,
}: SheetPresenceProps) {
  const { mounted, state } = useSheetPresence(open, { exitMs, onExited });

  if (!mounted) return null;

  if (typeof children === 'function') {
    return <>{children(state)}</>;
  }

  return (
    <div
      data-sheet-state={state}
      className={className}
      style={className ? undefined : { display: 'contents' }}
    >
      {children}
    </div>
  );
}
