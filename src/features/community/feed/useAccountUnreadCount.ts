'use client';

import { useEffect, useState } from 'react';

const UNREAD_TTL_MS = 15_000;
const unreadCache = new Map<string, { value: number; at: number }>();
const unreadInFlight = new Map<string, Promise<number | null>>();

function fetchUnreadDeduped(userId: string): Promise<number | null> {
  const cached = unreadCache.get(userId);
  if (cached && Date.now() - cached.at < UNREAD_TTL_MS) {
    return Promise.resolve(cached.value);
  }
  const existing = unreadInFlight.get(userId);
  if (existing) return existing;
  const req = fetch('/api/compte/compte/notifications', { cache: 'no-store' })
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      const val = typeof data?.unread === 'number' ? data.unread : null;
      if (val !== null) unreadCache.set(userId, { value: val, at: Date.now() });
      return val;
    })
    .catch(() => null)
    .finally(() => {
      unreadInFlight.delete(userId);
    });
  unreadInFlight.set(userId, req);
  return req;
}

/** Compteur de notifications non lues du Compte, pour le badge de la cloche. */
export function useAccountUnreadCount(userId?: string): number {
  const [unread, setUnread] = useState<number>(() => (userId ? unreadCache.get(userId)?.value ?? 0 : 0));

  useEffect(() => {
    let cancelled = false;
    if (!userId) {
      setUnread(0);
      return;
    }
    void fetchUnreadDeduped(userId).then((val) => {
      if (!cancelled && typeof val === 'number') setUnread(val);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return unread;
}

export default useAccountUnreadCount;
