import { NextRequest, NextResponse } from 'next/server';
import type { AnonymizedHikeSample } from '@/features/hiking/intelligence/TrailIntelligenceEngine';
import { fail } from '@/lib/api/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/trail-intelligence/reports?routeId=<id>
 *
 * Retourne les échantillons anonymisés agrégés pour un itinéraire donné.
 * Sans collecte stockée, retourne une liste vide (zéro donnée fabriquée).
 */
export async function GET(request: NextRequest) {
  const routeId = request.nextUrl.searchParams.get('routeId')?.trim();
  if (!routeId) {
    return fail('bad_request', 'Paramètre routeId requis.');
  }

  const samples: AnonymizedHikeSample[] = [];
  return NextResponse.json(samples, {
    status: 200,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
