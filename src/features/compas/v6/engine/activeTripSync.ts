'use client';

/**
 * Shared client source of truth for `activeTripId` across
 * `/explorer?compas=1`, `TripsSwitcherDrawer`, `CompasFieldCockpitCard`, and `/hub`.
 */

export const SHARED_ACTIVE_TRIP_ID_KEY = 'lkdv.compas.v6.active_trip_id';
export const ACTIVE_TRIP_SYNC_EVENT = 'lkdv:active-trip-changed';

export function getSharedActiveTripId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SHARED_ACTIVE_TRIP_ID_KEY);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function setSharedActiveTripId(tripId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = tripId && tripId.trim() ? tripId.trim() : null;
    if (normalized) {
      window.localStorage.setItem(SHARED_ACTIVE_TRIP_ID_KEY, normalized);
    } else {
      window.localStorage.removeItem(SHARED_ACTIVE_TRIP_ID_KEY);
    }
    window.dispatchEvent(
      new CustomEvent<{ tripId: string | null }>(ACTIVE_TRIP_SYNC_EVENT, {
        detail: { tripId: normalized },
      })
    );
  } catch {
    /* ignore storage failures */
  }
}

export function subscribeSharedActiveTripId(
  onChange: (tripId: string | null) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const onCustom = (event: Event) => {
    const detail = (event as CustomEvent<{ tripId?: string | null }>).detail;
    onChange(detail?.tripId ?? null);
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === SHARED_ACTIVE_TRIP_ID_KEY) {
      onChange(event.newValue && event.newValue.trim() ? event.newValue.trim() : null);
    }
  };
  window.addEventListener(ACTIVE_TRIP_SYNC_EVENT, onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(ACTIVE_TRIP_SYNC_EVENT, onCustom);
    window.removeEventListener('storage', onStorage);
  };
}
