import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/api/requireUser';
import { fail, ok } from '@/lib/api/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const telemetrySampleSchema = z.object({
  routeId: z.union([z.string().trim().min(1).max(200), z.number().finite()]),
  anonymizedSessionId: z.string().min(1).max(128),
  totalDistanceKm: z.number().min(0).max(5000),
  durationSeconds: z.number().min(0).max(60 * 60 * 24 * 30),
  averagePaceMinPerKm: z.number().min(0).max(1000),
  elevationGainM: z.number().min(0).max(50000).optional(),
  slowZonesCount: z.number().int().min(0).max(10000),
  gpsWeakPointsCount: z.number().int().min(0).max(100000),
});

/**
 * POST /api/trail-intelligence/telemetry
 *
 * Réceptionne un échantillon anonymisé de sortie pour le réseau Trail Intelligence.
 */
export async function POST(request: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail('bad_request', 'Corps JSON invalide.');
  }

  const parsed = telemetrySampleSchema.safeParse(body);
  if (!parsed.success) {
    return fail('bad_request', parsed.error.issues[0]?.message ?? 'Échantillon invalide.');
  }

  return ok({ ok: true, accepted: true, routeId: parsed.data.routeId }, 202);
}
