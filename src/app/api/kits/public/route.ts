import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/api/serviceClient';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/kits/public?ids=uuid1,uuid2,...
 * Retourne les items et le poids total des kits explicitement publics (is_public = true, is_trashed = false)
 * sans exposer aucune donnée personnelle (user_id / ownership). Utilisé en repli lorsque la politique
 * RLS `TO authenticated` masque `materiel_kit_items` aux visiteurs anonymes.
 */
export async function GET(req: NextRequest) {
  try {
    const rawIds = req.nextUrl.searchParams.get('ids') ?? '';
    const ids = Array.from(
      new Set(
        rawIds
          .split(',')
          .map((s) => s.trim())
          .filter((s) => UUID_RE.test(s)),
      ),
    ).slice(0, 20);

    if (ids.length === 0) {
      return NextResponse.json({ kits: [] });
    }

    const client = createServiceClient() ?? (await createClient());
    const { data: kitRows, error: kitsErr } = await client
      .from('materiel_kits')
      .select('id, name, season, total_weight_g, is_public, is_trashed')
      .in('id', ids)
      .eq('is_public', true)
      .eq('is_trashed', false);

    if (kitsErr) throw kitsErr;
    const publicIds = (kitRows ?? []).map((k: { id: string }) => String(k.id));
    if (publicIds.length === 0) {
      return NextResponse.json({ kits: [] });
    }

    const { data: itemRows, error: itemsErr } = await client
      .from('materiel_kit_items')
      .select('id, kit_id, name, category, weight_g, quantity, is_checked')
      .in('kit_id', publicIds)
      .limit(300);

    if (itemsErr) throw itemsErr;

    const itemsByKit = new Map<string, Array<Record<string, unknown>>>();
    for (const row of (itemRows ?? []) as Array<Record<string, unknown>>) {
      const kId = String(row.kit_id ?? '');
      if (!kId) continue;
      const list = itemsByKit.get(kId) ?? [];
      list.push({
        id: String(row.id ?? ''),
        name: String(row.name ?? 'Objet'),
        category: String(row.category ?? 'Divers'),
        weight_g: Number(row.weight_g ?? 0) || 0,
        quantity: Math.max(1, Number(row.quantity ?? 1) || 1),
        is_checked: Boolean(row.is_checked ?? true),
      });
      itemsByKit.set(kId, list);
    }

    const kits = (kitRows ?? []).map((k: Record<string, unknown>) => {
      const id = String(k.id);
      const items = itemsByKit.get(id) ?? [];
      const computedG = items.reduce(
        (acc, it) => acc + (Number(it.weight_g) || 0) * (Number(it.quantity) || 1),
        0,
      );
      const storedG = typeof k.total_weight_g === 'number' ? k.total_weight_g : Number(k.total_weight_g ?? 0) || 0;
      return {
        id,
        name: k.name ?? null,
        season: k.season ?? null,
        total_weight_g: computedG > 0 ? computedG : storedG,
        items,
      };
    });

    return NextResponse.json({ kits });
  } catch (err) {
    console.error('GET /api/kits/public', err);
    return NextResponse.json({ kits: [] }, { status: 200 });
  }
}
