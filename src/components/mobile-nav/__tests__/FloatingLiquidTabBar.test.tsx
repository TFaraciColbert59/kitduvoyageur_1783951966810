// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';

const navMock = vi.hoisted(() => ({
  pathname: '/hub',
  push: vi.fn(),
  prefetch: vi.fn(),
}));

const hapticMock = vi.hoisted(() => ({
  triggerNativeHaptic: vi.fn().mockResolvedValue(undefined),
}));

const policyMock = vi.hoisted(() => ({
  evaluateCurrentPrefetchPolicy: vi.fn(() => ({
    allow: true,
    allowData: false,
    reason: 'webkit-light-prefetch',
  })),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => navMock.pathname,
  useRouter: () => ({
    push: navMock.push,
    prefetch: navMock.prefetch,
  }),
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    onClick,
    prefetch: _prefetch,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean }) => (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </a>
  ),
}));

vi.mock('@/lib/native/haptics', () => ({
  triggerNativeHaptic: hapticMock.triggerNativeHaptic,
}));

vi.mock('@/lib/perf/networkPrefs', () => ({
  evaluateCurrentPrefetchPolicy: policyMock.evaluateCurrentPrefetchPolicy,
}));

vi.mock('@/features/community/reels/freedomReelsService', () => ({
  warmFreedomReels: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/components/ui/Icon', () => ({
  default: ({ name }: { name: string }) => <svg data-icon={name} />,
}));

import * as TabBarModule from '../FloatingLiquidTabBar';
const { FloatingLiquidTabBar } = TabBarModule;

describe('FloatingLiquidTabBar', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    navMock.pathname = '/hub';
    navMock.push.mockClear();
    navMock.prefetch.mockClear();
    hapticMock.triggerNativeHaptic.mockClear();
    policyMock.evaluateCurrentPrefetchPolicy.mockClear();
    if ('resetTabBarPrefetchSessionForTest' in TabBarModule && typeof TabBarModule.resetTabBarPrefetchSessionForTest === 'function') {
      TabBarModule.resetTabBarPrefetchSessionForTest();
    }
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    delete document.documentElement.dataset.tabbarCollapsed;
  });

  it('moves the active pill immediately (optimisticId) and triggers selection haptic on inactive tab click', () => {
    const { container } = render(<FloatingLiquidTabBar />);

    const explorerLink = container.querySelector<HTMLAnchorElement>('a[href="/explorer"]');
    const lens = container.querySelector<HTMLSpanElement>('.lkdv-floating-lens');
    expect(explorerLink).not.toBeNull();
    expect(lens).not.toBeNull();

    // Initially on /hub (index 0)
    expect(lens?.style.transform).toBe('translateX(0%)');
    expect(explorerLink?.getAttribute('aria-current')).toBeNull();

    fireEvent.click(explorerLink!);

    // Immediately moves to index 1 BEFORE pathname changes
    expect(lens?.style.transform).toBe('translateX(100%)');
    expect(explorerLink?.getAttribute('aria-current')).toBe('page');
    expect(explorerLink?.classList.contains('is-active')).toBe(true);
    expect(hapticMock.triggerNativeHaptic).toHaveBeenCalledWith('selection');
  });

  it('reconciles rapid A -> B -> A toggle before pathname change without getting stuck', () => {
    const { container, rerender } = render(<FloatingLiquidTabBar />);

    const hubLink = container.querySelector<HTMLAnchorElement>('a[href="/hub"]')!;
    const explorerLink = container.querySelector<HTMLAnchorElement>('a[href="/explorer"]')!;
    const lens = container.querySelector<HTMLSpanElement>('.lkdv-floating-lens')!;

    // A (/hub) -> B (/explorer)
    fireEvent.click(explorerLink);
    expect(lens.style.transform).toBe('translateX(100%)');
    expect(explorerLink.getAttribute('aria-current')).toBe('page');

    // Immediately back B -> A (/hub) before pathname changes
    fireEvent.click(hubLink);
    expect(lens.style.transform).toBe('translateX(0%)');
    expect(hubLink.getAttribute('aria-current')).toBe('page');

    // Commit pathname = /hub (or /explorer then /hub)
    navMock.pathname = '/hub';
    rerender(<FloatingLiquidTabBar />);
    expect(lens.style.transform).toBe('translateX(0%)');
    expect(hubLink.getAttribute('aria-current')).toBe('page');

    // Subsequent click on /communaute still works cleanly (not stuck)
    const communityLink = container.querySelector<HTMLAnchorElement>('a[href="/communaute"]')!;
    fireEvent.click(communityLink);
    expect(lens.style.transform).toBe('translateX(200%)');
    expect(communityLink.getAttribute('aria-current')).toBe('page');
  });

  it('dispatches window event lkdv:tab-reselect when tapping the already-active tab', () => {
    navMock.pathname = '/communaute';
    const { container } = render(<FloatingLiquidTabBar />);

    const onReselect = vi.fn();
    window.addEventListener('lkdv:tab-reselect', onReselect);

    const communityLink = container.querySelector<HTMLAnchorElement>('a[href="/communaute"]')!;
    fireEvent.click(communityLink);

    expect(onReselect).toHaveBeenCalledTimes(1);
    const evt = onReselect.mock.calls[0][0] as CustomEvent<{ id: string; href: string }>;
    expect(evt.detail).toEqual({ id: 'community', href: '/communaute' });

    window.removeEventListener('lkdv:tab-reselect', onReselect);
  });

  it('preserves the exact .lkdv-floating-tabbar-track DOM node from /hub to /explorer and renders collapse button outside the track', () => {
    navMock.pathname = '/hub';
    const { container, rerender } = render(<FloatingLiquidTabBar />);

    const trackBefore = container.querySelector('.lkdv-floating-tabbar-track');
    expect(trackBefore).not.toBeNull();
    expect(container.querySelector('button[aria-label="Replier la barre de navigation"]')).toBeNull();

    navMock.pathname = '/explorer';
    rerender(<FloatingLiquidTabBar />);

    const trackAfter = container.querySelector('.lkdv-floating-tabbar-track');
    expect(trackAfter).toBe(trackBefore);

    const collapseBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Replier la barre de navigation"]',
    );
    expect(collapseBtn).not.toBeNull();
    expect(trackAfter?.contains(collapseBtn!)).toBe(false);
    const surface = container.querySelector('.lkdv-floating-tabbar-surface');
    expect(surface?.contains(collapseBtn!)).toBe(false);
  });

  it('runs idle root-tab prefetch only once per session', () => {
    navMock.pathname = '/hub';
    const { rerender, unmount } = render(<FloatingLiquidTabBar />);

    // Advance past 1200ms delay + staggered 4 * 120ms timers
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(navMock.prefetch).toHaveBeenCalledTimes(4);
    expect(navMock.prefetch).toHaveBeenCalledWith('/explorer');
    expect(navMock.prefetch).toHaveBeenCalledWith('/communaute');
    expect(navMock.prefetch).toHaveBeenCalledWith('/messagerie');
    expect(navMock.prefetch).toHaveBeenCalledWith('/compte');

    navMock.prefetch.mockClear();

    // Navigate to another route and remount: should NOT prefetch again in the same session
    navMock.pathname = '/explorer';
    rerender(<FloatingLiquidTabBar />);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(navMock.prefetch).not.toHaveBeenCalled();

    unmount();
    navMock.pathname = '/communaute';
    render(<FloatingLiquidTabBar />);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(navMock.prefetch).not.toHaveBeenCalled();
  });
});
