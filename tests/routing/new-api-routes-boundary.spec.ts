// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
}));

vi.mock('@/lib/api/requireUser', () => ({ requireUser: mocks.requireUser }));

import { GET as getSecureDocument } from '@/app/api/documents/secure/route';
import { POST as postTrailTelemetry } from '@/app/api/trail-intelligence/telemetry/route';
import { GET as getTrailReports } from '@/app/api/trail-intelligence/reports/route';
import { generateSignedDocumentUrl } from '@/features/affiliation/engine/affiliateEngine';
import {
  RouteExportButtons,
  extractGeoCoords,
} from '@/features/explorer-v2/sheet/SpecializedModePanels';

const ORIGINAL_DOC_SECRET = process.env.DOC_SIGNING_SECRET;
const ORIGINAL_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

describe('Boundary tests — nouvelles routes API Task 6', () => {
  beforeEach(() => {
    mocks.requireUser.mockReset();
    mocks.requireUser.mockResolvedValue({
      ok: true,
      user: { id: 'user-1', email: 'test@lkdv.fr' },
      supabase: {},
    });
    process.env.DOC_SIGNING_SECRET = 'test-doc-signing-secret-0123456789';
  });

  afterEach(() => {
    if (ORIGINAL_DOC_SECRET === undefined) delete process.env.DOC_SIGNING_SECRET;
    else process.env.DOC_SIGNING_SECRET = ORIGINAL_DOC_SECRET;
    if (ORIGINAL_SERVICE_KEY === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = ORIGINAL_SERVICE_KEY;
    vi.restoreAllMocks();
  });

  describe('GET /api/documents/secure', () => {
    it('rejette en 403 une requête sans signature, altérée ou expirée', async () => {
      const missingRes = await getSecureDocument(
        new NextRequest('http://localhost/api/documents/secure'),
      );
      expect(missingRes.status).toBe(403);
      expect(missingRes.headers.get('cache-control')).toBe('no-store');

      const invalidRes = await getSecureDocument(
        new NextRequest('http://localhost/api/documents/secure?file=docs/a.pdf&expires=9999999999&sig=bad'),
      );
      expect(invalidRes.status).toBe(403);

      const expiredPath = generateSignedDocumentUrl('docs/a.pdf', -60);
      const expiredRes = await getSecureDocument(new NextRequest(`http://localhost${expiredPath}`));
      expect(expiredRes.status).toBe(403);
    });

    it('rejette en 400 une tentative de traversée de chemin (..) même signée', async () => {
      const traversalPath = generateSignedDocumentUrl('docs/../secret.pdf', 300);
      const res = await getSecureDocument(new NextRequest(`http://localhost${traversalPath}`));
      expect(res.status).toBe(400);
      expect(res.headers.get('cache-control')).toBe('no-store');
    });

    it('retourne 404 avec Cache-Control: no-store pour une signature valide sans stockage monté', async () => {
      const validPath = generateSignedDocumentUrl('docs/carnet-1.pdf', 300);
      const res = await getSecureDocument(new NextRequest(`http://localhost${validPath}`));
      expect(res.status).toBe(404);
      expect(res.headers.get('cache-control')).toBe('no-store');
    });
  });

  describe('POST /api/trail-intelligence/telemetry', () => {
    it('retourne 401 sans session authentifiée', async () => {
      mocks.requireUser.mockResolvedValue({
        ok: false,
        response: new Response(JSON.stringify({ error: 'Session requise.', code: 'unauthorized' }), {
          status: 401,
          headers: { 'Cache-Control': 'no-store' },
        }),
      });

      const res = await postTrailTelemetry(
        new NextRequest('http://localhost/api/trail-intelligence/telemetry', {
          method: 'POST',
          body: JSON.stringify({}),
        }),
      );
      expect(res.status).toBe(401);
    });

    it('retourne 400 sur JSON malformé ou payload invalide', async () => {
      const badJsonRes = await postTrailTelemetry(
        new NextRequest('http://localhost/api/trail-intelligence/telemetry', {
          method: 'POST',
          body: '{invalid-json',
        }),
      );
      expect(badJsonRes.status).toBe(400);

      const overlongRouteRes = await postTrailTelemetry(
        new NextRequest('http://localhost/api/trail-intelligence/telemetry', {
          method: 'POST',
          body: JSON.stringify({
            routeId: 'r'.repeat(201),
            anonymizedSessionId: 'sess-1',
            totalDistanceKm: 12,
            durationSeconds: 3600,
            averagePaceMinPerKm: 8,
            slowZonesCount: 1,
            gpsWeakPointsCount: 0,
          }),
        }),
      );
      expect(overlongRouteRes.status).toBe(400);
    });

    it('retourne 202 pour un échantillon valide (y compris allure lente en montagne)', async () => {
      const res = await postTrailTelemetry(
        new NextRequest('http://localhost/api/trail-intelligence/telemetry', {
          method: 'POST',
          body: JSON.stringify({
            routeId: 'gr20-nord',
            anonymizedSessionId: 'anon-hash-1',
            totalDistanceKm: 18.4,
            durationSeconds: 28800,
            averagePaceMinPerKm: 450,
            elevationGainM: 1650,
            slowZonesCount: 3,
            gpsWeakPointsCount: 2,
          }),
        }),
      );
      expect(res.status).toBe(202);
      const body = await res.json();
      expect(body).toEqual({ ok: true, accepted: true, routeId: 'gr20-nord' });
    });
  });

  describe('GET /api/trail-intelligence/reports', () => {
    it('retourne 400 si routeId est absent, vide ou > 200 caractères', async () => {
      const missingRes = await getTrailReports(
        new NextRequest('http://localhost/api/trail-intelligence/reports'),
      );
      expect(missingRes.status).toBe(400);

      const blankRes = await getTrailReports(
        new NextRequest('http://localhost/api/trail-intelligence/reports?routeId=%20%20%20'),
      );
      expect(blankRes.status).toBe(400);

      const longRes = await getTrailReports(
        new NextRequest(`http://localhost/api/trail-intelligence/reports?routeId=${'a'.repeat(201)}`),
      );
      expect(longRes.status).toBe(400);
    });

    it('retourne 200 avec { reports: [] } pour un routeId valide', async () => {
      const res = await getTrailReports(
        new NextRequest('http://localhost/api/trail-intelligence/reports?routeId=route-123'),
      );
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')).toBe('private, no-store');
      expect(await res.json()).toEqual({ reports: [] });
    });
  });
});

describe('RouteExportButtons & extractGeoCoords — garde OSM relation ID', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('extractGeoCoords extrait LineString, MultiLineString, Feature et FeatureCollection', () => {
    const coords = extractGeoCoords({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: [
              [6.86, 45.92, 1035],
              [6.87, 45.93, 1200],
            ],
          },
        },
        {
          type: 'Feature',
          geometry: {
            type: 'MultiLineString',
            coordinates: [[[6.88, 45.94]]],
          },
        },
      ],
    });
    expect(coords).toEqual([
      { lat: 45.92, lng: 6.86, altitudeM: 1035 },
      { lat: 45.93, lng: 6.87, altitudeM: 1200 },
      { lat: 45.94, lng: 6.88 },
    ]);
  });

  it('ne requête jamais /api/explorer/v2/routes/<osmId>/geometry pour un routeId osm:relation:*', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    render(
      React.createElement(RouteExportButtons, {
        routeId: 'osm:relation:998877',
        routeName: 'Tour du Mont-Blanc',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Exporter en GPX' }));

    await waitFor(() => {
      expect(screen.getByText('Export impossible')).toBeTruthy();
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('exporte un GPX depuis geojson fourni et diffère URL.revokeObjectURL via setTimeout', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:lkdv-test');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout');

    render(
      React.createElement(RouteExportButtons, {
        routeId: 'osm:relation:998877',
        routeName: 'Col de Balme',
        geojson: {
          type: 'LineString',
          coordinates: [
            [6.96, 46.02, 1450],
            [6.97, 46.03, 2191],
          ],
        },
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Exporter en GPX' }));

    await waitFor(() => {
      expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).not.toHaveBeenCalled();
    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 1000);
  });
});
