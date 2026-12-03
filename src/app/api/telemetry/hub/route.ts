import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { enforceRateLimit } from '@/lib/rate-limit/routes';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const EVENT_RE = /^[a-z][a-z0-9_]{2,40}$/;
/**
 * Version réellement servie, pour comparer le RUM avant/après un déploiement.
 * Le client ne peut pas la falsifier : elle vient de l'environnement Cloudflare Workers.
 */
const APP_VERSION =
  process.env.WORKERS_CI_COMMIT_SHA?.slice(0, 7) ||
  process.env.CF_PAGES_COMMIT_SHA?.slice(0, 7) ||
  process.env.NEXT_PUBLIC_APP_VERSION ||
  'dev';

/**
 * H7.2 — Ingestion batchée de télémétrie hub.
 * Règles : header `idempotency-key` requis (≤128), ≤20 events/batch,
 * user_id forcé = auth.uid() (jamais celui du client).
 */
export async function POST(req: Request) {
  const idempotencyKey = req.headers.get('idempotency-key');
  if (!idempotencyKey || idempotencyKey.length > 128) {
    return new Response('idempotency-key required', { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response('invalid json', { status: 400 });
  }
  const events = (body as { events?: unknown }).events;
  if (!Array.isArray(events) || events.length === 0 || events.length > 20) {
    return new Response('max 20 events per batch', { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response('unauthorized', { status: 401 });

  // Phase 8 — anti-spam télémétrie : 120 batches/min, fail-open.
  const limited = await enforceRateLimit(user.id, {
    scope: 'telemetry-hub',
    limit: 120,
    windowMs: 60_000,
    failMode: 'open',
  });
  if (limited) return limited;

  const sessionId =
    req.headers.get('x-hub-session')?.slice(0, 36) ?? crypto.randomUUID();

  const rows = [];
  for (const e of events) {
    const ev = e as { event?: unknown; payload?: unknown };
    if (typeof ev.event !== 'string' || !EVENT_RE.test(ev.event)) {
      return new Response('invalid event_name', { status: 400 });
    }
    const payloadText = JSON.stringify(ev.payload ?? {});
    if (payloadText.length >= 8192) {
      return new Response('payload too large', { status: 400 });
    }
    rows.push({
      user_id: user.id,
      session_id: sessionId,
      event_name: ev.event,
      payload: ev.payload ?? {},
      app_version: APP_VERSION,
    });
  }

  const { error } = await supabase.from('hub_telemetry').insert(rows);
  if (error) return new Response('insert failed', { status: 500 });
  return NextResponse.json({ ok: true, ingested: rows.length });
}
