import { NextRequest, NextResponse } from 'next/server';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { createClient as createServerClient } from '@/lib/supabase/server';
import {
  buildStripeCheckoutMetadata,
  StripeCartItemRef,
} from '@/features/checkout/stripeMetadata';
import { clientIpFromHeaders } from '@/lib/rate-limit/clientIp';
import { verifyKitRef, KIT_REF_COOKIE } from '@/features/kits/kitRef';

// Rate limiting: simple in-memory store (use Redis in production)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string, limit = 10, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count++;
  return true;
}

interface CartItem {
  id: string;
  name: string;
  priceEur: number;
  quantity: number;
  image?: string;
  type?: 'product' | 'kit';
}

interface ValidatedItem {
  id: string;
  name: string;
  unitAmount: number;
  quantity: number;
  image?: string;
}

let serviceClientCache: SupabaseClient | null = null;
function getServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Configuration serveur manquante');
  }
  if (!serviceClientCache) {
    serviceClientCache = createClient(supabaseUrl, supabaseKey);
  }
  return serviceClientCache;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseCartItems(raw: unknown): CartItem[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const parsed: CartItem[] = [];
  for (const entry of raw) {
    if (!isPlainObject(entry)) return null;
    if (typeof entry.id !== 'string' || entry.id.trim().length === 0) return null;
    if (typeof entry.priceEur !== 'number' || !Number.isFinite(entry.priceEur) || entry.priceEur < 0) return null;
    if (typeof entry.quantity !== 'number' || !Number.isInteger(entry.quantity) || entry.quantity <= 0) return null;
    if (entry.name !== undefined && typeof entry.name !== 'string') return null;
    if (entry.image !== undefined && typeof entry.image !== 'string') return null;
    if (entry.type !== undefined && entry.type !== 'product' && entry.type !== 'kit') return null;
    const id = entry.id.trim();
    parsed.push({
      id,
      name: typeof entry.name === 'string' && entry.name.trim().length > 0 ? entry.name : id,
      priceEur: entry.priceEur,
      quantity: entry.quantity,
      image: entry.image,
      type: entry.type,
    });
  }
  return parsed;
}

async function loadCanonicalIds(
  supabase: SupabaseClient,
  uniqueIds: string[],
): Promise<{ canonicalIds: Set<string>; supportsBatchIn: boolean }> {
  const canonicalIds = new Set<string>();
  const selectQuery = supabase.from('shop_products').select('id') as unknown as {
    in?: (column: string, values: string[]) => PromiseLike<{ data: unknown; error: unknown }>;
    eq: (column: string, value: string) => {
      maybeSingle: () => PromiseLike<{ data: unknown; error: unknown }>;
    };
  };

  if (typeof selectQuery.in === 'function') {
    const { data: canonicalRows, error: canonicalError } = await selectQuery.in('id', uniqueIds);
    if (canonicalError) {
      console.error('[checkout] canonical inventory lookup failed', canonicalError);
    } else {
      for (const row of (canonicalRows ?? []) as Array<{ id: string }>) {
        canonicalIds.add(row.id);
      }
    }
    return { canonicalIds, supportsBatchIn: true };
  }

  for (let i = 0; i < uniqueIds.length; i++) {
    const id = uniqueIds[i];
    const query = i === 0 ? selectQuery : supabase.from('shop_products').select('id');
    const { data: canonical, error: canonicalError } = await query
      .eq('id', id)
      .maybeSingle();
    if (canonicalError) {
      console.error('[checkout] canonical inventory lookup failed', canonicalError);
    } else if (canonical) {
      canonicalIds.add(id);
    }
  }
  return { canonicalIds, supportsBatchIn: false };
}

async function validatePrices(items: CartItem[]): Promise<{ valid: boolean; errors: string[]; validatedItems: ValidatedItem[] }> {
  const supabase = getServiceClient();
  const errors: string[] = [];
  const validatedItems: ValidatedItem[] = [];
  if (items.length === 0) return { valid: true, errors, validatedItems };

  const uniqueIds = Array.from(new Set(items.map((item) => item.id)));
  const { canonicalIds, supportsBatchIn } = await loadCanonicalIds(supabase, uniqueIds);

  const validCanonicalIds = uniqueIds.filter((id) => canonicalIds.has(id));
  if (validCanonicalIds.length === 0) {
    for (const item of items) {
      errors.push(`Cet article est temporairement indisponible : ${item.name}`);
    }
    return { valid: false, errors, validatedItems };
  }

  const activeProductById = new Map<string, { price_eur: unknown; name: string | null }>();
  const availableProductById = new Map<string, { price_eur: unknown; name: string | null }>();
  const kitById = new Map<string, { prix_cents: number; nom: string | null }>();

  if (supportsBatchIn) {
    const [{ data: productRows, error: productError }, { data: kitRows, error: kitError }] =
      await Promise.all([
        supabase
          .from('products')
          .select('id, price_eur, name, is_active, available')
          .in('id', validCanonicalIds),
        supabase.from('kits').select('id, prix_cents, nom').in('id', validCanonicalIds),
      ]);
    if (productError) {
      console.error('[checkout] products lookup failed', productError);
    }
    if (kitError) {
      console.error('[checkout] kits lookup failed', kitError);
    }
    for (const row of (productRows ?? []) as Array<{
      id: string;
      price_eur: unknown;
      name: string | null;
      is_active?: boolean | null;
      available?: boolean | null;
    }>) {
      if (row.is_active) activeProductById.set(row.id, row);
      if (row.available) availableProductById.set(row.id, row);
    }
    for (const row of (kitRows ?? []) as Array<{ id: string; prix_cents: number; nom: string | null }>) {
      kitById.set(row.id, row);
    }
  } else {
    for (const id of validCanonicalIds) {
      const { data: product, error: productError } = await supabase
        .from('products')
        .select('price_eur, name')
        .eq('id', id)
        .eq('is_active', true)
        .single();
      if (productError) {
        console.error('[checkout] product lookup failed', productError);
      } else if (product) {
        activeProductById.set(id, product as { price_eur: unknown; name: string | null });
        continue;
      }

      const { data: kit, error: kitError } = await supabase
        .from('kits')
        .select('prix_cents, nom')
        .eq('id', id)
        .single();
      if (kitError) {
        console.error('[checkout] kit lookup failed', kitError);
      } else if (kit) {
        kitById.set(id, kit as { prix_cents: number; nom: string | null });
        continue;
      }

      const { data: shopProduct, error: shopError } = await supabase
        .from('products')
        .select('price_eur, name')
        .eq('id', id)
        .eq('available', true)
        .single();
      if (shopError) {
        console.error('[checkout] available product lookup failed', shopError);
      } else if (shopProduct) {
        availableProductById.set(id, shopProduct as { price_eur: unknown; name: string | null });
      }
    }
  }

  for (const item of items) {
    // The order_items foreign key and stock journal use shop_products. Never
    // charge an otherwise valid legacy kit/catalog row that cannot be fulfilled.
    if (!canonicalIds.has(item.id)) {
      errors.push(`Cet article est temporairement indisponible : ${item.name}`);
      continue;
    }

    const product = activeProductById.get(item.id);
    if (product) {
      const serverPrice = Number(product.price_eur);
      if (Math.abs(serverPrice - item.priceEur) > 0.01) {
        errors.push(`Prix incorrect pour "${item.name}". Attendu: ${serverPrice}€, reçu: ${item.priceEur}€`);
      }
      validatedItems.push({
        id: item.id,
        name: product.name || item.name,
        unitAmount: Math.round(serverPrice * 100),
        quantity: item.quantity,
        image: item.image,
      });
      continue;
    }

    const kit = kitById.get(item.id);
    if (kit) {
      const serverPriceCents = kit.prix_cents;
      const clientPriceCents = Math.round(item.priceEur * 100);
      if (Math.abs(serverPriceCents - clientPriceCents) > 1) {
        const serverPriceEur = serverPriceCents / 100;
        errors.push(`Prix incorrect pour "${item.name}". Attendu: ${serverPriceEur}€, reçu: ${item.priceEur}€`);
      }
      validatedItems.push({
        id: item.id,
        name: kit.nom || item.name,
        unitAmount: serverPriceCents,
        quantity: item.quantity,
        image: item.image,
      });
      continue;
    }

    const shopProduct = availableProductById.get(item.id);
    if (shopProduct) {
      const serverPrice = Number(shopProduct.price_eur);
      if (Math.abs(serverPrice - item.priceEur) > 0.01) {
        errors.push(`Prix incorrect pour "${item.name}". Attendu: ${serverPrice}€, reçu: ${item.priceEur}€`);
      }
      validatedItems.push({
        id: item.id,
        name: shopProduct.name || item.name,
        unitAmount: Math.round(serverPrice * 100),
        quantity: item.quantity,
        image: item.image,
      });
      continue;
    }

    errors.push(`Produit non trouvé: ${item.name} (${item.id})`);
  }

  return { valid: errors.length === 0, errors, validatedItems };
}

export async function POST(request: NextRequest) {
  const ip = clientIpFromHeaders(request.headers);

  if (!checkRateLimit(ip, 5, 60_000)) {
    return NextResponse.json({ error: 'Trop de requêtes. Réessayez dans une minute.' }, { status: 429 });
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey || stripeKey.includes('your-')) {
    return NextResponse.json(
      { error: 'Stripe n\'est pas configuré. Ajoutez STRIPE_SECRET_KEY dans vos variables d\'environnement.' },
      { status: 503 }
    );
  }

  try {
    const rawBody = await request.json().catch(() => null);
    if (!isPlainObject(rawBody)) {
      return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });
    }
    if (Array.isArray(rawBody.items) && rawBody.items.length === 0) {
      return NextResponse.json({ error: 'Panier vide' }, { status: 400 });
    }
    const items = parseCartItems(rawBody.items);
    if (!items) {
      return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });
    }
    const successUrl = typeof rawBody.successUrl === 'string' ? rawBody.successUrl : '';
    const cancelUrl = typeof rawBody.cancelUrl === 'string' ? rawBody.cancelUrl : '';

    // Retour Stripe : seulement une URL de notre site (jamais un domaine client).
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).replace(/\/$/, '');
    const isOurUrl = (value: string) => {
      if (typeof value !== 'string' || !value) return false;
      try {
        const parsedUrl = new URL(value, siteUrl);
        return parsedUrl.origin === new URL(siteUrl).origin;
      } catch {
        return false;
      }
    };
    const safeSuccessUrl = isOurUrl(successUrl) ? successUrl : `${siteUrl}/panier?paiement=succes`;
    const safeCancelUrl = isOurUrl(cancelUrl) ? cancelUrl : `${siteUrl}/panier?paiement=annule`;

    // Validate prices server-side against database
    const validation = await validatePrices(items);
    if (!validation.valid) {
      return NextResponse.json(
        { error: 'Validation des prix échouée', details: validation.errors },
        { status: 400 }
      );
    }

    // ── Metadata : construites UNIQUEMENT depuis les items validés serveur ──
    // user_id vient des cookies (jamais du body client).
    let userId: string | null = null;
    try {
      const authClient = await createServerClient();
      const { data } = await authClient.auth.getUser();
      userId = data?.user?.id ?? null;
    } catch {
      userId = null;
    }

    const refs: StripeCartItemRef[] = validation.validatedItems.map((v) => ({
      id: v.id,
      name: v.name,
      quantity: v.quantity,
    }));
    const plan = buildStripeCheckoutMetadata(userId, refs);

    // Attribution (Lot 6.3) : le cookie lkdv_kit_ref est lu et VÉRIFIÉ ici
    // (signature HMAC, expiration). Invalide/expiré → ignoré silencieusement.
    const kitRefSecret = process.env.KIT_REF_SECRET;
    const kitRefToken = request.cookies.get(KIT_REF_COOKIE)?.value ?? null;
    if (kitRefSecret && kitRefToken) {
      const kitRef = await verifyKitRef(kitRefToken, kitRefSecret);
      if (kitRef) {
        plan.metadata.kit_ref = kitRef.kit_id;
      }
    }

    // Panier trop long pour les metadata Stripe → checkout_intents (service)
    if (plan.needsIntent && plan.intentPayload) {
      const { error: intentError } = await getServiceClient().from('checkout_intents').upsert(
        {
          id: plan.metadata.intent_id,
          user_id: userId,
          payload: plan.intentPayload,
          status: 'pending',
        },
        { onConflict: 'id' }
      );
      if (intentError) throw new Error('Enregistrement du panier de paiement indisponible');
    }

    // Dynamic import to avoid build errors when Stripe is not installed
    const Stripe = (await import('stripe')).default;
    const stripe = new Stripe(stripeKey, { apiVersion: '2025-02-24.acacia' as const });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      locale: 'fr',
      line_items: validation.validatedItems.map((item) => ({
        price_data: {
          currency: 'eur',
          product_data: {
            name: item.name,
            metadata: { product_id: item.id },
            ...(item.image ? { images: [item.image] } : {}),
          },
          unit_amount: item.unitAmount,
        },
        quantity: item.quantity,
      })),
      success_url: safeSuccessUrl,
      cancel_url: safeCancelUrl,
      shipping_address_collection: { allowed_countries: ['FR', 'BE', 'CH', 'LU', 'MC'] },
      metadata: plan.metadata,
    });

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur Stripe inconnue';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
