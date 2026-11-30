import { describe, expect, it } from 'vitest';
import { LINUCB_DIM } from '../../brain/onlineLearner';
import {
  buildOutingFeedbackPayload,
  computeGearWearDeltaFromOuting,
  enrichCarnetPrefillWithCompasTrip,
} from '../outingToCompasFeedback';
import type { CompasV6Plan } from '../../types';

describe('outingToCompasFeedback — Chantier 2B boucle retour GPS → ADN & Kit', () => {
  it('computes deterministic gear wear points and maintenance hints', () => {
    const heavy = computeGearWearDeltaFromOuting({
      distanceKm: 22.5,
      elevGainM: 1250,
      sport: 'trail',
    });
    expect(heavy.heavyTerrain).toBe(true);
    expect(heavy.wearPoints).toBeGreaterThanOrEqual(30);
    expect(heavy.maintenanceHint).toContain('semelles');

    const light = computeGearWearDeltaFromOuting({
      distanceKm: 5,
      elevGainM: 120,
      sport: 'rando',
    });
    expect(light.heavyTerrain).toBe(false);
    expect(light.wearPoints).toBeLessThan(15);
  });

  it('builds a valid telemetry_calibrated payload aligned on LINUCB_DIM and active Compas trip', () => {
    const mockPlan = {
      tripId: '11111111-1111-4111-8111-111111111111',
      title: 'Traversée du Vercors',
      destination: 'Vercors',
      durationDays: 4,
      totalKitWeightG: 9400,
      kit: [{ id: 'k1' }, { id: 'k2' }],
    } as unknown as CompasV6Plan;

    const payload = buildOutingFeedbackPayload(
      {
        sessionId: '22222222-2222-4222-8222-222222222222',
        title: 'Ascension Grand Veymont',
        sport: 'rando',
        distanceKm: 14.6,
        movingS: 16200,
        elevGainM: 920,
        elevLossM: 420,
        maxAltitudeM: 2341,
        rpe: 6,
        locationLabel: 'Gresse-en-Vercors',
      },
      mockPlan
    );

    expect(payload).not.toBeNull();
    expect(payload!.tripId).toBe('11111111-1111-4111-8111-111111111111');
    expect(payload!.eventType).toBe('telemetry_calibrated');
    expect(payload!.contextVector).toHaveLength(LINUCB_DIM);
    expect(payload!.slopeBucket).toBe('up');
    expect(payload!.packKg).toBe(9.4);
    expect(payload!.outingMetrics.gearWearPoints).toBeGreaterThan(10);
  });

  it('ignores micro-outings under 200m or 60s and enriches Carnet draft with Compas trip', () => {
    expect(
      buildOutingFeedbackPayload({
        distanceKm: 0.05,
        movingS: 30,
        elevGainM: 0,
      })
    ).toBeNull();

    const enriched = enrichCarnetPrefillWithCompasTrip(
      { title: 'Sortie du jour', description: 'Superbe journée' },
      {
        tripId: '11111111-1111-4111-8111-111111111111',
        title: 'Laponie Boréale',
        destination: 'Laponie',
        durationDays: 4,
      } as unknown as CompasV6Plan
    );

    expect(enriched.compasTripId).toBe('11111111-1111-4111-8111-111111111111');
    expect(String(enriched.description)).toContain('Laponie Boréale');
  });
});
