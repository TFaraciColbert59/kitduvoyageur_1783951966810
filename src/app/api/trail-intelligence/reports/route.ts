import { NextRequest, NextResponse } from 'next/server';
import type { AnonymizedHikeSample } from '@/features/hiking/intelligence/TrailIntelligenceEngine';
import { fail } from '@/lib/api/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/trail-intelligence/reports?routeId=<id>
 *
 * Route volontairement publique et en lecture seule : elle sert uniquement des
 * résumés anonymisés de conditions de sentier pour les fiches itinéraires
 * Explorer (zéro PII). Sans collecte stockée, retourne une liste vide.
 */
export async function GET(request: NextRequest) {
  const routeId = request.nextUrl.searchParams.get('routeId')?.trim();
  if (!routeId || routeId.length > 200) {
    return fail('bad_request', 'Paramètre routeId invalide (1 à 200 caractères requis).');
  }

  const reports: AnonymizedHikeSample[] = [];
  return NextResponse.json(
    { reports },
    {
      status: 200,
      headers: { 'Cache-Control': 'private, no-store' },
    },
  );
}
