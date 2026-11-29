'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  Truck,
  Upload,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type {
  AdminCountry,
  AdminDrawerState,
  AdminGuide,
  AdminKit,
  AdminOrder,
  AdminShopProduct,
  AdminSnapshot,
  AdminUserProfile,
} from '@/features/admin/types';
import {
  SUPPORTED_CARRIERS,
  buildCarrierTrackingPrefill,
  computeGuideMarkdownMetrics,
  computeKitFromSelectedProducts,
  prefillGuideFromCountry,
  prefillKitFromCountry,
  prefillProductDerivedFields,
  resolveCountryDisplayName,
} from '@/features/admin/engine/prefillEngine';
import { AdminSlideOver } from '@/features/admin/ui/AdminPrimitives';

const PRODUCT_CATEGORIES = [
  'Sacs à dos',
  'Tentes & Bivouac',
  'Couchage',
  'Vêtements techniques',
  'Chaussures',
  'Cuisine & Hydratation',
  'Électronique & Orientation',
  'Sécurité & Pharmacie',
  'Équipement du sac',
];

const CLIMATE_OPTIONS = ['3 saisons', 'Alpin / Froid', 'Hiver', 'Tropical', 'Aride / Désert', 'Humide'];

export function AdminEntityDrawers({
  drawer,
  snapshot,
  busy,
  onClose,
  onOpenDrawer,
  onMutate,
  onConfirmWireOrder,
  onNotify,
}: {
  drawer: AdminDrawerState;
  snapshot: AdminSnapshot;
  busy: boolean;
  onClose: () => void;
  onOpenDrawer: (next: AdminDrawerState) => void;
  onMutate: (action: string, payload: Record<string, unknown>, successMsg: string) => Promise<boolean>;
  onConfirmWireOrder: (orderId: string) => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}) {
  if (drawer.kind === 'closed') return null;

  if (drawer.kind === 'product') {
    return (
      <ProductDrawerContent
        initialProduct={drawer.product}
        isNew={Boolean(drawer.isNew)}
        sourceLabel={drawer.sourceLabel}
        snapshot={snapshot}
        busy={busy}
        onClose={onClose}
        onOpenDrawer={onOpenDrawer}
        onMutate={onMutate}
        onNotify={onNotify}
      />
    );
  }

  if (drawer.kind === 'kit') {
    return (
      <KitDrawerContent
        initialKit={drawer.kit}
        preselectedProductIds={drawer.preselectedProductIds}
        isNew={Boolean(drawer.isNew)}
        sourceLabel={drawer.sourceLabel}
        snapshot={snapshot}
        busy={busy}
        onClose={onClose}
        onMutate={onMutate}
      />
    );
  }

  if (drawer.kind === 'order') {
    return (
      <OrderDrawerContent
        order={drawer.order}
        snapshot={snapshot}
        busy={busy}
        onClose={onClose}
        onOpenDrawer={onOpenDrawer}
        onMutate={onMutate}
        onConfirmWireOrder={onConfirmWireOrder}
      />
    );
  }

  if (drawer.kind === 'country') {
    return (
      <CountryDrawerContent
        country={drawer.country}
        snapshot={snapshot}
        busy={busy}
        onClose={onClose}
        onOpenDrawer={onOpenDrawer}
        onMutate={onMutate}
      />
    );
  }

  if (drawer.kind === 'guide') {
    return (
      <GuideDrawerContent
        initialGuide={drawer.guide}
        isNew={Boolean(drawer.isNew)}
        sourceLabel={drawer.sourceLabel}
        snapshot={snapshot}
        busy={busy}
        onClose={onClose}
        onMutate={onMutate}
      />
    );
  }

  if (drawer.kind === 'user') {
    return (
      <UserDrawerContent
        user={drawer.user}
        snapshot={snapshot}
        busy={busy}
        onClose={onClose}
        onOpenDrawer={onOpenDrawer}
        onMutate={onMutate}
      />
    );
  }

  return null;
}

/* ───────────────────────────────────────────────────────────────────────────
   1. TIROIR PRODUIT (Préremplissage live SKU / Slug / TVA / Marge / SEO / Clone)
   ─────────────────────────────────────────────────────────────────────────── */
function ProductDrawerContent({
  initialProduct,
  isNew,
  sourceLabel,
  snapshot,
  busy,
  onClose,
  onOpenDrawer,
  onMutate,
  onNotify,
}: {
  initialProduct?: Partial<AdminShopProduct>;
  isNew: boolean;
  sourceLabel?: string;
  snapshot: AdminSnapshot;
  busy: boolean;
  onClose: () => void;
  onOpenDrawer: (next: AdminDrawerState) => void;
  onMutate: (action: string, payload: Record<string, unknown>, successMsg: string) => Promise<boolean>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}) {
  const [draft, setDraft] = useState<Partial<AdminShopProduct>>(() => ({
    brand: 'Le Kit du Voyageur',
    category_main: 'Sacs à dos',
    category_sub: 'Trekking',
    price_eur: 149,
    vat_rate: 20,
    stock: 12,
    min_stock: 3,
    weight_g: 680,
    warranty: '2 ans',
    essentiality: 'Recommandé',
    score_kdv: 88,
    is_active: true,
    climates_array: ['3 saisons'],
    ...initialProduct,
  }));
  const [uploading, setUploading] = useState(false);

  const computed = useMemo(() => prefillProductDerivedFields(draft), [draft]);

  const applyFullAutoPrefill = () => {
    const res = prefillProductDerivedFields(draft, { overwriteAutoFields: true });
    setDraft(res.draft);
    onNotify('Champs dérivés (SKU, slug, marge, SEO, tags) préremplis');
  };

  const handleCloneTemplate = (templateId: string) => {
    const tpl = snapshot.products.find((p) => p.id === templateId);
    if (!tpl) return;
    setDraft({
      ...tpl,
      id: undefined,
      name: `${tpl.name} (Variante)`,
      slug: '',
      product_id: '',
      stock: tpl.stock || 10,
    });
    onNotify(`Prérempli depuis « ${tpl.name} »`);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop() || 'webp';
      const path = `admin/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage.from('product-images').upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      setDraft((prev) => ({ ...prev, image: data.publicUrl }));
      onNotify('Visuel téléversé dans product-images');
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Échec upload image', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    const finalDraft = prefillProductDerivedFields(draft).draft;
    const ok = await onMutate(
      'product_upsert',
      finalDraft as Record<string, unknown>,
      isNew ? 'Produit créé dans le catalogue' : 'Produit mis à jour',
    );
    if (ok) onClose();
  };

  return (
    <AdminSlideOver
      open
      onClose={onClose}
      badge={sourceLabel ? `Prérempli · ${sourceLabel}` : isNew ? 'Nouveau produit' : 'Fiche produit'}
      title={draft.name?.trim() || 'Nouveau produit outdoor'}
      subtitle={`SKU ${computed.draft.product_id} · /${computed.draft.slug}`}
      footer={
        <>
          <div className="flex items-center gap-2">
            {!isNew && draft.id && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onOpenDrawer({
                      kind: 'kit',
                      isNew: true,
                      preselectedProductIds: [String(draft.id)],
                      sourceLabel: draft.name || 'Produit',
                    })
                  }
                  className="adm-ghost-pill"
                >
                  <ArrowUpRight size={13.5} /> Créer un Kit avec ce produit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await onMutate('product_delete', { id: draft.id }, 'Produit archivé');
                    if (ok) onClose();
                  }}
                  className="adm-ghost-pill !text-[#7A2929]"
                >
                  <Trash2 size={13.5} /> Archiver
                </button>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="adm-ghost-pill">
              Annuler
            </button>
            <button type="button" disabled={busy} onClick={handleSave} className="adm-ink-pill">
              <Check size={14} /> {busy ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-5">
        {/* Barre de préremplissage en 1 clic */}
        <div className="rounded-2xl bg-[#F4F3FA] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[#242424]">
              Préremplissage rapide depuis un modèle existant
            </span>
            <button type="button" onClick={applyFullAutoPrefill} className="adm-badge-lavender-soft cursor-pointer">
              <Sparkles size={12} /> Recalculer SKU, TVA &amp; SEO
            </button>
          </div>
          <select
            defaultValue=""
            onChange={(e) => e.target.value && handleCloneTemplate(e.target.value)}
            className="adm-select mt-2 !py-2 !text-[12.5px]"
          >
            <option value="">Choisir un produit du catalogue comme base…</option>
            {snapshot.products.slice(0, 30).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.price_eur} € ({p.weight_g} g)
              </option>
            ))}
          </select>
        </div>

        {/* Bandeau de métriques calculées en direct */}
        <div className="grid grid-cols-4 gap-2.5">
          <div className="rounded-2xl bg-white p-3 shadow-[0_2px_8px_rgba(36,36,36,0.03)]">
            <p className="text-[10.5px] text-[#8D8D9B]">Prix HT</p>
            <p className="mt-0.5 text-[16px] font-medium text-[#242424]">{computed.priceHtEur} €</p>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-[0_2px_8px_rgba(36,36,36,0.03)]">
            <p className="text-[10.5px] text-[#8D8D9B]">Marge nette</p>
            <p className="mt-0.5 text-[16px] font-medium text-[#3E378B]">
              {computed.marginEur} € ({computed.marginPct}%)
            </p>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-[0_2px_8px_rgba(36,36,36,0.03)]">
            <p className="text-[10.5px] text-[#8D8D9B]">Économie client</p>
            <p className="mt-0.5 text-[16px] font-medium text-[#242424]">{computed.draft.savings ?? 0} €</p>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-[0_2px_8px_rgba(36,36,36,0.03)]">
            <p className="text-[10.5px] text-[#8D8D9B]">Format bagage</p>
            <p className="mt-0.5 text-[14px] font-medium text-[#242424]">
              {computed.draft.cabin_compatible ? 'Cabine OK' : 'Soute / Trek'}
            </p>
          </div>
        </div>

        {/* Identité produit */}
        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Marque</label>
            <input
              className="adm-input"
              value={draft.brand ?? ''}
              onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
              placeholder="Osprey, MSR, Sea to Summit…"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Modèle</label>
            <input
              className="adm-input"
              value={draft.model ?? ''}
              onChange={(e) => {
                const model = e.target.value;
                setDraft((prev) => ({
                  ...prev,
                  model,
                  name: isNew || !prev.name ? `${prev.brand || ''} ${model}`.trim() : prev.name,
                }));
              }}
              placeholder="Exos 58L"
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Nom complet affiché</label>
            <input
              className="adm-input"
              value={draft.name ?? ''}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="Sac à dos Osprey Exos 58L"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Catégorie principale</label>
            <select
              className="adm-select"
              value={draft.category_main ?? draft.category ?? 'Sacs à dos'}
              onChange={(e) =>
                setDraft({ ...draft, category: e.target.value, category_main: e.target.value })
              }
            >
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Sous-catégorie</label>
            <input
              className="adm-input"
              value={draft.category_sub ?? ''}
              onChange={(e) => setDraft({ ...draft, category_sub: e.target.value })}
              placeholder="Ultraléger, 4 saisons…"
            />
          </div>
        </div>

        {/* Tarification, Stock & Poids */}
        <div className="grid grid-cols-3 gap-3.5">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Prix TTC (€)</label>
            <input
              type="number"
              step="0.01"
              className="adm-input"
              value={draft.price_eur ?? 0}
              onChange={(e) => setDraft({ ...draft, price_eur: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Prix barré (€)</label>
            <input
              type="number"
              step="0.01"
              className="adm-input"
              value={draft.original_price ?? ''}
              onChange={(e) =>
                setDraft({ ...draft, original_price: e.target.value ? Number(e.target.value) : null })
              }
              placeholder="Optionnel"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Coût d&apos;achat HT (€)</label>
            <input
              type="number"
              step="0.01"
              className="adm-input"
              value={draft.cost_price_eur ?? ''}
              onChange={(e) =>
                setDraft({ ...draft, cost_price_eur: e.target.value ? Number(e.target.value) : null })
              }
              placeholder="Auto (58%)"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Stock disponible</label>
            <input
              type="number"
              className="adm-input"
              value={draft.stock ?? 0}
              onChange={(e) => setDraft({ ...draft, stock: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Seuil alerte stock</label>
            <input
              type="number"
              className="adm-input"
              value={draft.min_stock ?? 3}
              onChange={(e) => setDraft({ ...draft, min_stock: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Poids (grammes)</label>
            <input
              type="number"
              className="adm-input"
              value={draft.weight_g ?? 0}
              onChange={(e) => setDraft({ ...draft, weight_g: Number(e.target.value) })}
            />
          </div>
        </div>

        {/* Climats compatibles (interconnectés aux Kits & Pays) */}
        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-[#595966]">
            Climats compatibles (alimente automatiquement le constructeur de Kits &amp; Pays)
          </label>
          <div className="flex flex-wrap gap-2">
            {CLIMATE_OPTIONS.map((clim) => {
              const selected = (draft.climates_array ?? []).includes(clim);
              return (
                <button
                  key={clim}
                  type="button"
                  onClick={() => {
                    const curr = draft.climates_array ?? [];
                    setDraft({
                      ...draft,
                      climates_array: selected ? curr.filter((x) => x !== clim) : [...curr, clim],
                    });
                  }}
                  className={selected ? 'adm-badge-lavender-soft' : 'adm-badge-neutral'}
                >
                  {clim}
                </button>
              );
            })}
          </div>
        </div>

        {/* Visuel + Upload Storage */}
        <div className="rounded-2xl border border-[rgba(36,36,36,0.07)] bg-white p-3.5">
          <div className="flex items-center gap-3.5">
            {draft.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={draft.image}
                alt={draft.name || ''}
                className="h-16 w-16 shrink-0 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#F4F3FA] text-[11px] text-[#8D8D9B]">
                Aperçu
              </div>
            )}
            <div className="flex-1 space-y-2">
              <input
                className="adm-input !py-2 !text-[12.5px]"
                value={draft.image ?? ''}
                onChange={(e) => setDraft({ ...draft, image: e.target.value })}
                placeholder="URL de l'image ou téléverser ci-dessous…"
              />
              <label className="adm-ghost-pill inline-flex cursor-pointer !bg-[#F4F3FA] !px-3 !py-1.5">
                <Upload size={12.5} />
                <span>{uploading ? 'Téléversement…' : 'Téléverser vers Supabase Storage'}</span>
                <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
              </label>
            </div>
          </div>
        </div>

        {/* Argumentaire terrain & SEO auto */}
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#595966]">
            Pourquoi ce choix LKDV (argumentaire terrain)
          </label>
          <textarea
            rows={3}
            className="adm-textarea"
            value={draft.description_why ?? ''}
            onChange={(e) => setDraft({ ...draft, description_why: e.target.value })}
            placeholder="Expliquez la valeur terrain, la résistance et le ratio poids/confort…"
          />
        </div>
      </div>
    </AdminSlideOver>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   2. CONSTRUCTEUR DE KIT INTERCONNECTÉ (Agrégation auto depuis shop_products & Pays)
   ─────────────────────────────────────────────────────────────────────────── */
function KitDrawerContent({
  initialKit,
  preselectedProductIds,
  isNew,
  sourceLabel,
  snapshot,
  busy,
  onClose,
  onMutate,
}: {
  initialKit?: Partial<AdminKit>;
  preselectedProductIds?: string[];
  isNew: boolean;
  sourceLabel?: string;
  snapshot: AdminSnapshot;
  busy: boolean;
  onClose: () => void;
  onMutate: (action: string, payload: Record<string, unknown>, successMsg: string) => Promise<boolean>;
}) {
  const [meta, setMeta] = useState<Partial<AdminKit>>(() => ({
    nom: initialKit?.nom ?? 'Nouveau Kit Expédition',
    slug: initialKit?.slug ?? '',
    destination: initialKit?.destination ?? 'Europe',
    saison: initialKit?.saison ?? '3 Saisons',
    difficulte: initialKit?.difficulte ?? 'Intermédiaire',
    activite: initialKit?.activite ?? 'Trek',
    description: initialKit?.description ?? '',
    featured: initialKit?.featured ?? true,
    image: initialKit?.image ?? null,
    tags: initialKit?.tags ?? [],
    id: initialKit?.id,
  }));

  // Quantités par produit du catalogue
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    if (preselectedProductIds) {
      for (const pid of preselectedProductIds) map[pid] = 1;
    }
    if (initialKit?.items?.length) {
      for (const item of initialKit.items) {
        const matched = snapshot.products.find(
          (p) => p.slug === item.slug || p.name.toLowerCase() === item.nom.toLowerCase(),
        );
        if (matched) map[matched.id] = item.quantite || 1;
      }
    }
    return map;
  });

  const [discountPct, setDiscountPct] = useState(5);
  const [prodFilter, setProdFilter] = useState('');

  const selectedEntries = useMemo(
    () =>
      Object.entries(quantities)
        .filter(([, q]) => q > 0)
        .map(([pid, quantite]) => {
          const product = snapshot.products.find((p) => p.id === pid);
          return product ? { product, quantite } : null;
        })
        .filter((x): x is { product: AdminShopProduct; quantite: number } => Boolean(x)),
    [quantities, snapshot.products],
  );

  const computedKit = useMemo(
    () => computeKitFromSelectedProducts(selectedEntries, meta, discountPct),
    [selectedEntries, meta, discountPct],
  );

  const handlePrefillFromCountryId = (countryId: string) => {
    const country = snapshot.countries.find((c) => c.id === countryId);
    if (!country) return;
    const { kitDraft, recommendedProductIds } = prefillKitFromCountry(country, snapshot.products);
    setMeta((prev) => ({ ...prev, ...kitDraft, id: prev.id }));
    const nextQ: Record<string, number> = {};
    for (const pid of recommendedProductIds) nextQ[pid] = 1;
    setQuantities(nextQ);
  };

  const filteredProducts = useMemo(() => {
    const q = prodFilter.trim().toLowerCase();
    return snapshot.products
      .filter((p) => !q || p.name.toLowerCase().includes(q) || (p.category_main || '').toLowerCase().includes(q))
      .slice(0, 35);
  }, [snapshot.products, prodFilter]);

  const handleSaveKit = async () => {
    const ok = await onMutate(
      'kit_upsert',
      {
        ...computedKit,
        id: meta.id,
      } as Record<string, unknown>,
      isNew ? 'Kit composé et publié' : 'Kit mis à jour avec ses articles',
    );
    if (ok) onClose();
  };

  return (
    <AdminSlideOver
      open
      onClose={onClose}
      badge={sourceLabel ? `Prérempli · ${sourceLabel}` : 'Constructeur de Kit'}
      title={meta.nom || 'Composer un Kit'}
      subtitle={`${computedKit.nb_articles ?? 0} articles · ${((computedKit.poids_total_g ?? 0) / 1000).toFixed(2)} kg · ${Math.round((computedKit.prix_cents ?? 0) / 100)} €`}
      footer={
        <>
          <div>
            {!isNew && meta.id && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await onMutate('kit_delete', { id: meta.id, nom: meta.nom }, 'Kit supprimé');
                  if (ok) onClose();
                }}
                className="adm-ghost-pill !text-[#7A2929]"
              >
                <Trash2 size={13.5} /> Supprimer
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="adm-ghost-pill">
              Annuler
            </button>
            <button type="button" disabled={busy} onClick={handleSaveKit} className="adm-ink-pill">
              <Check size={14} /> {busy ? 'Calcul & sauvegarde…' : 'Enregistrer le Kit'}
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-5">
        {/* Pont Pays -> Kit */}
        <div className="rounded-2xl bg-[#F4F3FA] p-3.5">
          <p className="text-[12px] font-medium text-[#242424]">
            Générer et préremplir automatiquement depuis une Fiche Pays (climat + sélection produits)
          </p>
          <select
            defaultValue=""
            onChange={(e) => e.target.value && handlePrefillFromCountryId(e.target.value)}
            className="adm-select mt-2 !py-2 !text-[12.5px]"
          >
            <option value="">Choisir un pays parmi les {snapshot.countries.length} destinations…</option>
            {snapshot.countries.slice(0, 80).map((c) => (
              <option key={c.id} value={c.id}>
                {resolveCountryDisplayName(c)} ({c.country_iso_a2})
              </option>
            ))}
          </select>
        </div>

        {/* Totaux calculés en direct */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white p-3 shadow-sm">
            <p className="text-[10.5px] text-[#8D8D9B]">Poids cumulé auto</p>
            <p className="mt-0.5 text-[18px] font-medium text-[#242424]">
              {((computedKit.poids_total_g ?? 0) / 1000).toFixed(2)} kg
            </p>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-sm">
            <p className="text-[10.5px] text-[#8D8D9B]">Prix Pack (-{discountPct}%)</p>
            <p className="mt-0.5 text-[18px] font-medium text-[#3E378B]">
              {Math.round((computedKit.prix_cents ?? 0) / 100)} €
            </p>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-sm">
            <p className="text-[10.5px] text-[#8D8D9B]">Articles inclus</p>
            <p className="mt-0.5 text-[18px] font-medium text-[#242424]">{computedKit.nb_articles ?? 0}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Nom du Kit</label>
            <input
              className="adm-input"
              value={meta.nom ?? ''}
              onChange={(e) => setMeta({ ...meta, nom: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Destination cible</label>
            <input
              className="adm-input"
              value={meta.destination ?? ''}
              onChange={(e) => setMeta({ ...meta, destination: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Remise Pack (%)</label>
            <input
              type="number"
              min={0}
              max={40}
              className="adm-input"
              value={discountPct}
              onChange={(e) => setDiscountPct(Number(e.target.value))}
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Description</label>
            <textarea
              rows={2}
              className="adm-textarea"
              value={meta.description ?? ''}
              onChange={(e) => setMeta({ ...meta, description: e.target.value })}
            />
          </div>
        </div>

        {/* Sélecteur visuel des produits du catalogue */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-[12.5px] font-medium text-[#242424]">
              Composer avec les produits du catalogue ({selectedEntries.length} sélectionnés)
            </label>
          </div>
          <input
            className="adm-input mb-2.5 !py-2 !text-[12.5px]"
            placeholder="Filtrer par nom ou catégorie…"
            value={prodFilter}
            onChange={(e) => setProdFilter(e.target.value)}
          />
          <div className="adm-thin-scroll max-h-[250px] space-y-1.5 overflow-y-auto rounded-2xl bg-white p-2.5">
            {filteredProducts.map((p) => {
              const qty = quantities[p.id] ?? 0;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 transition-colors ${
                    qty > 0 ? 'bg-[#D0CCFF]/22' : 'hover:bg-[#F8F8FC]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-[#242424]">{p.name}</p>
                    <p className="text-[11px] text-[#8D8D9B]">
                      {p.category_main || p.category} · {p.weight_g} g · {p.price_eur} €
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setQuantities((prev) => ({ ...prev, [p.id]: Math.max(0, (prev[p.id] ?? 0) - 1) }))
                      }
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F4F3FA] text-[#242424]"
                    >
                      <Minus size={11} />
                    </button>
                    <span className="w-5 text-center text-[12.5px] font-medium text-[#242424]">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQuantities((prev) => ({ ...prev, [p.id]: (prev[p.id] ?? 0) + 1 }))}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D0CCFF]/55 text-[#242424]"
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AdminSlideOver>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   3. INSPECTEUR DE COMMANDE (T38 Virement + Préremplissage Suivi Colis + Ponts)
   ─────────────────────────────────────────────────────────────────────────── */
function OrderDrawerContent({
  order,
  snapshot,
  busy,
  onClose,
  onOpenDrawer,
  onMutate,
  onConfirmWireOrder,
}: {
  order: AdminOrder;
  snapshot: AdminSnapshot;
  busy: boolean;
  onClose: () => void;
  onOpenDrawer: (next: AdminDrawerState) => void;
  onMutate: (action: string, payload: Record<string, unknown>, successMsg: string) => Promise<boolean>;
  onConfirmWireOrder: (orderId: string) => Promise<void>;
}) {
  const [status, setStatus] = useState(order.status);
  const [carrier, setCarrier] = useState(order.carrier || 'Colissimo');
  const [trackingCode, setTrackingCode] = useState('');
  const [trackingUrl, setTrackingUrl] = useState(order.tracking_url || '');
  const [estimatedDelivery, setEstimatedDelivery] = useState(order.estimated_delivery || '');
  const [notes, setNotes] = useState(order.notes || '');

  useEffect(() => {
    if (!trackingCode.trim()) return;
    const prefilled = buildCarrierTrackingPrefill(carrier, trackingCode);
    setTrackingUrl(prefilled.trackingUrl);
    setEstimatedDelivery(prefilled.estimatedDeliveryIso);
    if (status === 'pending' || status === 'confirmed') setStatus('shipped');
  }, [carrier, trackingCode, status]);

  const customerProfile = useMemo(
    () => snapshot.users.find((u) => u.id === order.user_id),
    [snapshot.users, order.user_id],
  );

  const canConfirmWire =
    order.status === 'pending' || (order.payment_method === 'virement' && order.payment_state === 'pending');

  const handleSaveOrder = async () => {
    const ok = await onMutate(
      'order_update',
      {
        id: order.id,
        status,
        carrier,
        tracking_url: trackingUrl,
        estimated_delivery: estimatedDelivery || null,
        notes,
      },
      `Commande ${order.order_number} mise à jour`,
    );
    if (ok) onClose();
  };

  return (
    <AdminSlideOver
      open
      onClose={onClose}
      badge={`Commande · ${order.payment_method || 'CB'}`}
      title={order.order_number}
      subtitle={`Passée le ${new Date(order.created_at).toLocaleDateString('fr-FR')} · Total ${order.total_eur} €`}
      footer={
        <>
          <div>
            {canConfirmWire && (
              <button
                type="button"
                onClick={() => void onConfirmWireOrder(order.id)}
                className="adm-badge-lavender-soft cursor-pointer !px-3.5 !py-2"
              >
                <Check size={13.5} /> Confirmer l&apos;encaissement virement (T38)
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="adm-ghost-pill">
              Fermer
            </button>
            <button type="button" disabled={busy} onClick={handleSaveOrder} className="adm-ink-pill">
              <Truck size={14} /> {busy ? 'Enregistrement…' : 'Enregistrer l’expédition'}
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-5">
        {/* Carte Client interconnectée */}
        <div className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm">
          <div>
            <p className="text-[11px] text-[#8D8D9B]">Client associé</p>
            <p className="text-[15px] font-medium text-[#242424]">{order.customer_name}</p>
            <p className="text-[12px] text-[#595966]">
              {order.customer_email} · Confiance {order.customer_trust}/100
            </p>
          </div>
          {customerProfile && (
            <button
              type="button"
              onClick={() => onOpenDrawer({ kind: 'user', user: customerProfile })}
              className="adm-ghost-pill !bg-[#F4F3FA]"
            >
              Fiche membre <ArrowUpRight size={13} />
            </button>
          )}
        </div>

        {/* Articles commandés reliés au catalogue */}
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="mb-3 text-[12.5px] font-medium text-[#242424]">
            Articles ({order.items.length}) — reliés au stock temps réel
          </p>
          <div className="space-y-2">
            {order.items.map((it, idx) => {
              const linkedProd = snapshot.products.find(
                (p) => p.slug === it.slug || p.name.toLowerCase() === it.name.toLowerCase(),
              );
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl bg-[#F8F8FC] px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-[13px] font-medium text-[#242424]">
                      {it.quantity}× {it.name}
                    </p>
                    <p className="text-[11px] text-[#8D8D9B]">
                      {it.unit_price_eur ?? it.price_eur ?? '—'} € / unité
                      {linkedProd ? ` · Stock actuel : ${linkedProd.stock}` : ''}
                    </p>
                  </div>
                  {linkedProd && (
                    <button
                      type="button"
                      onClick={() => onOpenDrawer({ kind: 'product', product: linkedProd })}
                      className="adm-corner-arrow !h-7 !w-7"
                      title="Ouvrir la fiche produit"
                    >
                      <ArrowUpRight size={12.5} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Préremplissage expédition & transporteur */}
        <div className="rounded-2xl bg-[#F4F3FA] p-4 space-y-3">
          <p className="text-[12.5px] font-medium text-[#242424]">
            Suivi &amp; Expédition (génère automatiquement l&apos;URL transporteur et la date de livraison)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11.5px] text-[#595966]">Statut commande</label>
              <select className="adm-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="pending">En attente</option>
                <option value="confirmed">Confirmée</option>
                <option value="shipped">Expédiée</option>
                <option value="delivered">Livrée</option>
                <option value="cancelled">Annulée</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] text-[#595966]">Transporteur</label>
              <select className="adm-select" value={carrier} onChange={(e) => setCarrier(e.target.value)}>
                {SUPPORTED_CARRIERS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] text-[#595966]">Numéro de colis (préremplit l&apos;URL)</label>
              <input
                className="adm-input"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                placeholder="Ex: 6A192837465FR"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] text-[#595966]">Livraison estimée</label>
              <input
                type="date"
                className="adm-input"
                value={estimatedDelivery ? estimatedDelivery.slice(0, 10) : ''}
                onChange={(e) => setEstimatedDelivery(e.target.value)}
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[11.5px] text-[#595966]">URL de suivi générée</label>
              <input
                className="adm-input"
                value={trackingUrl}
                onChange={(e) => setTrackingUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[11.5px] text-[#595966]">Note logistique interne</label>
              <textarea
                rows={2}
                className="adm-textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Instructions de préparation ou SAV…"
              />
            </div>
          </div>
        </div>
      </div>
    </AdminSlideOver>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   4. TIROIR FICHE PAYS (195 pays réels + Ponts 1-clic vers Kit & Guide)
   ─────────────────────────────────────────────────────────────────────────── */
function CountryDrawerContent({
  country,
  snapshot,
  busy,
  onClose,
  onOpenDrawer,
  onMutate,
}: {
  country: AdminCountry;
  snapshot: AdminSnapshot;
  busy: boolean;
  onClose: () => void;
  onOpenDrawer: (next: AdminDrawerState) => void;
  onMutate: (action: string, payload: Record<string, unknown>, successMsg: string) => Promise<boolean>;
}) {
  const displayName = resolveCountryDisplayName(country);
  const [status, setStatus] = useState(country.status || 'published');
  const [bestPeriod, setBestPeriod] = useState(
    String((country.climat ?? {}).meilleure_periode_trek ?? ''),
  );
  const [generalClimate, setGeneralClimate] = useState(
    String((country.climat ?? {}).climat_general ?? ''),
  );
  const [dailyBudget, setDailyBudget] = useState(
    String((country.budget ?? {}).budget_jour_moyen ?? ''),
  );
  const [weatherRisks, setWeatherRisks] = useState(
    String((country.sante_securite ?? {}).risques_meteo ?? ''),
  );
  const [visaRequired, setVisaRequired] = useState(
    Boolean((country.pratique_voyage ?? {}).visa_requis_fr),
  );

  const handleSave = async () => {
    const ok = await onMutate(
      'country_update',
      {
        id: country.id,
        status,
        climat: {
          ...(country.climat ?? {}),
          meilleure_periode_trek: bestPeriod,
          climat_general: generalClimate,
        },
        budget: {
          ...(country.budget ?? {}),
          budget_jour_moyen: dailyBudget,
        },
        sante_securite: {
          ...(country.sante_securite ?? {}),
          risques_meteo: weatherRisks,
        },
        pratique_voyage: {
          ...(country.pratique_voyage ?? {}),
          visa_requis_fr: visaRequired,
        },
      },
      `Fiche pays ${displayName} actualisée`,
    );
    if (ok) onClose();
  };

  return (
    <AdminSlideOver
      open
      onClose={onClose}
      badge={`Fiche Pays · ISO ${country.country_iso_a2}`}
      title={displayName}
      subtitle={`Slug /${country.slug} · Données synchronisées`}
      footer={
        <>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const { kitDraft, recommendedProductIds } = prefillKitFromCountry(country, snapshot.products);
                onOpenDrawer({
                  kind: 'kit',
                  isNew: true,
                  kit: kitDraft,
                  preselectedProductIds: recommendedProductIds,
                  sourceLabel: displayName,
                });
              }}
              className="adm-badge-lavender-soft cursor-pointer !px-3 !py-1.5"
            >
              <Sparkles size={12.5} /> + Kit {displayName}
            </button>
            <button
              type="button"
              onClick={() => {
                const guideDraft = prefillGuideFromCountry(country, snapshot.kits, snapshot.currentAdminId);
                onOpenDrawer({
                  kind: 'guide',
                  isNew: true,
                  guide: guideDraft,
                  sourceLabel: displayName,
                });
              }}
              className="adm-badge-coral-soft cursor-pointer !px-3 !py-1.5"
            >
              <Copy size={12} /> + Guide {displayName}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="adm-ghost-pill">
              Annuler
            </button>
            <button type="button" disabled={busy} onClick={handleSave} className="adm-ink-pill">
              <Check size={14} /> Enregistrer
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Statut de publication</label>
            <select className="adm-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="published">Publié</option>
              <option value="draft">Brouillon</option>
              <option value="review">À vérifier</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Budget moyen / jour (€)</label>
            <input
              className="adm-input"
              value={dailyBudget}
              onChange={(e) => setDailyBudget(e.target.value)}
              placeholder="Ex: 65"
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Meilleure période Trek &amp; Outdoor</label>
            <input
              className="adm-input"
              value={bestPeriod}
              onChange={(e) => setBestPeriod(e.target.value)}
              placeholder="Ex: Octobre à Novembre, Avril à Mai"
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Climat général</label>
            <textarea
              rows={2}
              className="adm-textarea"
              value={generalClimate}
              onChange={(e) => setGeneralClimate(e.target.value)}
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Risques météo &amp; vigilance terrain</label>
            <textarea
              rows={2}
              className="adm-textarea"
              value={weatherRisks}
              onChange={(e) => setWeatherRisks(e.target.value)}
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 rounded-2xl bg-white p-3.5 text-[13px] text-[#242424]">
          <input
            type="checkbox"
            checked={visaRequired}
            onChange={(e) => setVisaRequired(e.target.checked)}
            className="h-4 w-4 accent-[#3E378B]"
          />
          <span>Visa requis pour les ressortissants français</span>
        </label>
      </div>
    </AdminSlideOver>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   5. ÉDITEUR DE GUIDE (Calcul auto temps lecture & préremplissage Pays)
   ─────────────────────────────────────────────────────────────────────────── */
function GuideDrawerContent({
  initialGuide,
  isNew,
  sourceLabel,
  snapshot,
  busy,
  onClose,
  onMutate,
}: {
  initialGuide?: Partial<AdminGuide>;
  isNew: boolean;
  sourceLabel?: string;
  snapshot: AdminSnapshot;
  busy: boolean;
  onClose: () => void;
  onMutate: (action: string, payload: Record<string, unknown>, successMsg: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<Partial<AdminGuide>>(() => ({
    title: '',
    category: 'Checklist',
    destination: 'Général',
    difficulty: 'Intermédiaire',
    read_time: 6,
    excerpt: '',
    image: 'https://images.unsplash.com/photo-1501555088652-021faa106b9b?w=800',
    featured: false,
    tags: ['trek', 'équipement'],
    ...initialGuide,
  }));
  const [markdownDraft, setMarkdownDraft] = useState('');

  const metrics = useMemo(
    () => computeGuideMarkdownMetrics(draft.title || '', markdownDraft, draft.excerpt),
    [draft.title, markdownDraft, draft.excerpt],
  );

  const handlePrefillCountry = (countryId: string) => {
    const c = snapshot.countries.find((x) => x.id === countryId);
    if (!c) return;
    const pre = prefillGuideFromCountry(c, snapshot.kits, snapshot.currentAdminId);
    setDraft((prev) => ({ ...prev, ...pre, id: prev.id }));
  };

  const handleSave = async () => {
    const ok = await onMutate(
      'guide_upsert',
      {
        ...draft,
        slug: draft.slug || metrics.slug,
        read_time: markdownDraft.trim() ? metrics.readTimeMin : draft.read_time,
        excerpt: draft.excerpt || metrics.excerpt,
      } as Record<string, unknown>,
      isNew ? 'Guide publié' : 'Guide mis à jour',
    );
    if (ok) onClose();
  };

  return (
    <AdminSlideOver
      open
      onClose={onClose}
      badge={sourceLabel ? `Prérempli · ${sourceLabel}` : isNew ? 'Nouveau guide' : 'Guide éditorial'}
      title={draft.title || 'Rédiger un guide'}
      subtitle={`/${draft.slug || metrics.slug} · Lecture estimée : ${
        markdownDraft.trim() ? metrics.readTimeMin : draft.read_time ?? 6
      } min`}
      footer={
        <>
          <div>
            {!isNew && draft.id && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await onMutate('guide_delete', { id: draft.id, title: draft.title }, 'Guide supprimé');
                  if (ok) onClose();
                }}
                className="adm-ghost-pill !text-[#7A2929]"
              >
                <Trash2 size={13.5} /> Supprimer
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="adm-ghost-pill">
              Annuler
            </button>
            <button type="button" disabled={busy} onClick={handleSave} className="adm-ink-pill">
              <Check size={14} /> {busy ? 'Publication…' : 'Publier le guide'}
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#F4F3FA] p-3.5">
          <p className="text-[12px] font-medium text-[#242424]">
            Préremplir automatiquement depuis une Fiche Pays
          </p>
          <select
            defaultValue=""
            onChange={(e) => e.target.value && handlePrefillCountry(e.target.value)}
            className="adm-select mt-2 !py-2 !text-[12.5px]"
          >
            <option value="">Choisir une destination…</option>
            {snapshot.countries.slice(0, 80).map((c) => (
              <option key={c.id} value={c.id}>
                {resolveCountryDisplayName(c)} ({c.country_iso_a2})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div className="col-span-2">
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Titre du guide</label>
            <input
              className="adm-input"
              value={draft.title ?? ''}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Catégorie</label>
            <select
              className="adm-select"
              value={draft.category ?? 'Checklist'}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
            >
              <option value="Checklist">Checklist</option>
              <option value="Destination">Destination</option>
              <option value="Guide d'achat">Guide d&apos;achat</option>
              <option value="Sécurité & Terrain">Sécurité &amp; Terrain</option>
              <option value="Bivouac">Bivouac</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Destination</label>
            <input
              className="adm-input"
              value={draft.destination ?? ''}
              onChange={(e) => setDraft({ ...draft, destination: e.target.value })}
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Extrait / Chapeau</label>
            <textarea
              rows={2}
              className="adm-textarea"
              value={draft.excerpt ?? ''}
              onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">
              Brouillon Markdown (calcule automatiquement le temps de lecture)
            </label>
            <textarea
              rows={5}
              className="adm-textarea"
              value={markdownDraft}
              onChange={(e) => setMarkdownDraft(e.target.value)}
              placeholder="# Introduction&#10;Rédigez ou collez vos notes pour calculer automatiquement la durée de lecture et l'extrait…"
            />
          </div>
        </div>
      </div>
    </AdminSlideOver>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   6. INSPECTEUR MEMBRE (Historique commandes croisé + Rôle + Trust Score)
   ─────────────────────────────────────────────────────────────────────────── */
function UserDrawerContent({
  user,
  snapshot,
  busy,
  onClose,
  onOpenDrawer,
  onMutate,
}: {
  user: AdminUserProfile;
  snapshot: AdminSnapshot;
  busy: boolean;
  onClose: () => void;
  onOpenDrawer: (next: AdminDrawerState) => void;
  onMutate: (action: string, payload: Record<string, unknown>, successMsg: string) => Promise<boolean>;
}) {
  const [role, setRole] = useState(user.role || 'user');
  const [trustScore, setTrustScore] = useState(user.trust_score ?? 50);

  const memberOrders = useMemo(
    () => snapshot.orders.filter((o) => o.user_id === user.id),
    [snapshot.orders, user.id],
  );
  const totalSpent = useMemo(
    () => memberOrders.reduce((acc, o) => acc + (o.status !== 'cancelled' ? o.total_eur : 0), 0),
    [memberOrders],
  );

  const handleSave = async () => {
    const ok = await onMutate(
      'user_update',
      { id: user.id, role, trust_score: trustScore },
      'Profil membre mis à jour',
    );
    if (ok) onClose();
  };

  return (
    <AdminSlideOver
      open
      onClose={onClose}
      badge={`Membre · ${user.loyalty_level || 'Explorateur'}`}
      title={user.full_name || user.email || 'Membre LKDV'}
      subtitle={`${user.email || '—'} · Inscrit le ${new Date(user.created_at).toLocaleDateString('fr-FR')}`}
      footer={
        <>
          <span className="text-[12px] text-[#8D8D9B]">ID : {user.id.slice(0, 8)}…</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="adm-ghost-pill">
              Fermer
            </button>
            <button type="button" disabled={busy} onClick={handleSave} className="adm-ink-pill">
              <Check size={14} /> Enregistrer
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white p-3.5 shadow-sm">
            <p className="text-[11px] text-[#8D8D9B]">Commandes</p>
            <p className="mt-0.5 text-[22px] font-light text-[#242424]">{memberOrders.length}</p>
          </div>
          <div className="rounded-2xl bg-white p-3.5 shadow-sm">
            <p className="text-[11px] text-[#8D8D9B]">Cumul achats</p>
            <p className="mt-0.5 text-[22px] font-light text-[#242424]">{Math.round(totalSpent)} €</p>
          </div>
          <div className="rounded-2xl bg-white p-3.5 shadow-sm">
            <p className="text-[11px] text-[#8D8D9B]">Trust Score</p>
            <p className="mt-0.5 text-[22px] font-light text-[#3E378B]">{trustScore}/100</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 rounded-2xl bg-white p-4 shadow-sm">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">Rôle plateforme</label>
            <select className="adm-select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="user">Membre standard (user)</option>
              <option value="moderateur">Modérateur</option>
              <option value="admin">Administrateur</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#595966]">
              Indice de confiance ({trustScore}/100)
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={trustScore}
              onChange={(e) => setTrustScore(Number(e.target.value))}
              className="mt-3 w-full accent-[#3E378B]"
            />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="mb-2.5 text-[12.5px] font-medium text-[#242424]">
            Historique des commandes de ce membre ({memberOrders.length})
          </p>
          {memberOrders.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-[#8D8D9B]">Aucune commande enregistrée.</p>
          ) : (
            <div className="space-y-2">
              {memberOrders.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => onOpenDrawer({ kind: 'order', order: ord })}
                  className="flex w-full items-center justify-between rounded-xl bg-[#F8F8FC] px-3.5 py-2.5 text-left hover:bg-[#D0CCFF]/20"
                >
                  <div>
                    <p className="text-[13px] font-medium text-[#242424]">{ord.order_number}</p>
                    <p className="text-[11px] text-[#8D8D9B]">
                      {new Date(ord.created_at).toLocaleDateString('fr-FR')} · {ord.status}
                    </p>
                  </div>
                  <span className="text-[13px] font-medium text-[#242424]">{ord.total_eur} € ↗</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminSlideOver>
  );
}
