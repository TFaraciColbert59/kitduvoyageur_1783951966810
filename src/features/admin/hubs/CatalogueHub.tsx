'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Copy,
  Minus,
  PackagePlus,
  Plus,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { AdminDrawerState, AdminShopProduct, AdminSnapshot } from '@/features/admin/types';
import { AdminBentoCard, AdminHeroHeader } from '@/features/admin/ui/AdminPrimitives';

export function CatalogueHub({
  snapshot,
  subTab,
  onSelectSubTab,
  onOpenDrawer,
  onStepProductStock,
  onBulkProducts,
  onImportCsvProducts,
  onExportCatalogCsv,
}: {
  snapshot: AdminSnapshot;
  subTab: string;
  onSelectSubTab: (tab: string) => void;
  onOpenDrawer: (state: AdminDrawerState) => void;
  onStepProductStock: (productId: string, delta: number) => void;
  onBulkProducts: (ids: string[], operation: string, category?: string) => Promise<void>;
  onImportCsvProducts: (file: File) => Promise<void>;
  onExportCatalogCsv: () => void;
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const categories = useMemo(() => {
    const map = new Map<string, { count: number; totalStock: number; avgPrice: number }>();
    for (const p of snapshot.products) {
      const cat = p.category_main || p.category || 'Général';
      const prev = map.get(cat) ?? { count: 0, totalStock: 0, avgPrice: 0 };
      prev.count += 1;
      prev.totalStock += p.stock;
      prev.avgPrice += p.price_eur;
      map.set(cat, prev);
    }
    return Array.from(map.entries()).map(([name, info]) => ({
      name,
      count: info.count,
      totalStock: info.totalStock,
      avgPrice: Math.round(info.avgPrice / Math.max(1, info.count)),
    }));
  }, [snapshot.products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.products.filter((p) => {
      if (categoryFilter !== 'all' && (p.category_main || p.category) !== categoryFilter) return false;
      if (stockFilter === 'out' && p.stock > 0) return false;
      if (stockFilter === 'low' && (p.stock <= 0 || p.stock > (p.min_stock ?? 3))) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        (p.product_id || '').toLowerCase().includes(q) ||
        (p.category_main || p.category).toLowerCase().includes(q)
      );
    });
  }, [snapshot.products, search, categoryFilter, stockFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleComposeKitFromSelection = () => {
    onOpenDrawer({
      kind: 'kit',
      isNew: true,
      preselectedProductIds: Array.from(selectedIds),
      sourceLabel: `${selectedIds.size} produits sélectionnés`,
    });
  };

  const handleCloneProduct = (p: AdminShopProduct) => {
    onOpenDrawer({
      kind: 'product',
      isNew: true,
      product: {
        ...p,
        id: undefined,
        name: `${p.name} (Copie)`,
        slug: '',
        product_id: '',
      },
      sourceLabel: p.name,
    });
  };

  return (
    <div>
      <AdminHeroHeader
        title="Catalogue & Kits"
        subTabs={[
          { id: 'products', label: 'Produits', count: snapshot.products.length },
          { id: 'kits', label: 'Kits composés', count: snapshot.kits.length },
          { id: 'categories', label: 'Catégories', count: categories.length },
          { id: 'movements', label: 'Mouvements de stock', count: snapshot.ops.stockMovements.length },
        ]}
        activeSubTab={subTab}
        onSelectSubTab={onSelectSubTab}
        smartPrefillLabel="Composer un Kit"
        onSmartPrefill={() => onOpenDrawer({ kind: 'kit', isNew: true })}
        onExportCsv={onExportCatalogCsv}
        primaryActionLabel={subTab === 'kits' ? 'Nouveau Kit' : 'Nouveau produit'}
        onPrimaryAction={() =>
          subTab === 'kits'
            ? onOpenDrawer({ kind: 'kit', isNew: true })
            : onOpenDrawer({ kind: 'product', isNew: true })
        }
      />

      {/* ─── ONGLET 1 : PRODUITS ─────────────────────────────────────────────── */}
      {subTab === 'products' && (
        <div className="space-y-4">
          {/* Barre de filtres givrée + import CSV + actions groupées */}
          <div className="adm-bento-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[240px] flex-1 max-w-[340px]">
                <Search size={14.5} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8D8D9B]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher par nom, marque, SKU…"
                  className="adm-input !rounded-full !py-2 !pl-9 !text-[13px]"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="adm-select !w-auto !rounded-full !py-2 !text-[12.5px]"
              >
                <option value="all">Toutes les catégories</option>
                {categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 rounded-full bg-[#F4F3FA] p-1">
                {(
                  [
                    ['all', 'Tous'],
                    ['low', 'Stock bas'],
                    ['out', 'Rupture'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStockFilter(id)}
                    className={`rounded-full px-3 py-1 text-[12px] transition-all ${
                      stockFilter === id
                        ? 'bg-white font-medium text-[#242424] shadow-sm'
                        : 'text-[#8D8D9B] hover:text-[#242424]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="adm-ghost-pill cursor-pointer !bg-[#F4F3FA]">
              <Upload size={13.5} />
              <span>Importer CSV</span>
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void onImportCsvProducts(f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          {/* Barre flottante sélection multiple -> Kit ou Action en masse */}
          {selectedIds.size > 0 && (
            <div className="flex items-center justify-between rounded-2xl bg-[#242424] px-5 py-3 text-white shadow-lg">
              <span className="text-[13px] font-medium">
                {selectedIds.size} produit{selectedIds.size > 1 ? 's' : ''} sélectionné{selectedIds.size > 1 ? 's' : ''}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleComposeKitFromSelection}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D0CCFF] px-3.5 py-1.5 text-[12px] font-medium text-[#242424]"
                >
                  <PackagePlus size={13.5} /> Composer un Kit prérempli avec cette sélection
                </button>
                <button
                  type="button"
                  onClick={() => void onBulkProducts(Array.from(selectedIds), 'activate').then(() => setSelectedIds(new Set()))}
                  className="rounded-full bg-white/15 px-3 py-1.5 text-[12px] hover:bg-white/25"
                >
                  Activer
                </button>
                <button
                  type="button"
                  onClick={() => void onBulkProducts(Array.from(selectedIds), 'deactivate').then(() => setSelectedIds(new Set()))}
                  className="rounded-full bg-white/15 px-3 py-1.5 text-[12px] hover:bg-white/25"
                >
                  Masquer
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="px-2 text-[12px] text-white/70 hover:text-white"
                >
                  Effacer
                </button>
              </div>
            </div>
          )}

          <div className="adm-bento-card overflow-hidden">
            <table className="adm-table">
              <thead>
                <tr>
                  <th className="w-10">
                    <input
                      type="checkbox"
                      aria-label="Tout sélectionner"
                      checked={
                        filteredProducts.length > 0 &&
                        filteredProducts.every((p) => selectedIds.has(p.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
                        } else {
                          setSelectedIds(new Set());
                        }
                      }}
                      className="h-4 w-4 accent-[#3E378B]"
                    />
                  </th>
                  <th>Produit</th>
                  <th>Catégorie</th>
                  <th>Poids</th>
                  <th>Prix</th>
                  <th>Stock direct (-/+)</th>
                  <th>Statut</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(p.id)}
                        onChange={() => toggleSelect(p.id)}
                        className="h-4 w-4 accent-[#3E378B]"
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => onOpenDrawer({ kind: 'product', product: p })}
                        className="flex items-center gap-3 text-left"
                      >
                        {p.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.image}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-xl object-cover bg-[#F4F3FA]"
                          />
                        ) : (
                          <div className="h-10 w-10 shrink-0 rounded-xl bg-[#F4F3FA]" />
                        )}
                        <div>
                          <p className="font-medium text-[#242424] hover:underline">{p.name}</p>
                          <p className="text-[11.5px] text-[#8D8D9B]">
                            {p.brand} · {p.product_id || p.slug}
                          </p>
                        </div>
                      </button>
                    </td>
                    <td className="text-[#595966]">{p.category_main || p.category}</td>
                    <td className="whitespace-nowrap text-[#595966]">{p.weight_g} g</td>
                    <td className="whitespace-nowrap font-medium">{p.price_eur} €</td>
                    <td>
                      <div className="inline-flex items-center gap-2 rounded-full bg-[#F8F8FC] px-2 py-1">
                        <button
                          type="button"
                          onClick={() => onStepProductStock(p.id, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#242424] shadow-sm hover:bg-[#F39E9E]/30"
                          aria-label="Retirer 1 du stock"
                        >
                          <Minus size={11} />
                        </button>
                        <span
                          className={`min-w-[26px] text-center text-[12.5px] font-medium ${
                            p.stock <= 0 ? 'text-[#7A2929]' : 'text-[#242424]'
                          }`}
                        >
                          {p.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => onStepProductStock(p.id, 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#242424] shadow-sm hover:bg-[#D0CCFF]/45"
                          aria-label="Ajouter 1 au stock"
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className={p.is_active ? 'adm-badge-lavender-soft' : 'adm-badge-neutral'}>
                        {p.is_active ? 'Publié' : 'Masqué'}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCloneProduct(p)}
                          className="adm-corner-arrow !h-8 !w-8"
                          title="Dupliquer & préremplir une variante"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenDrawer({ kind: 'product', product: p })}
                          className="adm-corner-arrow !h-8 !w-8"
                          title="Éditer le produit"
                        >
                          <ArrowUpRight size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── ONGLET 2 : KITS COMPOSÉS (Vraies tables kits + kit_items) ───────── */}
      {subTab === 'kits' && (
        <div className="grid grid-cols-12 gap-5">
          {snapshot.kits.map((kit) => (
            <AdminBentoCard
              key={kit.id}
              className="col-span-12 md:col-span-6"
              title={kit.nom}
              subtitle={`${kit.destination || 'Monde'} · ${kit.saison || '3 Saisons'} · ${kit.difficulte || 'Intermédiaire'}`}
              onAction={() => onOpenDrawer({ kind: 'kit', kit })}
              actionTitle="Modifier la composition du kit"
            >
              <div className="flex items-center gap-4">
                {kit.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={kit.image}
                    alt={kit.alt || kit.nom}
                    className="h-20 w-20 shrink-0 rounded-2xl object-cover"
                  />
                )}
                <div className="grid flex-1 grid-cols-3 gap-2">
                  <div className="rounded-2xl bg-[#F8F8FC] p-3">
                    <p className="text-[10.5px] text-[#8D8D9B]">Prix Pack</p>
                    <p className="mt-0.5 text-[20px] font-light text-[#242424]">
                      {Math.round(kit.prix_cents / 100)} €
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F8F8FC] p-3">
                    <p className="text-[10.5px] text-[#8D8D9B]">Poids total</p>
                    <p className="mt-0.5 text-[20px] font-light text-[#242424]">
                      {(kit.poids_total_g / 1000).toFixed(1)} kg
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F8F8FC] p-3">
                    <p className="text-[10.5px] text-[#8D8D9B]">Articles</p>
                    <p className="mt-0.5 text-[20px] font-light text-[#242424]">{kit.nb_articles}</p>
                  </div>
                </div>
              </div>

              {kit.items.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {kit.items.map((it, idx) => (
                    <span key={idx} className="adm-badge-neutral !text-[11px]">
                      {it.quantite}× {it.nom}
                    </span>
                  ))}
                </div>
              )}
            </AdminBentoCard>
          ))}

          <button
            type="button"
            onClick={() => onOpenDrawer({ kind: 'kit', isNew: true })}
            className="adm-bento-card col-span-12 md:col-span-6 flex min-h-[190px] flex-col items-center justify-center gap-2 border-dashed p-6 text-center cursor-pointer"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D0CCFF]/45 text-[#3E378B]">
              <Sparkles size={18} />
            </span>
            <p className="text-[15px] font-medium text-[#242424]">+ Composer un nouveau Kit</p>
            <p className="max-w-[280px] text-[12px] text-[#8D8D9B]">
              Sélectionnez les produits du catalogue ou une fiche pays : poids, prix et saison se calculent tout seuls.
            </p>
          </button>
        </div>
      )}

      {/* ─── ONGLET 3 : CATÉGORIES DYNAMIQUES ────────────────────────────────── */}
      {subTab === 'categories' && (
        <div className="grid grid-cols-12 gap-4">
          {categories.map((cat) => (
            <AdminBentoCard
              key={cat.name}
              className="col-span-12 md:col-span-4"
              title={cat.name}
              subtitle={`${cat.count} références actives`}
              onAction={() => {
                setCategoryFilter(cat.name);
                onSelectSubTab('products');
              }}
            >
              <div className="flex items-baseline justify-between pt-2">
                <div>
                  <span className="text-[28px] font-light text-[#242424]">{cat.totalStock}</span>
                  <span className="ml-1.5 text-[11.5px] text-[#8D8D9B]">en stock</span>
                </div>
                <span className="adm-badge-lavender-soft">Moy. {cat.avgPrice} €</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenDrawer({
                    kind: 'product',
                    isNew: true,
                    product: { category: cat.name, category_main: cat.name },
                    sourceLabel: cat.name,
                  })
                }
                className="adm-ghost-pill mt-4 !bg-[#F8F8FC] !w-full justify-center"
              >
                <Plus size={13} /> Ajouter un produit dans {cat.name}
              </button>
            </AdminBentoCard>
          ))}
        </div>
      )}

      {/* ─── ONGLET 4 : JOURNAL DES MOUVEMENTS DE STOCK ──────────────────────── */}
      {subTab === 'movements' && (
        <AdminBentoCard
          title="Journal des mouvements de stock"
          subtitle="Alimenté automatiquement à chaque ajustement -/+ ou édition fiche produit"
        >
          {snapshot.ops.stockMovements.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[#8D8D9B]">
              Utilisez les boutons - / + sur n&apos;importe quel produit pour générer un premier mouvement tracé.
            </p>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Produit</th>
                  <th>Type</th>
                  <th>Variation</th>
                  <th>Avant → Après</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.ops.stockMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="text-[#8D8D9B]">
                      {new Date(m.created_at).toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="font-medium">{m.product_name}</td>
                    <td>
                      <span className="adm-badge-neutral">{m.movement_type}</span>
                    </td>
                    <td>
                      <span className={m.quantity_change >= 0 ? 'adm-badge-lavender' : 'adm-badge-coral'}>
                        {m.quantity_change >= 0 ? `+${m.quantity_change}` : m.quantity_change}
                      </span>
                    </td>
                    <td>
                      {m.quantity_before} → <strong>{m.quantity_after}</strong>
                    </td>
                    <td className="text-[#595966]">{m.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </AdminBentoCard>
      )}
    </div>
  );
}
