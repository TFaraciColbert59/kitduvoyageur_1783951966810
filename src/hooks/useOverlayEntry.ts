'use client';

import { useEffect, useId, useRef } from 'react';
import { overlayStack, type OverlayEntry } from '@/lib/ui/overlayStack';

export type UseOverlayEntryOptions = Omit<OverlayEntry, 'id'> & {
  id?: string;
};

/**
 * Déclare un overlay (drawer, modale, sheet) dans la pile LIFO globale
 * `overlayStack` tant que `open` vaut `true`.
 *
 * `onDismiss` est conservé dans un `useRef` pour éviter tout ré-empilement ou
 * réordonnancement de la pile lorsque l'identité du callback change au render.
 */
export function useOverlayEntry(
  open: boolean,
  options: UseOverlayEntryOptions = {},
): void {
  const autoId = useId();
  const entryId = options.id ?? `overlay-${autoId}`;
  const locksScroll = Boolean(options.locksScroll);
  const hidesTabbar = Boolean(options.hidesTabbar);

  const onDismissRef = useRef(options.onDismiss);
  onDismissRef.current = options.onDismiss;

  useEffect(() => {
    if (!open) return;

    return overlayStack.push({
      id: entryId,
      locksScroll,
      hidesTabbar,
      onDismiss: () => {
        onDismissRef.current?.();
      },
    });
  }, [open, entryId, locksScroll, hidesTabbar]);
}
