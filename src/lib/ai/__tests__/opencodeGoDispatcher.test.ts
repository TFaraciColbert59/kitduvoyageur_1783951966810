import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  opencodeGoProvider,
  OPENCODE_GO_PUBLIC_MODEL,
  OPENCODE_GO_ZDR_MODEL,
  sanitizePromptForContributor,
  selectOpenCodeGoModel,
} from '../providers/opencodeGo';
import {
  resolveOpenCodeGoApiKey,
  readLocalOpenCodeCredential,
  resetOpenCodeKeyCache,
} from '../providers/opencodeDevBridge';
import {
  COMPAS_STRATEGIC_DISPATCHER_SPEC,
  buildStrategicDispatcherSystem,
  buildStrategicDispatcherPrompt,
  parseStrategicDispatcherOutput,
} from '../features/compasDispatcher';
import { getFeature } from '../features/registry';

describe('OpenCode Go ZDR Adapter & Dev Bridge', () => {
  const originalKey = process.env.OPENCODE_GO_API_KEY;
  const originalNodeEnv = process.env.NODE_ENV;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetOpenCodeKeyCache();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.OPENCODE_GO_API_KEY;
    } else {
      process.env.OPENCODE_GO_API_KEY = originalKey;
    }
    vi.stubEnv('NODE_ENV', originalNodeEnv ?? 'test');
    globalThis.fetch = originalFetch;
    resetOpenCodeKeyCache();
  });

  it('sends required OpenCode session/request headers, allows max_tokens up to 4096, scrubs PII/5-decimal GPS, and enforces ZDR model for personal data', async () => {
    process.env.OPENCODE_GO_API_KEY = 'sk-test-opencode-key-123456';

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: '{"ok":true}' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await opencodeGoProvider.complete({
      feature: 'compas-strategic-dispatcher',
      tier: 'heavy',
      system: 'Expedition strategist for test.user@example.com near 45.83261, 6.86519.',
      prompt: 'Call +33 6 12 34 56 78 near 68.90612, 27.02751 for Lapland trip.',
      maxTokens: 2800,
      json: true,
      dataClass: 'personal',
    });

    expect(result).toBe('{"ok":true}');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;

    expect(headers['x-opencode-session']).toMatch(/^ses_[a-zA-Z0-9]{16,}/);
    expect(headers['x-opencode-request']).toMatch(/^req_[a-zA-Z0-9]{16,}/);
    expect(headers['User-Agent']).toBe('opencode/1.0');
    expect(headers.Authorization).toBe('Bearer sk-test-opencode-key-123456');

    const body = JSON.parse(String(init.body)) as {
      model: string;
      max_tokens: number;
      messages: Array<{ role: string; content: string }>;
      response_format?: { type: string };
    };

    expect(body.model).toBe(OPENCODE_GO_ZDR_MODEL);
    expect(body.max_tokens).toBe(2800);
    expect(body.response_format).toEqual({ type: 'json_object' });

    // PII & 5+ decimal GPS coordinates must be scrubbed
    expect(body.messages[0].content).not.toContain('test.user@example.com');
    expect(body.messages[0].content).toContain('[email-redacted]');
    expect(body.messages[0].content).not.toContain('45.83261');
    expect(body.messages[0].content).toContain('[gps-rounded]');

    expect(body.messages[1].content).not.toContain('+33 6 12 34 56 78');
    expect(body.messages[1].content).toContain('[phone-redacted]');
    expect(body.messages[1].content).not.toContain('68.90612');
    expect(body.messages[1].content).toContain('[gps-rounded]');
  });

  it('selects muse-spark-1.3-contributor for public dataClass and caps max_tokens at 4096', async () => {
    process.env.OPENCODE_GO_API_KEY = 'sk-test-opencode-key-999999';

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: 'public-ok' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await opencodeGoProvider.complete({
      feature: 'country-guides',
      tier: 'fast',
      system: 'Public guide',
      prompt: 'Lapland overview',
      maxTokens: 9000,
      dataClass: 'public',
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as { model: string; max_tokens: number };
    expect(body.model).toBe(OPENCODE_GO_PUBLIC_MODEL);
    expect(body.max_tokens).toBe(4096);
  });

  it('reads active unexpired local credential from sqlite db in dev helper and rejects expired ones', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'opencode-bridge-test-'));
    const dbPath = path.join(dir, 'opencode.db');

    try {
      const { DatabaseSync } = await import('node:sqlite');
      const db = new DatabaseSync(dbPath);
      db.exec(`
        CREATE TABLE credential (
          id TEXT PRIMARY KEY,
          integration_id TEXT,
          label TEXT NOT NULL,
          value TEXT NOT NULL,
          active INTEGER,
          time_created INTEGER NOT NULL,
          time_updated INTEGER NOT NULL
        );
      `);

      const validPayload = JSON.stringify({
        type: 'oauth',
        access: 'sk-local-valid-token-123456789',
        expires: Date.now() + 3_600_000,
      });
      db.prepare(
        'INSERT INTO credential (id, integration_id, label, value, active, time_created, time_updated) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run('cred_1', 'opencode', 'Default', validPayload, 1, 1000, 2000);
      db.close();

      expect(readLocalOpenCodeCredential(dbPath)).toBe('sk-local-valid-token-123456789');

      // Update to expired token -> must return null
      const db2 = new DatabaseSync(dbPath);
      const expiredPayload = JSON.stringify({
        type: 'oauth',
        access: 'sk-local-expired-token-123456789',
        expires: Date.now() - 60_000,
      });
      db2.prepare('UPDATE credential SET value = ? WHERE id = ?').run(expiredPayload, 'cred_1');
      db2.close();

      expect(readLocalOpenCodeCredential(dbPath)).toBeNull();
      expect(readLocalOpenCodeCredential(path.join(dir, 'missing.db'))).toBeNull();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('never reads local sqlite credential in production or default Vitest when env key is absent', () => {
    delete process.env.OPENCODE_GO_API_KEY;
    expect(resolveOpenCodeGoApiKey()).toBeNull();

    vi.stubEnv('NODE_ENV', 'production');
    expect(resolveOpenCodeGoApiKey()).toBeNull();
  });

  it('enforces ZDR model for health and omitted dataClass and ignores misconfigured contributor ZDR override', () => {
    const prevZdr = process.env.OPENCODE_GO_ZDR_MODEL;
    try {
      expect(selectOpenCodeGoModel('health')).toBe(OPENCODE_GO_ZDR_MODEL);
      expect(selectOpenCodeGoModel(undefined)).toBe(OPENCODE_GO_ZDR_MODEL);

      process.env.OPENCODE_GO_ZDR_MODEL = 'muse-spark-1.3-contributor';
      expect(selectOpenCodeGoModel('personal')).toBe(OPENCODE_GO_ZDR_MODEL);
      expect(selectOpenCodeGoModel('health')).toBe(OPENCODE_GO_ZDR_MODEL);
      expect(selectOpenCodeGoModel(undefined)).toBe(OPENCODE_GO_ZDR_MODEL);
    } finally {
      if (prevZdr === undefined) delete process.env.OPENCODE_GO_ZDR_MODEL;
      else process.env.OPENCODE_GO_ZDR_MODEL = prevZdr;
    }
  });

  it('preserves ISO dates while scrubbing negative GPS pairs, standalone 5-decimal coords, emails and phones', () => {
    const input =
      'Start 2026-12-15 at -33.86882, 151.20929 with {"lat": 45.83261, "lon": -73.56725} email a@b.co tel +33 6 12 34 56 78';
    const clean = sanitizePromptForContributor(input);

    expect(clean).toContain('2026-12-15');
    expect(clean).not.toContain('-33.86882');
    expect(clean).not.toContain('151.20929');
    expect(clean).not.toContain('45.83261');
    expect(clean).not.toContain('-73.56725');
    expect(clean).not.toContain('a@b.co');
    expect(clean).not.toContain('+33 6 12 34 56 78');
    expect(clean).toContain('[gps-rounded]');
    expect(clean).toContain('[email-redacted]');
    expect(clean).toContain('[phone-redacted]');
  });

  it('combines caller AbortSignal with internal timeout signal so timeout is never bypassed', async () => {
    process.env.OPENCODE_GO_API_KEY = 'sk-test-opencode-key-signal';
    const caller = new AbortController();

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ choices: [{ message: { content: 'ok' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await opencodeGoProvider.complete({
      feature: 'compas-strategic-dispatcher',
      tier: 'heavy',
      system: 'sys',
      prompt: 'prompt',
      maxTokens: 512,
      signal: caller.signal,
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.signal).toBeDefined();
    expect(init.signal).not.toBe(caller.signal);
    expect(init.signal?.aborted).toBe(false);
    caller.abort();
    expect(init.signal?.aborted).toBe(true);
  });
});

describe('Compas Strategic Dispatcher Feature & Registry', () => {
  it('registers compas-strategic-dispatcher in the AI feature registry with expected limits', async () => {
    const spec = getFeature('compas-strategic-dispatcher');
    expect(spec.tier).toBe('heavy');
    expect(spec.maxPerUserPerDay).toBe(60);
    expect(spec.cacheTtlSeconds).toBe(1800);
    expect(spec.maxReasoningBudget).toBe(1024);

    expect(COMPAS_STRATEGIC_DISPATCHER_SPEC.feature).toBe('compas-strategic-dispatcher');
    const fb = await spec.fallbackResponse({
      feature: 'compas-strategic-dispatcher',
      tier: 'heavy',
      system: '',
      prompt: '',
      maxTokens: 1024,
    });
    expect(fb.degraded).toBe(true);
    expect(fb.provider).toBe('fallback');
  });

  it('builds structured system & user prompts carrying anonymized DNA, wishes, budget, duration and rounded anchors', () => {
    const sysFr = buildStrategicDispatcherSystem('fr');
    const sysEn = buildStrategicDispatcherSystem('en');

    expect(sysFr).toMatch(/chapitre/i);
    expect(sysFr).toMatch(/petits plaisirs/i);
    expect(sysEn).toMatch(/chapter/i);
    expect(sysEn).toMatch(/night/i);

    const prompt = buildStrategicDispatcherPrompt({
      destination: 'Laponie',
      countryCode: 'FI',
      durationDays: 4,
      season: 'hiver',
      activity: 'trekking',
      budgetEur: 450,
      partySize: 2,
      travelerDna: {
        archetype: 'explorateur_sauvage',
        practicedSports: ['trekking', 'bivouac'],
        implicitWishes: [
          {
            keyword: 'aurores_boreales',
            label: 'Voir des aurores boréales',
            source: 'community_post',
            excerpt: 'Je rêverais de voir des aurores boréales',
          },
        ],
        pokedexAffinities: ['Renne sauvage', 'Lagopède'],
      },
      physicalCapacity: {
        level: 'regulier',
        maxDailyKm: 18,
        maxDailyElevationM: 650,
        kalmanFlatKmh: 4.4,
        kalmanClimbMPerHour: 360,
        enduranceIndex: 0.78,
      },
      groundTruthAnchors: [
        { name: 'Inari', lat: 68.9061234, lon: 27.0275123, kind: 'village' },
      ],
    });

    expect(prompt).toContain('Laponie');
    expect(prompt).toContain('explorateur_sauvage');
    expect(prompt).toContain('aurores_boreales');
    expect(prompt).toContain('450');
    // Anchor coordinates rounded to 0.01° in prompt
    expect(prompt).toContain('68.91');
    expect(prompt).not.toContain('68.9061234');
  });

  it('parses valid fenced JSON with chapters, activities, 3-tier night options, dnaSourceTag and transitPleasures', () => {
    const fencedPayload = `Voici la proposition stratégique :
\`\`\`json
{
  "title": "Aurores & Taïga en Laponie",
  "subtitle": "4 jours hors pollution lumineuse",
  "dnaAlignmentSummary": "Calibré pour un explorateur sauvage souhaitant observer des aurores boréales à budget maîtrisé.",
  "dnaSourceTag": "D'après ton post communauté",
  "chapters": [
    {
      "index": 1,
      "title": "Arc Boréal d'Inari",
      "subtitle": "Lacs gelés et ciel sombre",
      "countryCode": "FI",
      "startDay": 1,
      "endDay": 4,
      "centerLat": 68.91,
      "centerLon": 27.03
    }
  ],
  "stages": [
    {
      "day": 1,
      "chapterIndex": 1,
      "location": "Inari",
      "countryCode": "FI",
      "lat": 68.91,
      "lon": 27.03,
      "transportMode": "bus",
      "targetKm": 12,
      "targetElevationM": 210,
      "summary": "Arrivée sur les rives du lac Inari et repérage d'un belvédère boréal.",
      "dnaSourceTag": "D'après ton post communauté",
      "seasonalWindow": "Fenêtre aurores 21h-01h, Bortle 2",
      "activities": [
        {
          "title": "Affût aurores boréales sur la crête d'Otsamo",
          "kind": "aurora_window",
          "description": "Montée en raquettes vers la cabane libre hors pollution lumineuse.",
          "estimatedCostEur": 0,
          "durationMin": 150,
          "dnaSourceTag": "D'après ton post communauté",
          "lowCostTactic": "Accès autonome en cabane libre Metsähallitus (0 €)"
        },
        {
          "title": "Observation de rennes sur le sentier de Juutua",
          "kind": "wildlife_pokedex",
          "description": "Boucle forestière calme le long de la rivière gelée.",
          "estimatedCostEur": 0,
          "durationMin": 90
        }
      ],
      "nightOptions": [
        {
          "tier": "eco_bivouac",
          "label": "Cabane libre 0 €",
          "title": "Cabane ouverte Otsamo",
          "stayKind": "bivouac",
          "estimatedCostEur": 0
        },
        {
          "tier": "calibrated",
          "label": "Refuge calibré",
          "title": "Guesthouse Juutua",
          "stayKind": "refuge",
          "estimatedCostEur": 62
        },
        {
          "tier": "comfort_gem",
          "label": "Pépite confort",
          "title": "Lodge panoramique lac Inari",
          "stayKind": "hebergement",
          "estimatedCostEur": 185
        }
      ]
    }
  ],
  "transitPleasures": [
    {
      "day": 1,
      "trigger": "Froid -11 °C après la marche",
      "title": "Sauna finlandais au bois + soupe de saumon",
      "description": "Récupération thermique rapide en bord de rivière.",
      "estimatedCostEur": 14
    }
  ]
}
\`\`\`
Bon voyage !`;

    const parsed = parseStrategicDispatcherOutput(fencedPayload);
    expect(parsed).not.toBeNull();
    expect(parsed?.title).toBe('Aurores & Taïga en Laponie');
    expect(parsed?.dnaSourceTag).toBe("D'après ton post communauté");
    expect(parsed?.chapters).toHaveLength(1);
    expect(parsed?.stages).toHaveLength(1);
    expect(parsed?.stages[0].activities).toHaveLength(2);
    expect(parsed?.stages[0].activities[0].dnaSourceTag).toBe("D'après ton post communauté");
    expect(parsed?.stages[0].nightOptions).toHaveLength(3);
    expect(parsed?.stages[0].nightOptions.map((n) => n.tier)).toEqual([
      'eco_bivouac',
      'calibrated',
      'comfort_gem',
    ]);
    expect(parsed?.transitPleasures).toHaveLength(1);
    expect(parsed?.transitPleasures[0].estimatedCostEur).toBe(14);
  });

  it('returns null on malformed, empty, or schema-invalid JSON without throwing', () => {
    expect(parseStrategicDispatcherOutput('')).toBeNull();
    expect(parseStrategicDispatcherOutput('not json at all')).toBeNull();
    expect(parseStrategicDispatcherOutput('```json\n{"broken": \n```')).toBeNull();
    expect(parseStrategicDispatcherOutput('{"title": "Empty", "stages": []}')).toBeNull();
  });

  it('handles null optional fields cleanly and skips preceding non-JSON fences', () => {
    const raw = `Note rapide :
\`\`\`text
Pense à prendre une frontale.
\`\`\`
\`\`\`json
{
  "title": "Traversée du Vercors",
  "subtitle": null,
  "dnaAlignmentSummary": null,
  "dnaSourceTag": null,
  "chapters": null,
  "stages": [
    {
      "day": 1,
      "chapterIndex": null,
      "location": "Autrans",
      "countryCode": null,
      "lat": null,
      "lon": null,
      "transportMode": "marche",
      "targetKm": null,
      "targetElevationM": null,
      "summary": null,
      "dnaSourceTag": null,
      "seasonalWindow": null,
      "activities": [
        {
          "title": "Plateau de Gève",
          "kind": "sport",
          "description": null,
          "estimatedCostEur": null,
          "durationMin": null,
          "dnaSourceTag": null,
          "lowCostTactic": null,
          "lat": null,
          "lon": null
        }
      ],
      "nightOptions": [
        {
          "tier": "eco_bivouac",
          "label": "Bivouac 0 €",
          "title": "Clairière de Gève",
          "subtitle": null,
          "stayKind": "bivouac",
          "estimatedCostEur": null,
          "lat": null,
          "lon": null
        }
      ]
    }
  ],
  "transitPleasures": [
    {
      "day": null,
      "trigger": "Froid -2 °C",
      "title": "Chocolat chaud au foyer",
      "description": null,
      "estimatedCostEur": null
    }
  ],
  "prolongationHint": null
}
\`\`\``;

    const parsed = parseStrategicDispatcherOutput(raw);
    expect(parsed).not.toBeNull();
    expect(parsed?.title).toBe('Traversée du Vercors');
    expect(parsed?.subtitle).toBeUndefined();
    expect(parsed?.chapters).toEqual([]);
    expect(parsed?.stages[0].chapterIndex).toBeUndefined();
    expect(parsed?.stages[0].activities[0].durationMin).toBeUndefined();
    expect(parsed?.stages[0].activities[0].estimatedCostEur).toBe(0);
    expect(parsed?.stages[0].nightOptions[0].estimatedCostEur).toBe(0);
    expect(parsed?.transitPleasures[0].day).toBeUndefined();
    expect(parsed?.prolongationHint).toBeUndefined();
  });
});
