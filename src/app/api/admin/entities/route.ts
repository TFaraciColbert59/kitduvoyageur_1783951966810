import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getServiceSupabase } from '@/lib/ai/serviceClient';
import { slugifyAdmin } from '@/features/admin/engine/prefillEngine';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ActionEnvelopeSchema = z.object({
  action: z.enum([
    'product_upsert',
    'product_stock_step',
    'product_bulk',
    'product_delete',
    'kit_upsert',
    'kit_delete',
    'order_update',
    'country_update',
    'guide_upsert',
    'guide_delete',
    'user_update',
    'moderation_resolve',
    'feature_flag_update',
  ]),
  payload: z.record(z.string(), z.unknown()),
});

async function writeAuditLog(
  db: ReturnType<typeof getServiceSupabase>,
  entry: {
    admin_email: string;
    action: string;
    target_table: string;
    target_id: string;
    target_name: string;
    old_data?: unknown;
    new_data?: unknown;
  },
) {
  if (!db) return;
  try {
    await db.from('admin_audit_logs').insert({
      admin_email: entry.admin_email,
      action: entry.action,
      target_table: entry.target_table,
      target_id: entry.target_id,
      target_name: entry.target_name,
      old_data: entry.old_data ?? null,
      new_data: entry.new_data ?? null,
    });
  } catch (e) {
    console.warn('[admin_audit_logs] non-blocking error:', e);
  }
}

export async function POST(req: NextRequest) {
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
      return NextResponse.json({ error: 'Accès réservé aux administrateurs' }, { status: 403 });
    }

    const service = getServiceSupabase();
    if (!service) {
      return NextResponse.json({ error: 'Client service Supabase indisponible' }, { status: 503 });
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = ActionEnvelopeSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Payload invalide', details: parsed.error.flatten() }, { status: 400 });
    }

    const { action, payload } = parsed.data;
    const adminEmail = user.email || 'admin@lekitduvoyageur.fr';

    // ─── 1. PRODUIT : CRÉATION / ÉDITION ─────────────────────────────────────
    if (action === 'product_upsert') {
      const id = typeof payload.id === 'string' && payload.id.length > 0 ? payload.id : undefined;
      const name = String(payload.name ?? '').trim();
      if (!name) {
        return NextResponse.json({ error: 'Le nom du produit est requis' }, { status: 400 });
      }
      const slug = String(payload.slug ?? '').trim() || slugifyAdmin(name);
      const stock = Math.max(0, Math.round(Number(payload.stock ?? 0)));
      const weightG = Math.max(0, Math.round(Number(payload.weight_g ?? 0)));
      const priceEur = Math.max(0, Number(payload.price_eur ?? 0));

      const record: Record<string, unknown> = {
        name,
        slug,
        product_id: payload.product_id || slug.toUpperCase().slice(0, 16),
        brand: String(payload.brand ?? 'Le Kit du Voyageur'),
        model: payload.model ? String(payload.model) : null,
        category: String(payload.category_main ?? payload.category ?? 'Équipement du sac'),
        category_main: String(payload.category_main ?? payload.category ?? 'Équipement du sac'),
        category_sub: String(payload.category_sub ?? 'Général'),
        price_eur: priceEur,
        cost_price_eur: payload.cost_price_eur != null ? Number(payload.cost_price_eur) : null,
        original_price: payload.original_price != null ? Number(payload.original_price) : null,
        vat_rate: Number(payload.vat_rate ?? 20),
        savings: payload.savings != null ? Number(payload.savings) : 0,
        weight_g: weightG,
        weight_grams: weightG,
        dimensions: payload.dimensions ? String(payload.dimensions) : null,
        materials: payload.materials ? String(payload.materials) : null,
        warranty: payload.warranty ? String(payload.warranty) : '2 ans',
        description_why: payload.description_why ? String(payload.description_why) : null,
        advantages_array: Array.isArray(payload.advantages_array) ? payload.advantages_array : [],
        disadvantages_array: Array.isArray(payload.disadvantages_array) ? payload.disadvantages_array : [],
        climates_array: Array.isArray(payload.climates_array) ? payload.climates_array : [],
        travel_types_array: Array.isArray(payload.travel_types_array) ? payload.travel_types_array : [],
        score_kdv: Number(payload.score_kdv ?? 85),
        essentiality: String(payload.essentiality ?? 'Recommandé'),
        cabin_compatible: Boolean(payload.cabin_compatible),
        image: payload.image ? String(payload.image) : '',
        image_alt: payload.image_alt ? String(payload.image_alt) : name,
        stock,
        min_stock: Number(payload.min_stock ?? 3),
        available: stock > 0 && payload.is_active !== false,
        is_active: payload.is_active !== false,
        supplier: payload.supplier ? String(payload.supplier) : null,
        ean: payload.ean ? String(payload.ean) : null,
        tags: Array.isArray(payload.tags) ? payload.tags : [],
        meta_title: payload.meta_title ? String(payload.meta_title) : null,
        meta_description: payload.meta_description ? String(payload.meta_description) : null,
        transaction_type: String(payload.transaction_type ?? 'achat'),
        updated_at: new Date().toISOString(),
      };

      if (id) {
        const { data: before } = await service
          .from('shop_products')
          .select('stock, name, slug')
          .eq('id', id)
          .maybeSingle();

        const { data, error } = await service
          .from('shop_products')
          .update(record)
          .eq('id', id)
          .select('*')
          .single();

        if (error) return NextResponse.json({ error: error.message }, { status: 400 });

        if (before && Number(before.stock) !== stock) {
          await service.from('stock_movements').insert({
            product_id: id,
            product_slug: slug,
            product_name: name,
            movement_type: stock > Number(before.stock) ? 'reassort' : 'ajustement',
            quantity_change: stock - Number(before.stock),
            quantity_before: Number(before.stock),
            quantity_after: stock,
            notes: 'Mise à jour fiche produit Admin',
          });
        }

        await writeAuditLog(service, {
          admin_email: adminEmail,
          action: 'UPDATE',
          target_table: 'shop_products',
          target_id: id,
          target_name: name,
          old_data: before,
          new_data: { price_eur: priceEur, stock },
        });

        return NextResponse.json({ success: true, data });
      } else {
        const { data, error } = await service
          .from('shop_products')
          .insert(record)
          .select('*')
          .single();

        if (error) return NextResponse.json({ error: error.message }, { status: 400 });

        await writeAuditLog(service, {
          admin_email: adminEmail,
          action: 'CREATE',
          target_table: 'shop_products',
          target_id: String(data.id),
          target_name: name,
          new_data: { price_eur: priceEur, stock },
        });

        return NextResponse.json({ success: true, data });
      }
    }

    // ─── 2. PRODUIT : STEPPER DE STOCK EN 1 CLIC (- / +) ─────────────────────
    if (action === 'product_stock_step') {
      const id = String(payload.id ?? '');
      const delta = Math.round(Number(payload.delta ?? 0));
      if (!id || delta === 0) {
        return NextResponse.json({ error: 'Paramètres de stock invalides' }, { status: 400 });
      }

      const { data: prod, error: fetchErr } = await service
        .from('shop_products')
        .select('id, name, slug, stock')
        .eq('id', id)
        .single();
      if (fetchErr || !prod) {
        return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 });
      }

      const beforeStock = Number(prod.stock ?? 0);
      const afterStock = Math.max(0, beforeStock + delta);

      const { error: updErr } = await service
        .from('shop_products')
        .update({
          stock: afterStock,
          available: afterStock > 0,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (updErr) return NextResponse.json({ error: updErr.message }, { status: 400 });

      await service.from('stock_movements').insert({
        product_id: id,
        product_slug: String(prod.slug),
        product_name: String(prod.name),
        movement_type: delta > 0 ? 'reassort' : 'ajustement',
        quantity_change: afterStock - beforeStock,
        quantity_before: beforeStock,
        quantity_after: afterStock,
        notes: typeof payload.notes === 'string' ? payload.notes : 'Ajustement rapide cockpit',
      });

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: 'STOCK_STEP',
        target_table: 'shop_products',
        target_id: id,
        target_name: String(prod.name),
        old_data: { stock: beforeStock },
        new_data: { stock: afterStock },
      });

      return NextResponse.json({ success: true, stock: afterStock });
    }

    // ─── 3. PRODUITS : ACTIONS EN MASSE ──────────────────────────────────────
    if (action === 'product_bulk') {
      const ids = Array.isArray(payload.ids) ? payload.ids.map(String) : [];
      const operation = String(payload.operation ?? '');
      if (ids.length === 0) {
        return NextResponse.json({ error: 'Aucun produit sélectionné' }, { status: 400 });
      }

      if (operation === 'activate' || operation === 'deactivate') {
        const isActive = operation === 'activate';
        const { error } = await service
          .from('shop_products')
          .update({ is_active: isActive, updated_at: new Date().toISOString() })
          .in('id', ids);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      } else if (operation === 'category' && typeof payload.category === 'string') {
        const { error } = await service
          .from('shop_products')
          .update({
            category: payload.category,
            category_main: payload.category,
            updated_at: new Date().toISOString(),
          })
          .in('id', ids);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: `BULK_${operation.toUpperCase()}`,
        target_table: 'shop_products',
        target_id: ids[0],
        target_name: `${ids.length} produits`,
      });

      return NextResponse.json({ success: true });
    }

    // ─── 4. PRODUIT : SUPPRESSION DOUCE ──────────────────────────────────────
    if (action === 'product_delete') {
      const id = String(payload.id ?? '');
      const { data: prod } = await service.from('shop_products').select('name').eq('id', id).maybeSingle();
      const { error } = await service
        .from('shop_products')
        .update({ deleted_at: new Date().toISOString(), is_active: false })
        .eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: 'DELETE',
        target_table: 'shop_products',
        target_id: id,
        target_name: String(prod?.name ?? id),
      });

      return NextResponse.json({ success: true });
    }

    // ─── 5. KIT + KIT_ITEMS : CRÉATION / ÉDITION ATOMIQUE ────────────────────
    if (action === 'kit_upsert') {
      const id = typeof payload.id === 'string' && payload.id.length > 0 ? payload.id : undefined;
      const nom = String(payload.nom ?? '').trim();
      if (!nom) return NextResponse.json({ error: 'Le nom du kit est requis' }, { status: 400 });

      const items = Array.isArray(payload.items) ? (payload.items as Array<Record<string, unknown>>) : [];
      const kitRecord = {
        nom,
        slug: String(payload.slug ?? '').trim() || slugifyAdmin(nom),
        description: payload.description ? String(payload.description) : null,
        destination: payload.destination ? String(payload.destination) : 'Monde',
        saison: payload.saison ? String(payload.saison) : '3 Saisons',
        poids_total_g: Math.max(0, Math.round(Number(payload.poids_total_g ?? 0))),
        prix_cents: Math.max(0, Math.round(Number(payload.prix_cents ?? 0))),
        nb_articles: Math.max(items.length, Math.round(Number(payload.nb_articles ?? items.length))),
        difficulte: payload.difficulte ? String(payload.difficulte) : 'Intermédiaire',
        activite: payload.activite ? String(payload.activite) : 'Trek',
        image: payload.image ? String(payload.image) : null,
        alt: payload.alt ? String(payload.alt) : nom,
        tags: Array.isArray(payload.tags) ? payload.tags : [],
        featured: Boolean(payload.featured),
        conseils: Array.isArray(payload.conseils) ? payload.conseils : [],
      };

      let kitId = id;
      if (kitId) {
        const { error } = await service.from('kits').update(kitRecord).eq('id', kitId);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        await service.from('kit_items').delete().eq('kit_id', kitId);
      } else {
        const { data: created, error } = await service.from('kits').insert(kitRecord).select('id').single();
        if (error || !created) return NextResponse.json({ error: error?.message ?? 'Erreur création kit' }, { status: 400 });
        kitId = String(created.id);
      }

      if (items.length > 0 && kitId) {
        const rows = items.map((it, idx) => ({
          kit_id: kitId,
          nom: String(it.nom ?? 'Article'),
          categorie: String(it.categorie ?? 'Équipement'),
          poids_g: Math.max(0, Math.round(Number(it.poids_g ?? 0))),
          prix_cents: Math.max(0, Math.round(Number(it.prix_cents ?? 0))),
          quantite: Math.max(1, Math.round(Number(it.quantite ?? 1))),
          essentiel: it.essentiel !== false,
          slug: String(it.slug ?? slugifyAdmin(String(it.nom ?? 'article'))),
          image: it.image ? String(it.image) : null,
          alt: it.alt ? String(it.alt) : String(it.nom ?? 'Article'),
          sort_order: idx + 1,
        }));
        const { error: itemsErr } = await service.from('kit_items').insert(rows);
        if (itemsErr) return NextResponse.json({ error: itemsErr.message }, { status: 400 });
      }

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: id ? 'UPDATE' : 'CREATE',
        target_table: 'kits',
        target_id: String(kitId),
        target_name: nom,
        new_data: { nb_articles: kitRecord.nb_articles, prix_cents: kitRecord.prix_cents },
      });

      return NextResponse.json({ success: true, id: kitId });
    }

    if (action === 'kit_delete') {
      const id = String(payload.id ?? '');
      await service.from('kit_items').delete().eq('kit_id', id);
      const { error } = await service.from('kits').delete().eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: 'DELETE',
        target_table: 'kits',
        target_id: id,
        target_name: String(payload.nom ?? id),
      });
      return NextResponse.json({ success: true });
    }

    // ─── 6. COMMANDE : STATUT / TRANSPORTEUR / TRACKING ──────────────────────
    if (action === 'order_update') {
      const id = String(payload.id ?? '');
      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof payload.status === 'string') updates.status = payload.status;
      if (payload.carrier !== undefined) updates.carrier = payload.carrier || null;
      if (payload.tracking_url !== undefined) updates.tracking_url = payload.tracking_url || null;
      if (payload.estimated_delivery !== undefined) updates.estimated_delivery = payload.estimated_delivery || null;
      if (payload.notes !== undefined) updates.notes = payload.notes || null;

      const { data, error } = await service.from('orders').update(updates).eq('id', id).select('order_number').single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: 'UPDATE_ORDER',
        target_table: 'orders',
        target_id: id,
        target_name: String(data?.order_number ?? id),
        new_data: updates,
      });

      return NextResponse.json({ success: true });
    }

    // ─── 7. PAYS : MISE À JOUR FICHE PAYS ────────────────────────────────────
    if (action === 'country_update') {
      const id = String(payload.id ?? '');
      const updates: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
        last_researched_at: new Date().toISOString(),
        staleness_days: 0,
      };
      for (const field of ['status', 'pratique_voyage', 'climat', 'budget', 'sante_securite', 'outdoor', 'editorial']) {
        if (payload[field] !== undefined) updates[field] = payload[field];
      }

      const { data, error } = await service
        .from('countries_content')
        .update(updates)
        .eq('id', id)
        .select('country_iso_a2')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: 'UPDATE_COUNTRY',
        target_table: 'countries_content',
        target_id: id,
        target_name: String(data?.country_iso_a2 ?? id),
      });

      return NextResponse.json({ success: true });
    }

    // ─── 8. GUIDES ÉDITORIAUX : CRÉATION / ÉDITION / SUPPRESSION ─────────────
    if (action === 'guide_upsert') {
      const id = typeof payload.id === 'string' && payload.id.length > 0 ? payload.id : undefined;
      const title = String(payload.title ?? '').trim();
      if (!title) return NextResponse.json({ error: 'Titre du guide requis' }, { status: 400 });

      const record = {
        title,
        slug: String(payload.slug ?? '').trim() || slugifyAdmin(title),
        category: payload.category ? String(payload.category) : 'Conseils terrain',
        destination: payload.destination ? String(payload.destination) : 'Général',
        read_time: Math.max(1, Math.round(Number(payload.read_time ?? 6))),
        difficulty: payload.difficulty ? String(payload.difficulty) : 'Intermédiaire',
        image: payload.image ? String(payload.image) : null,
        alt: payload.alt ? String(payload.alt) : title,
        excerpt: payload.excerpt ? String(payload.excerpt) : null,
        tags: Array.isArray(payload.tags) ? payload.tags : [],
        featured: Boolean(payload.featured),
        updated_at: new Date().toISOString(),
      };

      if (id) {
        const { error } = await service.from('guides').update(record).eq('id', id);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      } else {
        const { error } = await service.from('guides').insert({ ...record, author_id: user.id });
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: id ? 'UPDATE' : 'CREATE',
        target_table: 'guides',
        target_id: id ?? record.slug,
        target_name: title,
      });

      return NextResponse.json({ success: true });
    }

    if (action === 'guide_delete') {
      const id = String(payload.id ?? '');
      const { error } = await service.from('guides').delete().eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: 'DELETE',
        target_table: 'guides',
        target_id: id,
        target_name: String(payload.title ?? id),
      });
      return NextResponse.json({ success: true });
    }

    // ─── 9. MEMBRES : RÔLE & SCORE DE CONFIANCE ──────────────────────────────
    if (action === 'user_update') {
      const id = String(payload.id ?? '');
      const updates: Record<string, unknown> = {};
      if (typeof payload.role === 'string') updates.role = payload.role;
      if (payload.trust_score !== undefined) {
        updates.trust_score = Math.min(100, Math.max(0, Math.round(Number(payload.trust_score))));
      }

      const { data, error } = await service
        .from('user_profiles')
        .update(updates)
        .eq('id', id)
        .select('email, full_name')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: 'USER_ROLE_TRUST',
        target_table: 'user_profiles',
        target_id: id,
        target_name: String(data?.full_name || data?.email || id),
        new_data: updates,
      });

      return NextResponse.json({ success: true });
    }

    // ─── 10. MODÉRATION & CONTRIBUTIONS EN 1 CLIC ────────────────────────────
    if (action === 'moderation_resolve') {
      const id = String(payload.id ?? '');
      const source = String(payload.source ?? '');
      const approve = Boolean(payload.approve);

      if (source === 'post_report') {
        const { error } = await service
          .from('post_reports')
          .update({
            status: approve ? 'resolved' : 'dismissed',
            resolved_at: new Date().toISOString(),
            resolved_by: user.id,
          })
          .eq('id', id);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      } else if (source === 'club_report') {
        const { error } = await service
          .from('club_reports')
          .update({ status: approve ? 'resolved' : 'dismissed' })
          .eq('id', id);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      } else if (source === 'contribution') {
        const { error: rpcErr } = await supabase.rpc('process_pending_contribution', {
          p_contribution_id: id,
          p_approve: approve,
          p_reason: approve ? null : 'Refusé depuis le cockpit admin',
        });
        if (rpcErr) {
          const { error: fallbackErr } = await service
            .from('pending_contributions')
            .update({
              status: approve ? 'approved' : 'rejected',
              validated_at: new Date().toISOString(),
              rejection_reason: approve ? null : 'Refusé depuis le cockpit admin',
            })
            .eq('id', id);
          if (fallbackErr) return NextResponse.json({ error: fallbackErr.message }, { status: 400 });
        }
      }

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: approve ? 'APPROVE' : 'REJECT',
        target_table: source,
        target_id: id,
        target_name: `${source} #${id.slice(0, 8)}`,
      });

      return NextResponse.json({ success: true });
    }

    // ─── 11. FEATURE FLAGS ───────────────────────────────────────────────────
    if (action === 'feature_flag_update') {
      const flagId = String(payload.flag_id ?? '');
      const percentage = Math.min(100, Math.max(0, Math.round(Number(payload.percentage ?? 0))));
      const { error } = await service
        .from('feature_flag_cohorts')
        .update({ percentage, updated_by: user.id, updated_at: new Date().toISOString() })
        .eq('flag_id', flagId);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await writeAuditLog(service, {
        admin_email: adminEmail,
        action: 'FLAG_UPDATE',
        target_table: 'feature_flag_cohorts',
        target_id: flagId,
        target_name: `${flagId} (${percentage}%)`,
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Action non prise en charge' }, { status: 400 });
  } catch (err) {
    console.error('[api/admin/entities] error:', err);
    return NextResponse.json({ error: 'Erreur serveur inattendue' }, { status: 500 });
  }
}
