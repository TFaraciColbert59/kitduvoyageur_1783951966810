// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const isNativeMock = vi.fn(() => false);
const addListenerMock = vi.fn();

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => isNativeMock(),
  },
}));

vi.mock('@capacitor/keyboard', () => ({
  Keyboard: {
    addListener: (...args: unknown[]) => addListenerMock(...args),
  },
}));

import { useKeyboardInset } from '../useKeyboardInset';

type Listener = () => void;

class MockVisualViewport {
  height: number;
  offsetTop: number;
  private listeners = new Map<string, Set<Listener>>();

  constructor(height: number, offsetTop = 0) {
    this.height = height;
    this.offsetTop = offsetTop;
  }

  addEventListener(type: string, listener: Listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
  }

  removeEventListener(type: string, listener: Listener) {
    this.listeners.get(type)?.delete(listener);
  }

  emit(type: 'resize' | 'scroll') {
    this.listeners.get(type)?.forEach((fn) => fn());
  }
}

let mockVV: MockVisualViewport;
let rafQueue: FrameRequestCallback[] = [];

function flushRaf() {
  const callbacks = rafQueue.splice(0, rafQueue.length);
  callbacks.forEach((cb) => cb(performance.now()));
}

beforeEach(() => {
  isNativeMock.mockReset().mockReturnValue(false);
  addListenerMock.mockReset();
  rafQueue = [];

  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    rafQueue.push(cb);
    return rafQueue.length;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());

  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
  mockVV = new MockVisualViewport(844, 0);
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: mockVV });
});

afterEach(() => {
  cleanup();
  document.documentElement.style.removeProperty('--kb-inset');
  document.documentElement.style.removeProperty('--keyboard-inset');
  vi.unstubAllGlobals();
});

describe('useKeyboardInset', () => {
  it('calcule window.innerHeight - vv.height - vv.offsetTop et met à jour --kb-inset', () => {
    const { result } = renderHook(() => useKeyboardInset());
    act(() => flushRaf());
    expect(result.current).toBe(0);

    act(() => {
      mockVV.height = 500;
      mockVV.offsetTop = 24;
      mockVV.emit('resize');
      flushRaf();
    });

    // 844 - 500 - 24 = 320
    expect(result.current).toBe(320);
    expect(document.documentElement.style.getPropertyValue('--kb-inset')).toBe('320px');
  });

  it('supporte une variable CSS personnalisée via options.cssVar', () => {
    const { result, unmount } = renderHook(() =>
      useKeyboardInset({ cssVar: '--keyboard-inset' })
    );

    act(() => {
      mockVV.height = 544;
      mockVV.offsetTop = 0;
      mockVV.emit('resize');
      flushRaf();
    });

    expect(result.current).toBe(300);
    expect(document.documentElement.style.getPropertyValue('--keyboard-inset')).toBe('300px');
    expect(document.documentElement.style.getPropertyValue('--kb-inset')).toBe('');

    unmount();
    expect(document.documentElement.style.getPropertyValue('--keyboard-inset')).toBe('');
  });

  it('ignore les micro-variations < 60 px (barre d’URL Safari) et réinitialise à 0 sous <= 10 px', () => {
    const { result } = renderHook(() => useKeyboardInset());
    act(() => flushRaf());

    // 48 px < 60 px : ignoré (reste à 0)
    act(() => {
      mockVV.height = 796;
      mockVV.offsetTop = 0;
      mockVV.emit('resize');
      flushRaf();
    });
    expect(result.current).toBe(0);
    expect(document.documentElement.style.getPropertyValue('--kb-inset')).toBe('');

    // Ouverture clavier : 310 px >= 60 px
    act(() => {
      mockVV.height = 534;
      mockVV.offsetTop = 0;
      mockVV.emit('resize');
      flushRaf();
    });
    expect(result.current).toBe(310);

    // Fermeture clavier : 8 px <= 10 px → réinitialise à 0
    act(() => {
      mockVV.height = 836;
      mockVV.offsetTop = 0;
      mockVV.emit('resize');
      flushRaf();
    });
    expect(result.current).toBe(0);
    expect(document.documentElement.style.getPropertyValue('--kb-inset')).toBe('');
  });

  it('nettoie proprement les listeners Capacitor même si unmount intervient avant résolution', async () => {
    isNativeMock.mockReturnValue(true);

    const removeShow = vi.fn().mockResolvedValue(undefined);
    const removeHide = vi.fn().mockResolvedValue(undefined);

    let resolveShow!: (handle: { remove: () => Promise<void> }) => void;
    let resolveHide!: (handle: { remove: () => Promise<void> }) => void;

    addListenerMock.mockImplementation((eventName: string) => {
      if (eventName === 'keyboardWillShow') {
        return new Promise((resolve) => {
          resolveShow = resolve;
        });
      }
      return new Promise((resolve) => {
        resolveHide = resolve;
      });
    });

    const { unmount } = renderHook(() => useKeyboardInset());

    // Attendre que les dynamic imports résolvent et appellent addListener
    await vi.waitFor(() => {
      expect(addListenerMock).toHaveBeenCalledTimes(2);
    });

    // Unmount AVANT que les promesses de addListener ne résolvent
    unmount();

    // Résolution tardive des listeners Capacitor
    await act(async () => {
      resolveShow({ remove: removeShow });
      resolveHide({ remove: removeHide });
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(removeShow).toHaveBeenCalledTimes(1);
    expect(removeHide).toHaveBeenCalledTimes(1);
  });
});
