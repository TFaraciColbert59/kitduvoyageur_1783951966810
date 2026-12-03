/**
 * Arbitre unique des swipes horizontaux (pagers, drawers, lentilles).
 *
 * Détermine si un geste horizontal démarré sur `target` avec un déplacement
 * `dx` doit être cédé à un contrôle ou conteneur interne (slider, carte
 * MapLibre, rail horizontal `[data-hscroll]`, zone `[data-no-swipe]`,
 * scroller `overflow-x: auto/scroll` ayant encore du scroll dans la direction
 * demandée, ou dialogue ouvert si `respectDialogOpen` est activé).
 */

export const HORIZONTAL_SWIPE_BLOCKER_SELECTOR =
  '[data-no-swipe], [data-hscroll], input[type="range"], [role="slider"], .maplibregl-canvas';

export interface ShouldBlockHorizontalSwipeOptions {
  /** Bloque tout swipe lorsque `document.body` porte la classe `lkdv-dialog-open`. */
  respectDialogOpen?: boolean;
  /** Ancêtre limite (exclusif) au-delà duquel on arrête la remontée DOM. */
  boundary?: Element | null;
}

function hasRemainingHorizontalScroll(node: Element, dx: number): boolean {
  if (dx === 0) return false;
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return false;
  }

  const style = window.getComputedStyle(node);
  const overflowX = style.overflowX;
  if (overflowX !== 'auto' && overflowX !== 'scroll') return false;

  const maxScrollLeft = node.scrollWidth - node.clientWidth;
  if (maxScrollLeft <= 1) return false;

  // dx < 0 : doigt vers la gauche → fait défiler vers la droite (scrollLeft augmente).
  if (dx < 0) return node.scrollLeft < maxScrollLeft - 1;
  // dx > 0 : doigt vers la droite → fait défiler vers la gauche (scrollLeft diminue).
  return node.scrollLeft > 1;
}

export function shouldBlockHorizontalSwipe(
  target: Element | null,
  dx: number,
  options?: ShouldBlockHorizontalSwipeOptions
): boolean {
  if (
    options?.respectDialogOpen &&
    typeof document !== 'undefined' &&
    document.body?.classList.contains('lkdv-dialog-open')
  ) {
    return true;
  }

  if (!target) return false;

  const boundary = options?.boundary ?? null;
  const staticBlocker = target.closest(HORIZONTAL_SWIPE_BLOCKER_SELECTOR);
  if (
    staticBlocker &&
    (!boundary || (staticBlocker !== boundary && boundary.contains(staticBlocker)))
  ) {
    return true;
  }

  if (dx === 0) return false;

  for (
    let node: Element | null = target;
    node && node !== boundary && node !== document.body && node !== document.documentElement;
    node = node.parentElement
  ) {
    if (hasRemainingHorizontalScroll(node, dx)) {
      return true;
    }
  }

  return false;
}
