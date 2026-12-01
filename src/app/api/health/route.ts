import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Endpoint léger de santé (uptime & sondes Vercel/load-balancer, 0 €). */
export async function GET() {
  return NextResponse.json(
    { ok: true, service: 'lkdv', timestamp: new Date().toISOString() },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
