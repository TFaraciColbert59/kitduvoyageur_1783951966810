import { NextResponse } from 'next/server';
import { clientIpFromHeaders } from '@/lib/rate-limit';
import { enforceRateLimit } from '@/lib/rate-limit/routes';

export const dynamic = 'force-dynamic';

/** Corps maximal accepté : une erreur et sa pile tiennent largement dedans. */
const MAX_BODY_BYTES = 16 * 1024;
const MAX_FIELD_CHARS = 4000;

/**
 * Route publique (appelée par ErrorBoundaryWrapper sans session) : elle écrit dans les logs
 * serveur. Sans garde-fou, n'importe qui pouvait inonder les logs ou y injecter de fausses lignes
 * (retours à la ligne et séquences de contrôle). On limite donc le débit par adresse, la taille
 * du corps et chaque champ, on retire les caractères de contrôle, et on journalise une seule
 * ligne JSON (pas d'interpolation brute).
 */
function clean(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  return value.replace(/[\u0000-\u0008\u000B-\u001F\u007F\u2028\u2029]/g, '').slice(0, MAX_FIELD_CHARS);
}

export async function POST(req: Request) {
  const limited = await enforceRateLimit(clientIpFromHeaders(req.headers), {
    scope: 'client-log',
    limit: 20,
    windowMs: 60_000,
    failMode: 'open',
  });
  if (limited) return limited;

  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false }, { status: 413 });
  }

  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ ok: false }, { status: 413 });
    const data = JSON.parse(raw) as Record<string, unknown>;
    console.error(
      JSON.stringify({
        kind: 'client_runtime_error',
        message: clean(data.error),
        stack: clean(data.stack),
        componentStack: clean(data.componentStack),
        url: clean(data.href),
      })
    );
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
