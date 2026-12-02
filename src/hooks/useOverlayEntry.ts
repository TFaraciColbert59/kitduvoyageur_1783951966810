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

const DIALOG_FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Dialogue modal LKDV unifié (remplace `useCarnetDialog` et `useClubDialog`) :
 * - délègue verrou de scroll, `lkdv-dialog-open` et `Escape` LIFO à `useOverlayEntry` ;
 * - gère le focus initial (`[data-autofocus]` ou 1er élément focalisable), la boucle Tab
 *   et la restauration du focus au déclencheur à la fermeture.
 */
export function useOverlayDialog(active: boolean, onClose: () => void) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useOverlayEntry(active, {
    locksScroll: true,
    hidesTabbar: true,
    onDismiss: onClose,
  });

  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    const opener = document.activeElement as HTMLElement | null;

    const currentContainer = () => containerRef.current;
    const focusables = () =>
      Array.from(currentContainer()?.querySelectorAll<HTMLElement>(DIALOG_FOCUSABLE) ?? []).filter(
        (element) =>
          (element.offsetWidth > 0 || element.offsetHeight > 0 || element.getClientRects().length > 0) &&
          !element.closest('[inert]') &&
          element.tabIndex >= 0,
      );

    const preferred = currentContainer()?.querySelector<HTMLElement>('[data-autofocus]');
    const first = preferred ?? focusables()[0];
    (first ?? currentContainer())?.focus?.({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const container = currentContainer();
      const current = document.activeElement as HTMLElement | null;
      if (!container || (current && !container.contains(current))) return;
      const list = focusables();
      if (list.length === 0) {
        event.preventDefault();
        return;
      }
      const index = current ? list.indexOf(current) : -1;
      const nextIndex = event.shiftKey
        ? index <= 0
          ? list.length - 1
          : index - 1
        : index === -1 || index === list.length - 1
          ? 0
          : index + 1;
      event.preventDefault();
      list[nextIndex]?.focus?.();
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      if (opener && typeof opener.focus === 'function' && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [active]);

  return containerRef;
}
