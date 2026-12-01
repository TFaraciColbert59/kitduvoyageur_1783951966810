'use client';

import { useCallback, useEffect, useState } from 'react';

export const EXPLORER_TAB_LOADER_TIMEOUT_MS = 4_000;

/**
 * Bounds a tab loading indicator to at most `timeoutMs` (default 4 s).
 * When `loading` stays true longer than `timeoutMs`, `timedOut` flips to true
 * so the tab can immediately transition to a graceful empty/retry fallback
 * instead of hanging indefinitely on skeleton cards.
 */
export function useLoadingTimeout(
  loading: boolean,
  timeoutMs: number = EXPLORER_TAB_LOADER_TIMEOUT_MS,
): { effectiveLoading: boolean; timedOut: boolean; resetTimeout: () => void } {
  const [timedOut, setTimedOut] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!loading) {
      setTimedOut(false);
      return;
    }
    setTimedOut(false);
    const id = window.setTimeout(() => {
      setTimedOut(true);
    }, timeoutMs);
    return () => {
      window.clearTimeout(id);
    };
  }, [loading, timeoutMs, attempt]);

  const resetTimeout = useCallback(() => {
    setTimedOut(false);
    setAttempt((n) => n + 1);
  }, []);

  return {
    effectiveLoading: loading && !timedOut,
    timedOut: loading && timedOut,
    resetTimeout,
  };
}
