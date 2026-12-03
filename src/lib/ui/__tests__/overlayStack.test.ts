// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { overlayStack, type OverlaySnapshot } from '../overlayStack';
import { useOverlayEntry } from '@/hooks/useOverlayEntry';

describe('OverlayStackManager', () => {
  beforeEach(() => {
    overlayStack.resetForTest();
    document.body.className = '';
    document.body.style.overflow = '';
  });

  afterEach(() => {
    cleanup();
    overlayStack.resetForTest();
    document.body.className = '';
    document.body.style.overflow = '';
  });

  it('tracks LIFO stacking for scroll lock, lkdv-dialog-open class, and hidesTabbar snapshot', () => {
    const snapshots: OverlaySnapshot[] = [];
    const unsubscribe = overlayStack.subscribe((snap) => snapshots.push(snap));

    const removeA = overlayStack.push({
      id: 'overlay-a',
      hidesTabbar: true,
      locksScroll: true,
    });
    const removeB = overlayStack.push({
      id: 'overlay-b',
      hidesTabbar: true,
      locksScroll: true,
    });

    expect(overlayStack.getSnapshot()).toEqual({
      count: 2,
      hidesTabbar: true,
      locksScroll: true,
      topId: 'overlay-b',
    });
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    // Retrait B (sommet) : A reste actif
    removeB();
    expect(overlayStack.getSnapshot()).toEqual({
      count: 1,
      hidesTabbar: true,
      locksScroll: true,
      topId: 'overlay-a',
    });
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    // Retrait A : tout est restauré proprement
    removeA();
    expect(overlayStack.getSnapshot()).toEqual({
      count: 0,
      hidesTabbar: false,
      locksScroll: false,
      topId: null,
    });
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(false);
    expect(document.body.style.overflow).toBe('');

    expect(snapshots).toHaveLength(4);
    unsubscribe();
  });

  it('handles non-LIFO close cleanly (A removed before B keeps lock until B is removed)', () => {
    const removeA = overlayStack.push({
      id: 'overlay-a',
      hidesTabbar: true,
      locksScroll: true,
    });
    const removeB = overlayStack.push({
      id: 'overlay-b',
      hidesTabbar: true,
      locksScroll: true,
    });

    // Fermeture non-LIFO : A est retiré avant B
    removeA();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(true);
    expect(overlayStack.getSnapshot()).toEqual({
      count: 1,
      hidesTabbar: true,
      locksScroll: true,
      topId: 'overlay-b',
    });

    // Idempotence : rappeler removeA() ne touche pas à B
    removeA();
    expect(overlayStack.getSnapshot().count).toBe(1);
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(true);

    // Retrait B : restauration complète
    removeB();
    expect(document.body.style.overflow).toBe('');
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(false);
    expect(overlayStack.getSnapshot()).toEqual({
      count: 0,
      hidesTabbar: false,
      locksScroll: false,
      topId: null,
    });
  });

  it('dispatches Escape only to the topmost overlay and stops propagation', () => {
    const onDismissA = vi.fn();
    const onDismissB = vi.fn();
    const bubbleSpy = vi.fn();

    window.addEventListener('keydown', bubbleSpy);

    const removeA = overlayStack.push({
      id: 'overlay-a',
      onDismiss: onDismissA,
    });
    const removeB = overlayStack.push({
      id: 'overlay-b',
      onDismiss: onDismissB,
    });

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(onDismissB).toHaveBeenCalledTimes(1);
    expect(onDismissA).not.toHaveBeenCalled();
    expect(bubbleSpy).not.toHaveBeenCalled();

    // Non-Escape keys are ignored and continue propagating
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(onDismissB).toHaveBeenCalledTimes(1);
    expect(bubbleSpy).toHaveBeenCalledTimes(1);

    removeB();
    removeA();

    // After stack is empty, Escape propagates normally again
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(bubbleSpy).toHaveBeenCalledTimes(2);

    window.removeEventListener('keydown', bubbleSpy);
  });

  it('dismissTop() calls only top onDismiss and returns true; returns false on empty stack', () => {
    expect(overlayStack.dismissTop()).toBe(false);

    const onDismissA = vi.fn();
    const onDismissB = vi.fn();

    const removeA = overlayStack.push({ id: 'overlay-a', onDismiss: onDismissA });
    const removeB = overlayStack.push({ id: 'overlay-b', onDismiss: onDismissB });

    expect(overlayStack.dismissTop()).toBe(true);
    expect(onDismissB).toHaveBeenCalledTimes(1);
    expect(onDismissA).not.toHaveBeenCalled();

    removeB();
    expect(overlayStack.dismissTop()).toBe(true);
    expect(onDismissA).toHaveBeenCalledTimes(1);

    removeA();
    expect(overlayStack.dismissTop()).toBe(false);
  });

  it('useOverlayEntry keeps stack order stable when onDismiss callback identity changes', () => {
    function TestDrawer({
      id,
      open,
      onDismiss,
    }: {
      id: string;
      open: boolean;
      onDismiss: () => void;
    }) {
      useOverlayEntry(open, {
        id,
        hidesTabbar: true,
        locksScroll: true,
        onDismiss,
      });
      return null;
    }

    const firstA = vi.fn();
    const secondA = vi.fn();
    const onB = vi.fn();

    const { rerender, unmount } = render(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(TestDrawer, { id: 'drawer-a', open: true, onDismiss: firstA }),
        React.createElement(TestDrawer, { id: 'drawer-b', open: true, onDismiss: onB }),
      ),
    );

    expect(overlayStack.getSnapshot().topId).toBe('drawer-b');

    // Rerender drawer-a with a new onDismiss function identity: must NOT re-push drawer-a above drawer-b
    rerender(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(TestDrawer, { id: 'drawer-a', open: true, onDismiss: secondA }),
        React.createElement(TestDrawer, { id: 'drawer-b', open: true, onDismiss: onB }),
      ),
    );

    expect(overlayStack.getSnapshot().topId).toBe('drawer-b');

    // Close drawer-b, then dismiss drawer-a: must invoke the latest callback (secondA)
    rerender(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(TestDrawer, { id: 'drawer-a', open: true, onDismiss: secondA }),
        React.createElement(TestDrawer, { id: 'drawer-b', open: false, onDismiss: onB }),
      ),
    );

    expect(overlayStack.getSnapshot().topId).toBe('drawer-a');
    expect(overlayStack.dismissTop()).toBe(true);
    expect(firstA).not.toHaveBeenCalled();
    expect(secondA).toHaveBeenCalledTimes(1);

    unmount();
    expect(overlayStack.getSnapshot().count).toBe(0);
    expect(document.body.style.overflow).toBe('');
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(false);
  });
});
