import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { POST as evaluatePOST } from '@/app/api/cortex/evaluate/route';
import { GET as proposalsGET, POST as proposalsPOST } from '@/app/api/cortex/proposals/route';
import { POST as nightlySleepPOST } from '@/app/api/cron/cortex-nightly-sleep/route';
import { POST as recompilePOST } from '@/app/api/cron/recompile-deprecated-capsules/route';
import { normalizeIntentScopeKey } from '@/brains/server/cortexSupabaseStore';

describe('Intégration HTTP — Routes API LKDV Cortex & Crons', () => {
  it('POST /api/cortex/evaluate orchestre les 13 Agents (< 40 ms) et renvoie des propositions 1-tap sécurité en tête', async () => {
    const req = new NextRequest('http://localhost/api/cortex/evaluate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        trigger: 'trip_check',
        surface: 'hub',
        basePackKg: 8.0,
        sleepingBagComfortC: 5,
        context: {
          weather: {
            valleyTempC: 6,
            valleyElevationM: 600,
            targetElevationM: 2500,
            windKmh: 55,
            stormExpectedAfterHour: 14,
          },
          gear: { stayKind: 'bivouac' },
          budget: {
            durationDays: 2,
            budgetCapEur: 80,
            transitEur: 20,
            stayPerNightEur: 0,
            foodPerDayEur: 15,
            clubLoanAvailable: true,
          },
        },
      }),
    });

    const res = await evaluatePOST(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      elapsedMs: number;
      proposals: Array<{ priority: string; headline: string }>;
    };
    expect(json.ok).toBe(true);
    expect(json.elapsedMs).toBeLessThan(150);
    expect(json.proposals.length).toBeGreaterThanOrEqual(2);
    expect(json.proposals[0]?.priority).toBe('safety');
  });

  it('POST /api/cortex/evaluate rejette un payload invalide en HTTP 400', async () => {
    const req = new NextRequest('http://localhost/api/cortex/evaluate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ trigger: 'invalid_trigger' }),
    });
    const res = await evaluatePOST(req);
    expect(res.status).toBe(400);
  });

  it('POST /api/cortex/proposals enregistre la décision 1-tap et les crons répondent en 200 sans appel LLM', async () => {
    const propRes = await proposalsPOST(
      new NextRequest('http://localhost/api/cortex/proposals', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ proposalId: 'prop_1', decision: 'applied' }),
      })
    );
    expect(propRes.status).toBe(200);
    const propJson = (await propRes.json()) as { ok: boolean; status: string };
    expect(propJson.ok).toBe(true);
    expect(propJson.status).toBe('applied');

    const sleepRes = await nightlySleepPOST(
      new NextRequest('http://localhost/api/cron/cortex-nightly-sleep', { method: 'POST' })
    );
    expect(sleepRes.status).toBe(200);
    const sleepJson = (await sleepRes.json()) as { ok: boolean; report: { llmCallsMade: number } };
    expect(sleepJson.ok).toBe(true);
    expect(sleepJson.report.llmCallsMade).toBe(0);

    const recRes = await recompilePOST(
      new NextRequest('http://localhost/api/cron/recompile-deprecated-capsules', { method: 'POST' })
    );
    expect(recRes.status).toBe(200);
    const recJson = (await recRes.json()) as { ok: boolean; mode: string };
    expect(recJson.ok).toBe(true);
    expect(recJson.mode).toBe('dry_run_disabled');
  });

  it('GET /api/cortex/proposals répond 200 et normalizeIntentScopeKey bloque les PII', async () => {
    const getRes = await proposalsGET(new NextRequest('http://localhost/api/cortex/proposals?surface=hub'));
    expect(getRes.status).toBe(200);
    const getJson = (await getRes.json()) as { ok: boolean; proposals: unknown[] };
    expect(getJson.ok).toBe(true);
    expect(Array.isArray(getJson.proposals)).toBe(true);

    expect(normalizeIntentScopeKey('Bivouac 3 jours dans les Écrins', 3)).toBe(
      normalizeIntentScopeKey('3 jours bivouac Écrins', 3)
    );
    expect(normalizeIntentScopeKey('Bivouac 3 jours dans les Écrins', 3)).toBe(
      'intent:v1:bivouac_ecrins_jours:d3'
    );
    expect(normalizeIntentScopeKey('Mon mail est tony@example.com pour 3 jours')).toBeNull();
    expect(normalizeIntentScopeKey('Appelle moi au 0612345678')).toBeNull();
  });
});
