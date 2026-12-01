import { NextResponse } from 'next/server';
import { z } from 'zod';
import { rpc } from '@/lib/explorer-v2/pgrest';

export const dynamic = 'force-dynamic';

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().min(100).max(50000).default(3000),
});

/** Signalements terrain publics autour d'un point (RPC `a5_terrain_reports_near`). */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = querySchema.safeParse({
    lat: params.get('lat'),
    lng: params.get('lng'),
    radius: params.get('radius') ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: 'coordonnées invalides' }, { status: 400 });
  }
  const { lat, lng, radius } = parsed.data;
  // Quantifie sur une grille ~1 km (2 décimales) et 500 m de rayon pour partager le cache LRU
  // in-process et coalescer les appels répétés pendant les panoramiques carte.
  const qLat = Math.round(lat * 100) / 100;
  const qLng = Math.round(lng * 100) / 100;
  const qRadius = Math.max(500, Math.round(radius / 500) * 500);
  try {
    const rows = await rpc<
      Array<{
        id: string;
        category: string;
        severity: string;
        passability: string;
        description: string | null;
        lat: number;
        lng: number;
        status: string;
        present_count: number;
        gone_count: number;
        report_count: number;
        distance_m: number;
        created_at: string;
      }>
    >('a5_terrain_reports_near', { p_lat: qLat, p_lng: qLng, p_radius_m: qRadius }, 30);
    return NextResponse.json(
      { reports: rows },
      { headers: { 'Cache-Control': 'public, s-maxage=20, stale-while-revalidate=60' } },
    );
  } catch (error) {
    console.warn('[explorer-v2] reports near degraded:', error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { reports: [], degraded: true },
      { status: 200, headers: { 'Cache-Control': 'public, s-maxage=30' } },
    );
  }
}
