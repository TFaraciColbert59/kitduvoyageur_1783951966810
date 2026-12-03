import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  evaluateCurrentPrefetchPolicy,
  evaluatePrefetchPolicy,
  type ConnectionLike,
} from '@/lib/perf/networkPrefs';
import { getLikelyPrefetchRoute } from '@/lib/perf/prefetchCandidates';

const connection = (overrides: ConnectionLike): ConnectionLike => ({ ...overrides });

describe('evaluateCurrentPrefetchPolicy — WebKit / offline / NetworkInformation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('navigator.connection absent et en ligne (Safari/iOS, Firefox) ⇒ prefetch léger de routes uniquement', () => {
    vi.stubGlobal('navigator', { onLine: true, connection: undefined });
    expect(evaluateCurrentPrefetchPolicy()).toEqual({
      allow: true,
      allowData: false,
      reason: 'webkit-light-prefetch',
    });
  });

  it('navigator.onLine === false sans navigator.connection ⇒ tout est coupé (offline)', () => {
    vi.stubGlobal('navigator', { onLine: false, connection: undefined });
    expect(evaluateCurrentPrefetchPolicy()).toEqual({
      allow: false,
      allowData: false,
      reason: 'offline',
    });
  });

  it('navigator.onLine === false même avec connection 4g ⇒ tout est coupé (offline)', () => {
    vi.stubGlobal('navigator', { onLine: false, connection: { effectiveType: '4g' } });
    expect(evaluateCurrentPrefetchPolicy()).toEqual({
      allow: false,
      allowData: false,
      reason: 'offline',
    });
  });

  it('saveData: true ⇒ aucun prefetch (routes ni données)', () => {
    vi.stubGlobal('navigator', {
      onLine: true,
      connection: connection({ saveData: true, effectiveType: '4g' }),
    });
    expect(evaluateCurrentPrefetchPolicy()).toMatchObject({
      allow: false,
      allowData: false,
      reason: 'save-data',
    });
  });

  it('effectiveType: 2g / slow-2g ⇒ aucun prefetch', () => {
    for (const effectiveType of ['2g', 'slow-2g']) {
      vi.stubGlobal('navigator', {
        onLine: true,
        connection: connection({ effectiveType }),
      });
      expect(evaluateCurrentPrefetchPolicy()).toMatchObject({
        allow: false,
        allowData: false,
        reason: 'slow-network',
      });
    }
  });

  it('effectiveType: 3g ⇒ routes autorisées, données refusées', () => {
    vi.stubGlobal('navigator', {
      onLine: true,
      connection: connection({ effectiveType: '3g' }),
    });
    expect(evaluateCurrentPrefetchPolicy()).toEqual({
      allow: true,
      allowData: false,
      reason: 'reduced-data',
    });
  });

  it('effectiveType: 4g et en ligne ⇒ prefetch complet', () => {
    vi.stubGlobal('navigator', {
      onLine: true,
      connection: connection({ effectiveType: '4g' }),
    });
    expect(evaluateCurrentPrefetchPolicy()).toEqual({
      allow: true,
      allowData: true,
      reason: 'ok',
    });
  });

  it('evaluatePrefetchPolicy reste pur sur saveData et 2g', () => {
    expect(evaluatePrefetchPolicy(connection({ saveData: true }))).toMatchObject({
      allow: false,
      allowData: false,
    });
    expect(evaluatePrefetchPolicy(connection({ effectiveType: '2g' }))).toMatchObject({
      allow: false,
      allowData: false,
    });
  });
});

describe('getLikelyPrefetchRoute — couverture des 5 onglets racine', () => {
  it('couvre /communaute et /messagerie avec une route cible non-nulle', () => {
    expect(getLikelyPrefetchRoute('/communaute')).toBe('/explorer');
    expect(getLikelyPrefetchRoute('/messagerie')).toBe('/communaute');
  });

  it('couvre tous les onglets racine et gère null', () => {
    for (const root of ['/explorer', '/hub', '/communaute', '/messagerie', '/compte']) {
      const target = getLikelyPrefetchRoute(root);
      expect(target).toBeTruthy();
      expect(target).not.toBe(root);
    }
    expect(getLikelyPrefetchRoute(null)).toBeNull();
  });
});
