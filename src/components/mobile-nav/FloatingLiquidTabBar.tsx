'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import Icon from '@/components/ui/Icon';
import { warmFreedomReels } from '@/features/community/reels/freedomReelsService';
import { evaluateCurrentPrefetchPolicy } from '@/lib/perf/networkPrefs';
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

const BAR_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.85,
};

/**
 * Barre flottante Apple Liquid Glass (iOS 26/27).
 *
 * - Sur `/explorer` uniquement : repliable/dépliable en bouton hamburger Liquid Glass en bas à gauche
 *   pour dégager 100 % de la carte 3D (`layoutId` + ressort Framer Motion).
 * - Sur tout le reste de l'application : barre flottante classique fixe à 5 onglets (sans bouton de repli).
 * - Double-clic sur Communauté -> Freedom Reels ; appui long sur Hub -> sélecteur d'aventures.
 */
export function FloatingLiquidTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const activeId = getActiveDestinationId(pathname);
  const activeIndex = Math.max(
    0,
    DESTINATIONS.findIndex((d) => d.id === activeId)
  );
  const isExplorerPage = pathname === '/explorer' || Boolean(pathname?.startsWith('/explorer/'));

  const [hiddenByEvent, setHiddenByEvent] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const navRef = useRef<HTMLElement | null>(null);
  const lastCommunityClickRef = useRef<number>(0);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFiredRef = useRef<boolean>(false);

  // Hors /explorer : toujours dépliée (barre classique 5 onglets)
  useEffect(() => {
    if (!isExplorerPage) {
      setCollapsed(false);
    }
  }, [isExplorerPage]);

  const effectiveCollapsed = isExplorerPage && collapsed;

  // Synchronise l'attribut global uniquement lorsque la barre est repliée sur Explorer
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (effectiveCollapsed) {
      document.documentElement.dataset.tabbarCollapsed = 'true';
    } else {
      document.documentElement.dataset.tabbarCollapsed = 'false';
    }
    return () => {
      delete document.documentElement.dataset.tabbarCollapsed;
    };
  }, [effectiveCollapsed]);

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
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleHandle: number | null = null;
    let delayTimer: number | null = null;
    const staggerTimers: number[] = [];
    const warmIfAllowed = () => {
      const policy = evaluateCurrentPrefetchPolicy();
      if (policy.allow) {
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
    try {
      if ('vibrate' in navigator) navigator.vibrate(25);
    } catch {}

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

  const handleTabClick = (destId: DestinationId, e: React.MouseEvent) => {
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
        router.push('/communaute/reels');
        return;
      }
    }
  };

  if (
    hiddenByEvent ||
    pathname === '/kit-studio' ||
    pathname?.startsWith('/kit-studio/') ||
    (typeof document !== 'undefined' &&
      (document.documentElement.getAttribute('data-kit-studio-open') === 'true' ||
        document.body.getAttribute('data-kit-studio-open') === 'true'))
  ) {
    return null;
  }

  const renderTabTrack = (animateSlots: boolean) => (
    <div className="lkdv-floating-tabbar-track">
      <span
        className="lkdv-floating-lens"
        aria-hidden="true"
        style={{ transform: `translateX(${activeIndex * 100}%)` }}
      />
      {DESTINATIONS.map((destination, idx) => {
        const active = activeId === destination.id;
        const link = (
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
            onClick={(e) => handleTabClick(destination.id, e)}
          >
            <span className="lkdv-floating-tab-icon" aria-hidden="true">
              <Icon
                name={TAB_ICON[destination.id]}
                size={ICON_SIZE}
                strokeWidth={active ? 2.25 : 1.75}
              />
            </span>
          </Link>
        );

        if (!animateSlots) {
          return (
            <div key={destination.id} className="lkdv-floating-tab-slot">
              {link}
            </div>
          );
        }

        return (
          <motion.div
            key={destination.id}
            className="lkdv-floating-tab-slot"
            initial={reducedMotion ? false : { opacity: 0, x: -8, scale: 0.86 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={
              reducedMotion
                ? { duration: 0.05 }
                : {
                    type: 'spring',
                    stiffness: 460,
                    damping: 30,
                    delay: idx * 0.025,
                  }
            }
          >
            {link}
          </motion.div>
        );
      })}
    </div>
  );

  // Sur tout le reste de l'app (hors /explorer) : barre flottante classique 5 onglets, non repliable.
  if (!isExplorerPage) {
    return (
      <>
        <BottomNavReservation hasUpperExtension={false} hasDayPlateau={false} />
        <nav
          ref={navRef}
          className="lkdv-floating-tabbar"
          aria-label="Navigation principale"
        >
          <div
            className="lkdv-floating-tabbar-surface"
            data-dragging={dragging ? 'true' : undefined}
            onPointerDown={() => setDragging(true)}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
            onPointerLeave={() => setDragging(false)}
          >
            {renderTabTrack(false)}
          </div>
        </nav>
      </>
    );
  }

  return (
    <>
      <BottomNavReservation hasUpperExtension={false} hasDayPlateau={false} />
      <nav
        ref={navRef}
        className={`lkdv-floating-tabbar${effectiveCollapsed ? ' is-collapsed' : ''}`}
        aria-label="Navigation principale"
      >
        <AnimatePresence mode="wait" initial={false}>
          {effectiveCollapsed ? (
            <motion.button
              key="tabbar-hamburger"
              type="button"
              layoutId={reducedMotion ? undefined : 'lkdv-tabbar-morph'}
              className="lkdv-floating-tabbar-orb"
              aria-label="Ouvrir la barre de navigation"
              aria-expanded={false}
              onClick={() => setCollapsed(false)}
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0.85, scale: 0.82 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.84 }}
              whileHover={reducedMotion ? undefined : { scale: 1.05 }}
              whileTap={reducedMotion ? undefined : { scale: 0.9 }}
              transition={reducedMotion ? { duration: 0.08 } : BAR_SPRING}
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
                <motion.line
                  x1="4"
                  y1="7"
                  x2="20"
                  y2="7"
                  initial={reducedMotion ? false : { pathLength: 0.4, opacity: 0.5 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.line
                  x1="4"
                  y1="12"
                  x2="17"
                  y2="12"
                  initial={reducedMotion ? false : { pathLength: 0.4, opacity: 0.5 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.32, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.line
                  x1="4"
                  y1="17"
                  x2="20"
                  y2="17"
                  initial={reducedMotion ? false : { pathLength: 0.4, opacity: 0.5 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.34, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
            </motion.button>
          ) : (
            <motion.div
              key="tabbar-expanded"
              layoutId={reducedMotion ? undefined : 'lkdv-tabbar-morph'}
              className="lkdv-floating-tabbar-surface"
              data-dragging={dragging ? 'true' : undefined}
              onPointerDown={() => setDragging(true)}
              onPointerUp={() => setDragging(false)}
              onPointerCancel={() => setDragging(false)}
              onPointerLeave={() => setDragging(false)}
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0.75, scaleX: 0.35, scaleY: 0.92 }}
              animate={{ opacity: 1, scaleX: 1, scaleY: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scaleX: 0.3, scaleY: 0.9 }}
              style={{ transformOrigin: 'left center' }}
              transition={reducedMotion ? { duration: 0.08 } : BAR_SPRING}
            >
              <motion.button
                type="button"
                className="lkdv-floating-collapse-btn"
                aria-label="Replier la barre de navigation"
                title="Replier la barre"
                onClick={(e) => {
                  e.stopPropagation();
                  setCollapsed(true);
                }}
                whileTap={reducedMotion ? undefined : { scale: 0.88 }}
              >
                <X size={16} strokeWidth={2.4} aria-hidden="true" />
              </motion.button>

              {renderTabTrack(true)}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </>
  );
}

export default FloatingLiquidTabBar;
