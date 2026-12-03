import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { fetchCortexAdminHealthDb } from '@/brains/server/cortexSupabaseStore';
import { LKDV_13_AGENTS } from '@/brains';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/cortex-health
 * Métriques temps réel de la Tour de Contrôle LKDV Cortex & 13 Agents
 * agrégées directement depuis les 4 tables Supabase `cortex_*`.
 */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Authentification requise' }, { status: 401 });
    }

    const { data: isAdmin, error: adminErr } = await supabase.rpc('is_admin');
    if (adminErr || !isAdmin) {
      return NextResponse.json({ error: 'Accès interdit' }, { status: 403 });
    }

    const live = await fetchCortexAdminHealthDb();
    return NextResponse.json({
      ok: true,
      totalAgents: LKDV_13_AGENTS.length,
      ...live,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Erreur lecture santé Cortex' }, { status: 500 });
  }
}
