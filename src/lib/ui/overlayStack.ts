export interface OverlayEntry {
  id: string;
  locksScroll?: boolean;
  hidesTabbar?: boolean;
  onDismiss?: () => void;
}

export interface OverlaySnapshot {
  count: number;
  hidesTabbar: boolean;
  locksScroll: boolean;
  topId: string | null;
}

type OverlayListener = (snapshot: OverlaySnapshot) => void;

interface InternalOverlayEntry {
  id: string;
  locksScroll: boolean;
  hidesTabbar: boolean;
  onDismiss?: () => void;
}

const EMPTY_SNAPSHOT: OverlaySnapshot = Object.freeze({
  count: 0,
  hidesTabbar: false,
  locksScroll: false,
  topId: null,
});

/**
 * Gestionnaire singleton LIFO des overlays (drawers, modales, sheets).
 *
 * Centralise :
 * - le verrouillage de scroll (`body.style.overflow = 'hidden'`) résistant aux fermetures non-LIFO ;
 * - le masquage de la tabbar (`body.lkdv-dialog-open` + abonnements `subscribe`) ;
 * - un unique listener `Escape` en phase capture (qui ne ferme que le sommet) ;
 * - `dismissTop()` pour le bouton Back Android.
 */
export class OverlayStackManager {
  private stack: InternalOverlayEntry[] = [];
  private listeners = new Set<OverlayListener>();
  private snapshot: OverlaySnapshot = EMPTY_SNAPSHOT;
  private keydownAttached = false;
  private scrollLocked = false;
  private previousBodyOverflow = '';

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    if (this.stack.length === 0) return;

    const top = this.stack[this.stack.length - 1];
    event.stopPropagation();
    top.onDismiss?.();
  };

  push(entry: OverlayEntry): () => void {
    const existingIndex = this.stack.findIndex((item) => item.id === entry.id);
    if (existingIndex !== -1) {
      this.stack.splice(existingIndex, 1);
    }

    const record: InternalOverlayEntry = {
      id: entry.id,
      locksScroll: Boolean(entry.locksScroll),
      hidesTabbar: Boolean(entry.hidesTabbar),
      onDismiss: entry.onDismiss,
    };

    this.stack.push(record);
    this.sync();

    let removed = false;
    return () => {
      if (removed) return;
      removed = true;
      const idx = this.stack.indexOf(record);
      if (idx === -1) return;
      this.stack.splice(idx, 1);
      this.sync();
    };
  }

  dismissTop(): boolean {
    if (this.stack.length === 0) return false;
    const top = this.stack[this.stack.length - 1];
    top.onDismiss?.();
    return true;
  }

  getSnapshot(): OverlaySnapshot {
    return this.snapshot;
  }

  subscribe(listener: OverlayListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Réservé aux tests unitaires pour isoler l'état singleton entre tests. */
  resetForTest(): void {
    this.stack = [];
    this.sync();
    this.listeners.clear();
  }

  private sync(): void {
    const count = this.stack.length;
    const hidesTabbar = this.stack.some((item) => item.hidesTabbar);
    const locksScroll = this.stack.some((item) => item.locksScroll);
    const topId = count > 0 ? this.stack[count - 1].id : null;

    if (typeof window !== 'undefined') {
      if (count > 0 && !this.keydownAttached) {
        window.addEventListener('keydown', this.handleKeyDown, true);
        this.keydownAttached = true;
      } else if (count === 0 && this.keydownAttached) {
        window.removeEventListener('keydown', this.handleKeyDown, true);
        this.keydownAttached = false;
      }
    }

    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.toggle('lkdv-dialog-open', hidesTabbar);

      if (locksScroll && !this.scrollLocked) {
        this.previousBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        this.scrollLocked = true;
      } else if (!locksScroll && this.scrollLocked) {
        document.body.style.overflow = this.previousBodyOverflow;
        this.previousBodyOverflow = '';
        this.scrollLocked = false;
      }
    }

    this.snapshot =
      count === 0
        ? EMPTY_SNAPSHOT
        : Object.freeze({ count, hidesTabbar, locksScroll, topId });

    for (const listener of this.listeners) {
      listener(this.snapshot);
    }
  }
}

export const overlayStack = new OverlayStackManager();
