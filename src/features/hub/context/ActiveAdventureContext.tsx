'use client';

import React, { createContext, useContext, useState, useTransition, useCallback, useEffect, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { useActiveTrip } from '@/features/trips/context/ActiveTripContext';

function shouldAutoLoadAdventures(pathname: string | null): boolean {
  if (!pathname || pathname === '/') return true;
  return (
    pathname.startsWith('/hub') ||
    pathname.startsWith('/compas') ||
    pathname.startsWith('/voyages') ||
    pathname.startsWith('/kit-studio') ||
    pathname.startsWith('/recette-hub')
  );
}
import { useAuth } from '@/contexts/AuthContext';
import type { HubUserTripLite } from '../server/getHubAdventureData';
import type { ActiveAdventureData } from './adventureSchema';
import { setActiveAdventureAction, clearActiveAdventureAction } from './activeAdventureServer';
import {
  adventureKey,
  groupAdventures,
  type AdventureEntry,
  type AdventureGroups,
  type GroupLite,
  type PossessionSummary,
} from './adventureLists';
import {
  suggestActiveAdventure,
  type AdventureSuggestion,
} from '../engine/suggestAdventure';
import {
  getSharedActiveTripId,
  setSharedActiveTripId,
  subscribeSharedActiveTripId,
} from '@/features/compas/v6/engine/activeTripSync';

/**
 * H2.2 — Contexte d'aventure active du hub (généralisation d'ActiveTripContext).
 * Sorties, groupes et compteurs proviennent de /api/hub/adventures.
 * Le cache est isolé par utilisateur. Mémoire de section par aventure :
 * le hub réinitialise sur la bonne dernière section et survit au rechargement.
 */

export interface ActiveAdventureContextValue {
  activeAdventure: ActiveAdventureData | null;
  setActiveAdventure: (adventure: ActiveAdventureData) => Promise<boolean>;
  /** Active par clé stable (`possession`, `sortie:slug`, `collectif:kind:id`). */
  setActiveAdventureByKey: (key: string) => Promise<boolean>;
  clearActiveAdventure: () => Promise<boolean>;
  isCurrentAdventure: (key: string) => boolean;
  isPending: boolean;
  /** Listes groupées par nature, issues des affiliations de la session. */
  groups: AdventureGroups;
  reloadAdventures: () => Promise<void>;
  /** Suggestion IA déterministe (jamais restrictive — §H5). */
  suggestion: AdventureSuggestion | null;
  /** Mémoire de section par aventure (clé stable → sectionId). */
  getLastSection: (key: string) => string | null;
  /** Mémoire horodatée de section par aventure (clé stable → record). */
  getLastSectionRecord: (key: string) => LastSectionRecord | null;
  setLastSection: (key: string, sectionId: string) => void;
}

export interface LastSectionRecord {
  sectionId: string;
  timestamp: number;
}

export const SECTION_RESUME_MAX_AGE_MS = 86_400_000; // 24 hours (24 * 60 * 60 * 1000 ms)

const ACTIVE_KEY = 'lkdv_active_adventure';
const LAST_SECTION_KEY = 'lkdv_adventure_last_section';
const ADVENTURES_CACHE_KEY = 'lkdv_hub_adventures_cache';

export function adventureStorageKey(base: string, userId: string | null): string | null {
  return userId ? `${base}:${userId}` : null;
}

const ActiveAdventureContext = createContext<ActiveAdventureContextValue | undefined>(undefined);

export interface ActiveAdventureProviderProps {
  initialAdventure?: ActiveAdventureData | null;
  children: React.ReactNode;
}

interface AdventuresCache {
  trips: Pick<HubUserTripLite, 'id' | 'slug' | 'title' | 'status' | 'primary_activity' | 'start_date'>[];
  groups: GroupLite[];
  possession: PossessionSummary;
  pendingInvites: number;
}

const EMPTY_CACHE: AdventuresCache = {
  trips: [],
  groups: [],
  possession: { itemsCount: 0, loansCount: 0, alertsCount: 0 },
  pendingInvites: 0,
};

export function readLastSectionsRaw(storageKey: string): Record<string, LastSectionRecord> {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, LastSectionRecord> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string') {
        // Legacy record: missing timestamp -> assigned 0 so treated as expired (>= 24h)
        result[k] = { sectionId: v, timestamp: 0 };
      } else if (
        v &&
        typeof v === 'object' &&
        'sectionId' in v &&
        typeof (v as { sectionId: unknown }).sectionId === 'string'
      ) {
        const item = v as { sectionId: string; timestamp?: unknown };
        result[k] = {
          sectionId: item.sectionId,
          timestamp: typeof item.timestamp === 'number' ? item.timestamp : 0,
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

function keyOf(data: ActiveAdventureData): string {
  const entry = dataToEntry(data);
  return adventureKey(entry);
}

/** Convertit une aventure persistée en entrée de liste (recherche par clé). */
function dataToEntry(data: ActiveAdventureData): AdventureEntry {
  switch (data.nature) {
    case 'possession':
      return { nature: 'possession', itemsCount: 0, loansCount: 0, alertsCount: 0 };
    case 'sortie':
      return { nature: 'sortie', id: data.id, slug: data.slug, title: data.title };
    case 'collectif':
      return { nature: 'collectif', id: data.id, title: data.title, membersCount: 0, subtitle: '', linkedTripSlug: null };
  }
}

export function ActiveAdventureProvider({ initialAdventure = null, children }: ActiveAdventureProviderProps) {
  const { user, loading } = useAuth();
  const userId = loading ? null : user?.id ?? null;
  return <ActiveAdventureProviderForUser userId={userId} initialAdventure={initialAdventure}>{children}</ActiveAdventureProviderForUser>;
}

function ActiveAdventureProviderForUser({ userId, initialAdventure, children }: ActiveAdventureProviderProps & { userId: string | null }) {
  const pathname = usePathname();
  const { userTrips, reloadUserTrips } = useActiveTrip();
  const [trackedUserId, setTrackedUserId] = useState<string | null>(userId);
  const [activeAdventure, setActiveAdventureState] = useState<ActiveAdventureData | null>(null);
  const [cache, setCache] = useState<AdventuresCache>(EMPTY_CACHE);
  const [isPending, startTransition] = useTransition();
  const mountedRef = React.useRef(true);
  const initialSelectionResolved = React.useRef(false);
  const userChoseRef = React.useRef(false);
  const inFlightReloadRef = React.useRef<{ userId: string; epoch: number; promise: Promise<void> } | null>(null);
  const activeAdventureRef = React.useRef<ActiveAdventureData | null>(null);
  const ownerEpochRef = React.useRef(0);
  const prevUserIdRef = React.useRef<string | null>(userId);
  if (prevUserIdRef.current !== userId) {
    prevUserIdRef.current = userId;
    ownerEpochRef.current += 1;
    initialSelectionResolved.current = false;
    userChoseRef.current = false;
    inFlightReloadRef.current = null;
    activeAdventureRef.current = null;
  }
  if (trackedUserId !== userId) {
    setTrackedUserId(userId);
    setActiveAdventureState(null);
    setCache(EMPTY_CACHE);
  }
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);
  const activeKey = adventureStorageKey(ACTIVE_KEY, userId);
  const cacheKey = adventureStorageKey(ADVENTURES_CACHE_KEY, userId);
  const sectionsKey = adventureStorageKey(LAST_SECTION_KEY, userId);

  // Restauration au montage (le hub s'ouvre sur l'aventure, jamais une liste d'abord).
  // La validation (zod) est chargée à la demande : elle sort du JS initial de la mise en page racine.
  // `userChoseRef` empêche la valeur stockée d'écraser un choix fait pendant le chargement.
  useEffect(() => {
    if (!activeKey) return;
    let cancelled = false;
    (async () => {
      try {
        const stored = localStorage.getItem(activeKey);
        if (stored === null) return;
        const { parseStoredAdventure } = await import('./adventureSchema');
        const parsed = parseStoredAdventure(stored);
        const sharedId = getSharedActiveTripId();
        if (parsed && parsed.nature === 'sortie' && sharedId && parsed.id !== sharedId) {
          return;
        }
        if (parsed && !cancelled && !userChoseRef.current) setActiveAdventureState(parsed);
      } catch {
        /* stockage indisponible */
      }
    })();
    return () => { cancelled = true; };
  }, [activeKey]);

  const reloadAdventures = useCallback(async (): Promise<void> => {
    if (!userId || !cacheKey || !mountedRef.current) return;
    const epoch = ownerEpochRef.current;
    if (inFlightReloadRef.current?.userId === userId && inFlightReloadRef.current?.epoch === epoch) {
      return inFlightReloadRef.current.promise;
    }
    const run = (async () => {
      const tripsReload = reloadUserTrips();
      const hubReload = (async () => {
        try {
          const res = await fetch('/api/hub/adventures?view=list', { cache: 'no-store' });
          if (!res.ok) throw new Error('Adventures unavailable');
          const data = await res.json();
          if (data?.error || data?.tripsUnavailable) throw new Error('Adventures unavailable');
          if (!mountedRef.current || ownerEpochRef.current !== epoch) return;
          const next: AdventuresCache = {
            trips: Array.isArray(data?.trips) ? data.trips : [],
            groups: Array.isArray(data?.groups) ? data.groups : [],
            possession: {
              itemsCount: Number(data?.possession?.items ?? 0),
              loansCount: Number(data?.possession?.loans ?? 0),
              alertsCount: Number(data?.possession?.alerts ?? 0),
            },
            pendingInvites: Number(data?.pendingInvites ?? 0),
          };
          setCache(next);
          if (!initialSelectionResolved.current && initialAdventure?.nature === 'collectif' && next.groups.some((group) => group.id === initialAdventure.id)) {
            setActiveAdventureState((current) => current ?? initialAdventure);
          } else if (!initialSelectionResolved.current && initialAdventure?.nature === 'possession') {
            setActiveAdventureState((current) => current ?? initialAdventure);
          }
          if (initialAdventure?.nature !== 'sortie') initialSelectionResolved.current = true;
          try {
            localStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), ...next }));
          } catch {
            /* stockage indisponible */
          }
        } catch {
          try {
            if (!mountedRef.current || ownerEpochRef.current !== epoch) return;
            const cached = localStorage.getItem(cacheKey);
            if (cached) {
              const parsed = JSON.parse(cached);
              setCache({
                trips: Array.isArray(parsed?.trips) ? parsed.trips : [],
                groups: Array.isArray(parsed?.groups) ? parsed.groups : [],
                possession: {
                  itemsCount: Number(parsed?.possession?.itemsCount ?? 0),
                  loansCount: Number(parsed?.possession?.loansCount ?? 0),
                  alertsCount: Number(parsed?.possession?.alertsCount ?? 0),
                },
                pendingInvites: Number(parsed?.pendingInvites ?? 0),
              });
            }
          } catch {
            /* ignoré */
          }
        }
      })();
      await Promise.all([tripsReload, hubReload]);
    })();
    const entry = { userId, epoch, promise: run };
    inFlightReloadRef.current = entry;
    try {
      await run;
    } finally {
      if (inFlightReloadRef.current === entry) inFlightReloadRef.current = null;
    }
  }, [userId, cacheKey, reloadUserTrips, initialAdventure]);

  useEffect(() => {
    if (!userId || initialSelectionResolved.current) return;
    const sharedId = getSharedActiveTripId();
    if (sharedId) {
      const fromCache = cache.trips.find((trip) => trip.id === sharedId);
      const fromUserTrips = userTrips.find((trip) => trip.id === sharedId);
      const match = fromCache ?? fromUserTrips;
      if (match) {
        const synced: ActiveAdventureData = {
          nature: 'sortie',
          id: match.id,
          slug: match.slug,
          title: match.title,
        };
        setActiveAdventureState(synced);
        if (activeKey) {
          try {
            localStorage.setItem(activeKey, JSON.stringify(synced));
          } catch {
            /* stockage indisponible */
          }
        }
        initialSelectionResolved.current = true;
        return;
      }
    }
    if (initialAdventure?.nature !== 'sortie') return;
    if (cache.trips.some((trip) => trip.id === initialAdventure.id) || userTrips.some((trip) => trip.id === initialAdventure.id)) {
      setActiveAdventureState((current) => current ?? initialAdventure);
      setSharedActiveTripId(initialAdventure.id);
      initialSelectionResolved.current = true;
    }
  }, [userId, userTrips, cache.trips, initialAdventure, activeKey]);

  // Synchronisation bidirectionnelle Compas -> Hub (si le voyage actif change ailleurs dans l'app)
  useEffect(() => {
    return subscribeSharedActiveTripId((nextTripId) => {
      if (!nextTripId || !mountedRef.current) return;
      if (activeAdventureRef.current?.nature === 'sortie' && activeAdventureRef.current.id === nextTripId) {
        return;
      }
      const match =
        cache.trips.find((trip) => trip.id === nextTripId) ??
        userTrips.find((trip) => trip.id === nextTripId);
      if (match) {
        const synced: ActiveAdventureData = {
          nature: 'sortie',
          id: match.id,
          slug: match.slug,
          title: match.title,
        };
        setActiveAdventureState(synced);
        if (activeKey) {
          try {
            localStorage.setItem(activeKey, JSON.stringify(synced));
          } catch {
            /* stockage indisponible */
          }
        }
      }
    });
  }, [cache.trips, userTrips, activeKey]);

  useEffect(() => {
    if (!shouldAutoLoadAdventures(pathname)) {
      if (cacheKey) {
        try {
          const cached = localStorage.getItem(cacheKey);
          if (cached) {
            const parsed = JSON.parse(cached);
            setCache({
              trips: Array.isArray(parsed?.trips) ? parsed.trips : [],
              groups: Array.isArray(parsed?.groups) ? parsed.groups : [],
              possession: {
                itemsCount: Number(parsed?.possession?.itemsCount ?? 0),
                loansCount: Number(parsed?.possession?.loansCount ?? 0),
                alertsCount: Number(parsed?.possession?.alertsCount ?? 0),
              },
              pendingInvites: Number(parsed?.pendingInvites ?? 0),
            });
          }
        } catch {}
      }
      return;
    }
    reloadAdventures();
  }, [reloadAdventures, pathname, cacheKey]);

  const groups: AdventureGroups = useMemo(
    () => groupAdventures(cache.trips, cache.groups, cache.possession),
    [cache],
  );

  // Suggestion IA déterministe (règles pures, mêmes entrées → même sortie).
  const suggestion: AdventureSuggestion | null = useMemo(
    () =>
      suggestActiveAdventure(
        {
          trips: cache.trips,
          groups: cache.groups.map((g) => ({ id: g.id, name: g.name, member_count: g.member_count })),
          possession: cache.possession,
          pendingInvites: cache.pendingInvites,
        },
        new Date(),
      ),
    [cache],
  );

  useEffect(() => {
    activeAdventureRef.current = activeAdventure;
  }, [activeAdventure]);

  const persist = useCallback(async (data: ActiveAdventureData | null): Promise<boolean> => {
    if (!activeKey || !mountedRef.current) return false;
    const epoch = ownerEpochRef.current;
    initialSelectionResolved.current = true;
    userChoseRef.current = true;
    const previous = activeAdventureRef.current;
    const applyLocal = (value: ActiveAdventureData | null) => {
      setActiveAdventureState(value);
      if (value?.nature === 'sortie') {
        setSharedActiveTripId(value.id);
      } else if (value === null) {
        setSharedActiveTripId(null);
      }
      try {
        if (value) localStorage.setItem(activeKey, JSON.stringify(value));
        else localStorage.removeItem(activeKey);
      } catch {
        /* stockage indisponible */
      }
    };
    applyLocal(data);
    // Robustesse (réseau / PWA) : l'action peut rejeter ou ne jamais répondre —
    // on résout toujours (jamais de hang), et en échec on annule l'optimisme
    // (état + localStorage reviennent à l'aventure précédente, cookie = serveur).
    return new Promise<boolean>((resolve) => {
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (!ok && mountedRef.current && ownerEpochRef.current === epoch) applyLocal(previous);
        resolve(ok);
      };
      const timer = setTimeout(() => done(false), 15000);
      startTransition(async () => {
        try {
          const res = data ? await setActiveAdventureAction(data) : await clearActiveAdventureAction();
          clearTimeout(timer);
          done(!!res?.success);
        } catch {
          clearTimeout(timer);
          done(false);
        }
      });
    });
  }, [activeKey]);

  const setActiveAdventure = useCallback(
    (data: ActiveAdventureData) => persist(data),
    [persist],
  );

  const allEntries: AdventureEntry[] = useMemo(
    () => [...groups.possession, ...groups.sorties, ...groups.collectifs],
    [groups],
  );

  const setActiveAdventureByKey = useCallback(
    async (key: string): Promise<boolean> => {
      const found = allEntries.find((e) => adventureKey(e) === key);
      if (!found) return false;
      if (found.nature === 'possession') return persist({ nature: 'possession' });
      if (found.nature === 'sortie')
        return persist({ nature: 'sortie', id: found.id, slug: found.slug, title: found.title });
      return persist({ nature: 'collectif', id: found.id, title: found.title });
    },
    [allEntries, persist],
  );

  const clearActiveAdventure = useCallback(() => persist(null), [persist]);

  const isCurrentAdventure = useCallback(
    (key: string) => (activeAdventure ? keyOf(activeAdventure) === key : false),
    [activeAdventure],
  );

  const getLastSectionRecord = useCallback((key: string): LastSectionRecord | null => {
    if (!sectionsKey) return null;
    try {
      return readLastSectionsRaw(sectionsKey)[key] ?? null;
    } catch {
      return null;
    }
  }, [sectionsKey]);

  const getLastSection = useCallback((key: string): string | null => {
    return getLastSectionRecord(key)?.sectionId ?? null;
  }, [getLastSectionRecord]);

  const setLastSection = useCallback((key: string, sectionId: string) => {
    if (!sectionsKey) return;
    try {
      const current = readLastSectionsRaw(sectionsKey);
      const updated: Record<string, LastSectionRecord> = {
        ...current,
        [key]: {
          sectionId,
          timestamp: Date.now(),
        },
      };
      localStorage.setItem(sectionsKey, JSON.stringify(updated));
    } catch {
      /* ignoré */
    }
  }, [sectionsKey]);

  const contextValue = useMemo<ActiveAdventureContextValue>(
    () => ({
      activeAdventure,
      setActiveAdventure,
      setActiveAdventureByKey,
      clearActiveAdventure,
      isCurrentAdventure,
      isPending,
      groups,
      reloadAdventures,
      suggestion,
      getLastSection,
      getLastSectionRecord,
      setLastSection,
    }),
    [
      activeAdventure,
      setActiveAdventure,
      setActiveAdventureByKey,
      clearActiveAdventure,
      isCurrentAdventure,
      isPending,
      groups,
      reloadAdventures,
      suggestion,
      getLastSection,
      getLastSectionRecord,
      setLastSection,
    ],
  );

  return (
    <ActiveAdventureContext.Provider value={contextValue}>
      {children}
    </ActiveAdventureContext.Provider>
  );
}

const fallbackGroups: AdventureGroups = {
  possession: [{ nature: 'possession', itemsCount: 0, loansCount: 0, alertsCount: 0 }],
  sorties: [],
  collectifs: [],
};

const fallbackActiveAdventureContext: ActiveAdventureContextValue = {
  activeAdventure: null,
  setActiveAdventure: async () => false,
  setActiveAdventureByKey: async () => false,
  clearActiveAdventure: async () => false,
  isCurrentAdventure: () => false,
  isPending: false,
  groups: fallbackGroups,
  reloadAdventures: async () => {},
  suggestion: null,
  getLastSection: () => null,
  getLastSectionRecord: () => null,
  setLastSection: () => {},
};

export function useActiveAdventure(): ActiveAdventureContextValue {
  const context = useContext(ActiveAdventureContext);
  if (!context) {
    return fallbackActiveAdventureContext;
  }
  return context;
}
