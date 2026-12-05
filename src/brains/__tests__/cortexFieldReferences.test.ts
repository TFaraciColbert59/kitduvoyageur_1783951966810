import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { POST } from '@/app/api/cortex/evaluate/route';

const evaluate = (input: Record<string, unknown>) => POST(new NextRequest(
  'http://localhost/api/cortex/evaluate',
  { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) },
));

describe('Références terrain historiques du Cortex', () => {
  it('renvoie des sources limitées au sujet demandé sans les injecter dans le verdict', async () => {
    const input = {
      trigger: 'trip_check', surface: 'compas',
      context: { weather: { valleyTempC: 6, valleyElevationM: 600, targetElevationM: 2500, windKmh: 55, stormExpectedAfterHour: 14 } },
    };
    const baseline = await (await evaluate(input)).json();
    const res = await evaluate({ ...input, fieldReferenceTopics: ['rail_access', 'rail_access', 'gear_compatibility'] });
    const output = await res.json();
    expect(res.status).toBe(200);
    expect(baseline).not.toHaveProperty('fieldReferences');
    expect(output.abstainRecommended).toBe(baseline.abstainRecommended);
    expect(output.proposals.map(({ priority, headline }: { priority: string; headline: string }) => ({ priority, headline })))
      .toEqual(baseline.proposals.map(({ priority, headline }: { priority: string; headline: string }) => ({ priority, headline })));
    expect(output.fieldReferences).toEqual([expect.objectContaining({
      topic: 'rail_access',
      status: 'historical_reference',
      currentConditionsVerified: false,
      publisher: 'Défenseur des droits',
    })]);
  });

  it('ne fournit pas de fiches historiques pendant la navigation', async () => {
    const res = await evaluate({ trigger: 'live_gps', surface: 'compas', fieldReferenceTopics: ['sea_kayak'] });
    expect(res.status).toBe(200);
    expect((await res.json()).fieldReferences).toEqual([]);
  });

  it('cible Kit Studio seulement sur le contrôle de matériel', async () => {
    const res = await evaluate({ trigger: 'gear_check', surface: 'kit_studio', fieldReferenceTopics: ['gear_compatibility', 'trail_detour'] });
    expect(res.status).toBe(200);
    expect((await res.json()).fieldReferences.map((x: { topic: string }) => x.topic)).toEqual(['gear_compatibility']);
  });

  it('rejette une URL ou un identifiant externe de l’appelant', async () => {
    const res = await evaluate({ trigger: 'trip_plan', surface: 'compas', fieldReferenceTopics: ['https://example.test/'] });
    expect(res.status).toBe(400);
  });
});
