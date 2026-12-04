'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import Icon from '@/components/ui/Icon';
import { warmFreedomReels } from '@/features/community/reels/freedomReelsService';
import { triggerNativeHaptic } from '@/lib/native/haptics';
import { evaluateCurrentPrefetchPolicy } from '@/lib/perf/networkPrefs';
import { overlayStack } from '@/lib/ui/overlayStack';
import { DESTINATIONS, getActiveDestinationId, type DestinationId } from './destinationRegistry';
import BottomNavReservation from './navigation/BottomNavReservation';
import {
  HUB_SWITCHER_AUTOPEN_KEY,
  isHubSurfacePathname,
} from '@/features/hub/context/adventureLists';

const TAB_ICON: Record<DestinationId, string> = {
  adventures: 'home',
  community: 'users',
  explorer: 'compass',
  messages: 'send',
  me: 'user-circle',
};

/** Taille unique du glyphe : les 5 onglets ont exactement la même empreinte. */
const ICON_SIZE = 24;

/** Préchargement idle des onglets racine : 1 seule fois par session navigateur. */
let sessionPrefetched = false;

export function resetTabBarPrefetchSessionForTest(): void {
  sessionPrefetched = false;
}

/**
 * Barre flottante Apple Liquid Glass (iOS 26/27), CSS pur sans framer-motion.
 *
 * - Sélection optimiste 0 ms (`optimisticId`) + retour haptique natif.
 * - Re-tap sur l'onglet actif : émet `lkdv:tab-reselect` (ex. retour haut de fil).
 * - Sur `/messagerie` uniquement : repliée par défaut en orbe hamburger Liquid Glass (48×48 px)
 *   en bas à gauche pour libérer toute la largeur au champ de réponse rapide, avec bouton `×`
 *   pour la replier une fois ouverte. Partout ailleurs : barre classique 5 onglets.
 * - Double-clic sur Communauté -> Freedom Reels ; appui long sur Hub -> sélecteur d'aventures.
 */
export function FloatingLiquidTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const routeActiveId = getActiveDestinationId(pathname);
  const [optimisticId, setOptimisticId] = useState<DestinationId | null>(null);

  useEffect(() => {
    setOptimisticId(null);
  }, [pathname]);

  const activeId = optimisticId ?? routeActiveId;
  const activeIndex = Math.max(
    0,
    DESTINATIONS.findIndex((d) => d.id === activeId),
  );
  const isMessageriePage = pathname === '/messagerie' || Boolean(pathname?.startsWith('/messagerie/'));

  const [hiddenByOverlay, setHiddenByOverlay] = useState(() => overlayStack.getSnapshot().hidesTabbar);
  const [hiddenByEvent, setHiddenByEvent] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => isMessageriePage);
  const navRef = useRef<HTMLElement | null>(null);
  const lastCommunityClickRef = useRef<number>(0);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFiredRef = useRef<boolean>(false);

  // Sur /messagerie : repliée par défaut en orbe hamburger bas-gauche ; ailleurs : toujours dépliée.
  useEffect(() => {
    setCollapsed(isMessageriePage);
  }, [isMessageriePage]);

  const effectiveCollapsed = isMessageriePage && collapsed;

  // Synchronise data-tabbar-collapsed pour faire descendre la barre de réponse rapide sur /messagerie.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.tabbarCollapsed = effectiveCollapsed ? 'true' : 'false';
    return () => {
      delete document.documentElement.dataset.tabbarCollapsed;
    };
  }, [effectiveCollapsed]);

  useEffect(() => {
    setHiddenByOverlay(overlayStack.getSnapshot().hidesTabbar);
    return overlayStack.subscribe((snapshot) => {
      setHiddenByOverlay(snapshot.hidesTabbar);
    });
  }, []);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ hide?: boolean }>).detail;
      if (typeof detail?.hide === 'boolean') {
        setHiddenByEvent(detail.hide);
      }
    };
    window.addEventListener('lkdv-toggle-bottom-bar', handler);
    return () => window.removeEventListener('lkdv-toggle-bottom-bar', handler);
  }, []);

  const hubTriggerRef = useRef<HTMLElement | null>(null);
  const drawerWasOpen = useRef(false);
  useEffect(() => {
    const HUB_TRIGGER = 'nav[aria-label="Navigation principale"] a[href="/hub"]';
    const restoreTriggerFocus = (recorded: HTMLElement | null) => {
      const trigger =
        (recorded && recorded.isConnected ? recorded : null) ??
        document.querySelector<HTMLElement>(HUB_TRIGGER);
      if (!trigger) return;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!trigger.isConnected) return;
          trigger.focus();
        });
      });
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const hubTrigger = target?.closest?.<HTMLElement>(HUB_TRIGGER) ?? null;
      if (hubTrigger) hubTriggerRef.current = hubTrigger;
    };
    const onSwitcherState = (event: Event) => {
      const open = (event as CustomEvent<{ open: boolean }>).detail?.open ?? false;
      if (drawerWasOpen.current && !open) {
        restoreTriggerFocus(hubTriggerRef.current);
        hubTriggerRef.current = null;
      }
      drawerWasOpen.current = open;
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('hub:switcher-state', onSwitcherState);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('hub:switcher-state', onSwitcherState);
    };
  }, []);

  const warmFreedom = useCallback(() => {
    try {
      router.prefetch('/communaute/reels');
    } catch {}
    void warmFreedomReels().catch(() => {});
  }, [router]);

  useEffect(() => {
    if (sessionPrefetched) return;
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleHandle: number | null = null;
    let delayTimer: number | null = null;
    const staggerTimers: number[] = [];
    const warmIfAllowed = () => {
      if (sessionPrefetched) return;
      const policy = evaluateCurrentPrefetchPolicy();
      if (policy.allow) {
        sessionPrefetched = true;
        const targets = DESTINATIONS.filter((dest) => dest.href !== pathname);
        targets.forEach((dest, idx) => {
          const id = window.setTimeout(() => {
            try {
              router.prefetch(dest.href);
            } catch {}
          }, idx * 120);
          staggerTimers.push(id);
        });
      }
      if (policy.allowData) {
        staggerTimers.push(window.setTimeout(() => warmFreedom(), 650));
      }
    };
    const scheduleWarm = () => {
      delayTimer = window.setTimeout(() => {
        if (w.requestIdleCallback) {
          idleHandle = w.requestIdleCallback(warmIfAllowed, { timeout: 1500 });
        } else {
          warmIfAllowed();
        }
      }, 1200);
    };
    if (document.readyState === 'complete') {
      scheduleWarm();
    } else {
      window.addEventListener('load', scheduleWarm, { once: true });
    }
    return () => {
      window.removeEventListener('load', scheduleWarm);
      if (delayTimer !== null) window.clearTimeout(delayTimer);
      if (idleHandle !== null && w.cancelIdleCallback) w.cancelIdleCallback(idleHandle);
      for (const id of staggerTimers) window.clearTimeout(id);
    };
  }, [warmFreedom, pathname, router]);

  const triggerHubSwitcher = useCallback(() => {
    void triggerNativeHaptic('medium');

    if (isHubSurfacePathname(pathname)) {
      window.dispatchEvent(new CustomEvent('hub:open-switcher'));
    } else {
      try {
        sessionStorage.setItem(HUB_SWITCHER_AUTOPEN_KEY, '1');
      } catch {}
      router.push('/hub');
    }
  }, [pathname, router]);

  const handlePointerDown = (destId: DestinationId) => {
    if (destId === 'community') warmFreedom();
    if (destId === 'adventures') {
      longPressFiredRef.current = false;
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = setTimeout(() => {
        longPressFiredRef.current = true;
        triggerHubSwitcher();
      }, 500);
    }
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleTabClick = (destId: DestinationId, href: string, e: React.MouseEvent) => {
    clearLongPress();
    if (destId === 'adventures' && longPressFiredRef.current) {
      e.preventDefault();
      longPressFiredRef.current = false;
      return;
    }

    if (destId === 'community') {
      const now = Date.now();
      const diff = now - lastCommunityClickRef.current;
      lastCommunityClickRef.current = now;
      if (diff > 0 && diff < 450) {
        e.preventDefault();
        lastCommunityClickRef.current = 0;
        void triggerNativeHaptic('selection');
        router.push('/communaute/reels');
        return;
      }
    }

    if (activeId === destId) {
      if (pathname === href) {
        e.preventDefault();
      }
      void triggerNativeHaptic('selection');
      window.dispatchEvent(
        new CustomEvent('lkdv:tab-reselect', { detail: { id: destId, href } }),
      );
      return;
    }

    setOptimisticId(destId === routeActiveId ? null : destId);
    void triggerNativeHaptic('selection');
  };

  if (
    hiddenByOverlay ||
    hiddenByEvent ||
    pathname === '/kit-studio' ||
    pathname?.startsWith('/kit-studio/') ||
    (typeof document !== 'undefined' &&
      (document.documentElement.hasAttribute('data-native-glass-nav') ||
        document.documentElement.getAttribute('data-kit-studio-open') === 'true' ||
        document.body.getAttribute('data-kit-studio-open') === 'true'))
  ) {
    return null;
  }

  return (
    <>
      <BottomNavReservation hasUpperExtension={false} hasDayPlateau={false} />
      <nav
        ref={navRef}
        className={`lkdv-floating-tabbar${effectiveCollapsed ? ' is-collapsed' : ''}`}
        aria-label="Navigation principale"
      >
        {isMessageriePage && effectiveCollapsed ? (
          <button
            type="button"
            className="lkdv-floating-tabbar-orb"
            aria-label="Ouvrir la barre de navigation"
            aria-expanded={false}
            onClick={() => {
              void triggerNativeHaptic('selection');
              setCollapsed(false);
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="17" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>
        ) : null}

        {isMessageriePage && !effectiveCollapsed ? (
          <button
            type="button"
            className="lkdv-floating-collapse-btn"
            aria-label="Replier la barre de navigation"
            title="Replier la barre"
            onClick={(e) => {
              e.stopPropagation();
              void triggerNativeHaptic('selection');
              setCollapsed(true);
            }}
          >
            <X size={18} strokeWidth={2.4} aria-hidden="true" />
          </button>
        ) : null}

        <div
          className="lkdv-floating-tabbar-surface"
          aria-hidden={effectiveCollapsed ? true : undefined}
        >
          <div className="lkdv-floating-tabbar-track">
            <span
              className="lkdv-floating-lens"
              aria-hidden="true"
              style={{ transform: `translateX(${activeIndex * 100}%)` }}
            />
            {DESTINATIONS.map((destination) => {
              const active = activeId === destination.id;
              return (
                <div key={destination.id} className="lkdv-floating-tab-slot">
                  <Link
                    href={destination.href}
                    prefetch={false}
                    aria-label={
                      destination.id === 'community'
                        ? `${destination.ariaLabel} (double-clic pour Freedom)`
                        : destination.id === 'adventures'
                          ? `${destination.ariaLabel} (maintien pour changer d'aventure)`
                          : destination.ariaLabel
                    }
                    aria-current={active ? 'page' : undefined}
                    data-discover={`tab-${destination.id}`}
                    className={`lkdv-floating-tab${active ? ' is-active' : ''}`}
                    tabIndex={effectiveCollapsed ? -1 : undefined}
                    onPointerEnter={() => {
                      if (!active) {
                        try {
                          router.prefetch(destination.href);
                        } catch {}
                      }
                    }}
                    onPointerDown={() => {
                      if (!active) {
                        try {
                          router.prefetch(destination.href);
                        } catch {}
                      }
                      handlePointerDown(destination.id);
                    }}
                    onPointerUp={clearLongPress}
                    onPointerLeave={clearLongPress}
                    onContextMenu={(e) => {
                      if (destination.id === 'adventures') {
                        e.preventDefault();
                        triggerHubSwitcher();
                      }
                    }}
                    onClick={(e) => handleTabClick(destination.id, destination.href, e)}
                  >
                    <span className="lkdv-floating-tab-icon" aria-hidden="true">
                      <Icon
                        name={TAB_ICON[destination.id]}
                        size={ICON_SIZE}
                        strokeWidth={active ? 2.25 : 1.75}
                      />
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}

export default FloatingLiquidTabBar;
