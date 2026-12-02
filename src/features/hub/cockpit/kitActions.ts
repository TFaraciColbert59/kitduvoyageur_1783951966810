'use server';

import { createClient } from '@/lib/supabase/server';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ToggleKitItemResult =
  | { ok: true; itemId: string; packed: boolean }
  | { ok: false; message: string };

export async function toggleCockpitKitItem(input: {
  tripId: string;
  itemId: string;
  packed: boolean;
}): Promise<ToggleKitItemResult> {
  if (!UUID.test(input.tripId) || !UUID.test(input.itemId)) {
    return { ok: false, message: 'Élément introuvable.' };
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Connexion requise.' };

  const { data, error } = await supabase
    .from('trip_items')
    .update({
      is_packed: input.packed,
      packed_by: input.packed ? user.id : null,
      status: input.packed ? 'packed' : 'needed',
    })
    .eq('id', input.itemId)
    .eq('trip_id', input.tripId)
    .select('id,is_packed')
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: error?.code === '42501'
        ? 'Droits insuffisants pour modifier le kit de ce voyage.'
        : 'Impossible de mettre à jour cet élément.',
    };
  }
  return { ok: true, itemId: data.id, packed: Boolean(data.is_packed) };
}

export type AddKitItemResult =
  | {
      ok: true;
      item: {
        id: string;
        title: string;
        amount: number;
        packed: boolean;
        day?: number | null;
        category?: string | null;
        weightGrams?: number | null;
        shopProductId?: string | null;
        inventoryItemId?: string | null;
      };
    }
  | { ok: false; message: string };

export async function addCockpitKitItem(input: {
  tripId: string;
  itemName: string;
  category?: string | null;
  quantity?: number;
  weightGrams?: number | null;
  shopProductId?: string | null;
  inventoryItemId?: string | null;
  dayNumber?: number | null;
}): Promise<AddKitItemResult> {
  if (!UUID.test(input.tripId)) {
    return { ok: false, message: 'Voyage introuvable.' };
  }
  const cleanName = input.itemName.trim().slice(0, 140);
  if (!cleanName) {
    return { ok: false, message: 'Nom de produit requis.' };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Connexion requise.' };

  const quantity = Math.max(1, Math.min(99, Math.round(input.quantity ?? 1)));
  const weightGrams =
    typeof input.weightGrams === 'number' && Number.isFinite(input.weightGrams) && input.weightGrams >= 0
      ? Math.round(input.weightGrams)
      : null;

  const insertPayload: Record<string, unknown> = {
    trip_id: input.tripId,
    item_name: cleanName,
    category: input.category?.trim() || 'Divers',
    quantity,
    weight_grams: weightGrams,
    is_packed: false,
    status: 'needed',
    day_number: input.dayNumber ?? null,
    shop_product_id: input.shopProductId && UUID.test(input.shopProductId) ? input.shopProductId : null,
    inventory_item_id: input.inventoryItemId && UUID.test(input.inventoryItemId) ? input.inventoryItemId : null,
  };

  let res = await supabase
    .from('trip_items')
    .insert(insertPayload)
    .select('id,item_name,category,quantity,weight_grams,is_packed,day_number,shop_product_id,inventory_item_id')
    .single();

  if (res.error && (res.error.code === '42703' || res.error.code === 'PGRST204')) {
    const fallbackPayload = {
      trip_id: input.tripId,
      item_name: cleanName,
      category: input.category?.trim() || 'Divers',
      quantity,
      weight_grams: weightGrams,
      is_packed: false,
      status: 'needed',
    };
    res = await supabase
      .from('trip_items')
      .insert(fallbackPayload)
      .select('id,item_name,category,quantity,weight_grams,is_packed')
      .single() as typeof res;
  }

  if (res.error || !res.data) {
    return {
      ok: false,
      message:
        res.error?.code === '42501'
          ? 'Droits insuffisants pour ajouter un produit à ce voyage.'
          : 'Impossible d’ajouter ce produit au voyage.',
    };
  }

  return {
    ok: true,
    item: {
      id: res.data.id,
      title: res.data.item_name,
      amount: Number(res.data.quantity ?? quantity),
      packed: Boolean(res.data.is_packed),
      day: (res.data as { day_number?: number | null }).day_number ?? null,
      category: res.data.category ?? input.category ?? null,
      weightGrams: res.data.weight_grams != null ? Number(res.data.weight_grams) : weightGrams,
      shopProductId: (res.data as { shop_product_id?: string | null }).shop_product_id ?? input.shopProductId ?? null,
      inventoryItemId:
        (res.data as { inventory_item_id?: string | null }).inventory_item_id ?? input.inventoryItemId ?? null,
    },
  };
}

export async function removeCockpitKitItem(input: {
  tripId: string;
  itemId: string;
}): Promise<{ ok: true; itemId: string } | { ok: false; message: string }> {
  if (!UUID.test(input.tripId) || !UUID.test(input.itemId)) {
    return { ok: false, message: 'Élément introuvable.' };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Connexion requise.' };

  const { error } = await supabase
    .from('trip_items')
    .delete()
    .eq('id', input.itemId)
    .eq('trip_id', input.tripId);

  if (error) {
    return {
      ok: false,
      message:
        error.code === '42501'
          ? 'Droits insuffisants pour retirer cet équipement.'
          : 'Impossible de retirer cet équipement.',
    };
  }
  return { ok: true, itemId: input.itemId };
}
