import { describe, expect, it, vi } from 'vitest';
import {
  applyNaturalSelectionFeedback,
  computeBetaLowerBound90,
  createInitialCapsuleState,
} from '@/brains/capsules/naturalSelection';
import { InMemoryCapsuleStore } from '@/brains/capsules/capsuleStore';
import { GeoCellCache, blurSensitiveCoordinate250m } from '@/brains/geo-cells/geoCellCache';
import { routeIntentFrugal } from '@/brains/cortex/ambiguityRouter';
import { callBrainAiGateway } from '@/brains/gateway/brainAiGateway';
import { runNightlyCortexSleep } from '@/brains/cortex/nightlySleep';

describe('Chantier 1C — Moteur d’Intérêts Composés (Système 2 → Système 0, Sélection Naturelle & Cellules Géo)', () => {
  it('promeut une capsule probation -> verified -> gold_offline et déprécie automatiquement sous 0.40 avec anti-empoisonnement', () => {
    let cap = createInitialCapsuleState({
      id: 'cap-1',
      agentId: 'agent-04-budget',
      capsuleKind: 'budget_matrix',
      scopeKey: 'budget:AL:autumn',
      compiledPayload: { dailyFoodEur: 18 },
    });
    expect(cap.trustTier).toBe('probation');

    // Même utilisateur ne peut pas spammer 10 fois en 30j (anti-empoisonnement)
    const first = applyNaturalSelectionFeedback(cap, { userId: 'u1', outcome: 'applied', nowMs: 1000 });
    const spam = applyNaturalSelectionFeedback(first.capsule, { userId: 'u1', outcome: 'applied', nowMs: 2000 });
    expect(spam.deduped).toBe(true);
    expect(spam.capsule.alpha).toBe(first.capsule.alpha);

    // 14 utilisateurs distincts confirment sur le terrain -> gold_offline
    for (let i = 2; i <= 15; i += 1) {
      cap = applyNaturalSelectionFeedback(cap, {
        userId: `u${i}`,
        outcome: 'field_confirmed',
        nowMs: 1000 + i * 100,
      }).capsule;
    }
    expect(computeBetaLowerBound90(cap.alpha, cap.beta)).toBeGreaterThanOrEqual(0.82);
    expect(cap.trustTier).toBe('gold_offline');

    // Une capsule mauvaise contredite par 5 retours terrain tombe en deprecated
    let bad = createInitialCapsuleState({
      id: 'cap-bad',
      agentId: 'agent-02-weather',
      capsuleKind: 'weather_micro_rule',
      scopeKey: 'weather:bad',
      compiledPayload: { safe: true },
    });
    for (let i = 1; i <= 5; i += 1) {
      bad = applyNaturalSelectionFeedback(bad, {
        userId: `bad-u${i}`,
        outcome: 'field_contradicted',
        nowMs: 1000 + i * 100,
      }).capsule;
    }
    expect(bad.trustTier).toBe('deprecated');
  });

  it('mutualise les appels API externes par cellule géographique, impose k >= 5 et floute les bivouacs à >= 250 m', async () => {
    const cache = new GeoCellCache();
    const externalFetch = vi.fn(async () => ({ tempC: 12, windKmh: 18 }));

    const r1 = await cache.getOrFetch({
      lat: 45.05123,
      lon: 5.56123,
      gridLevel: 'meso_valley',
      layerKind: 'weather',
      windowBucket: '2026-12-02T14',
      ttlMs: 3600_000,
      fetcher: externalFetch,
    });
    const r2 = await cache.getOrFetch({
      lat: 45.05891,
      lon: 5.56812,
      gridLevel: 'meso_valley',
      layerKind: 'weather',
      windowBucket: '2026-12-02T14',
      ttlMs: 3600_000,
      fetcher: externalFetch,
    });

    expect(r1.fromCache).toBe(false);
    expect(r2.fromCache).toBe(true);
    expect(externalFetch).toHaveBeenCalledTimes(1);

    // k-anonymat >= 5 pour les agrégats collectifs
    expect(cache.canPublishCollectiveAggregate(4)).toBe(false);
    expect(cache.canPublishCollectiveAggregate(5)).toBe(true);

    // Floutage >= 250 m pour bivouacs sensibles
    const blurred = blurSensitiveCoordinate250m(45.123456, 5.654321);
    expect(blurred.lat).not.toBe(45.123456);
    expect(blurred.blurRadiusM).toBeGreaterThanOrEqual(250);
  });

  it('route le texte libre flou en ZDR (jamais Muse Spark), cristallise en Système 0 et résout le 2e appel en 0 appel IA', async () => {
    const store = new InMemoryCapsuleStore();
    const llmCalls: Array<{ model: string; dataClass: string }> = [];

    const transport = vi.fn(async (req: { model: string; dataClass: string }) => {
      llmCalls.push({ model: req.model, dataClass: req.dataClass });
      return JSON.stringify({
        maxKm: 5,
        maxSlopePct: 7,
        budgetMaxEur: 50,
        tags: ['neige', 'cheminee', 'calme'],
      });
    });

    // 1er appel : texte libre avec contexte perso/santé implicite -> ZDR obligatoire (glm-5.3-flash), jamais Muse Spark
    const res1 = await routeIntentFrugal({
      rawText: 'Je suis rincé, mon vieux chien boîte un peu, 50 € max près de la neige avec feu de bois',
      capsuleStore: store,
      aiTransport: transport,
    });
    expect(res1.tierUsed).toBe('tier2_zdr_compiled');
    expect(llmCalls).toHaveLength(1);
    expect(llmCalls[0]?.model).toBe('glm-5.3-flash');
    expect(res1.missionGraph.budgetMaxEur).toBe(50);

    // 2e appel équivalent : hit direct Marche 0 -> 0 appel LLM !
    const res2 = await routeIntentFrugal({
      rawText: 'Je suis rincé, mon vieux chien boîte un peu, 50 € max près de la neige avec feu de bois',
      capsuleStore: store,
      aiTransport: transport,
    });
    expect(res2.tierUsed).toBe('tier0_capsule');
    expect(llmCalls).toHaveLength(1);
  });

  it('brainAiGateway bloque strictement Strava, Art. 9 santé et interdit tout repli NVIDIA sur personal', async () => {
    const resStrava = await callBrainAiGateway({
      dataClass: 'public',
      stravaTainted: true,
      system: 'sys',
      prompt: 'prompt',
      maxTokens: 200,
    });
    expect(resStrava.blockedReason).toBe('strava_tainted');

    const resHealth = await callBrainAiGateway({
      dataClass: 'health',
      system: 'sys',
      prompt: 'FC 172 bpm douleur genou',
      maxTokens: 200,
    });
    expect(resHealth.blockedReason).toBe('rgpd_art9_local_only');

    // Sur public structuré sans prose utilisateur -> muse-spark-1.3-contributor autorisé
    const mockTransport = vi.fn(async (req: { model: string }) => `ok:${req.model}`);
    const resPublic = await callBrainAiGateway(
      {
        dataClass: 'public',
        system: 'Structured budget table',
        prompt: '{"country":"AL","season":"autumn"}',
        maxTokens: 256,
      },
      mockTransport
    );
    expect(resPublic.ok).toBe(true);
    expect(resPublic.modelUsed).toBe('muse-spark-1.3-contributor');

    // Sommeil nocturne déterministe : purge probation > 30 j, 0 appel LLM
    const sleepStore = new InMemoryCapsuleStore();
    const oldCap = createInitialCapsuleState({
      id: 'old-1',
      agentId: 'agent-03-discovery',
      capsuleKind: 'intent_pattern',
      scopeKey: 'old:key',
      compiledPayload: {},
      nowMs: Date.now() - 40 * 86_400_000,
    });
    sleepStore.upsert(oldCap);
    const report = runNightlyCortexSleep(sleepStore, Date.now());
    expect(report.purgedStaleProbationCount).toBe(1);
    expect(report.llmCallsMade).toBe(0);
  });
});
