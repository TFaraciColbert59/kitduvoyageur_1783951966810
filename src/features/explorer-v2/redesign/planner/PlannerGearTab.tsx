'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  Check,
  Droplets,
  Flame,
  Loader2,
  Plus,
  Scale,
} from 'lucide-react';
import {
  ClubGearProductCard,
  resolveGearProductImage,
} from '@/components/clubs/drawer/ClubGearProductCard';
import type { ClubGearVaultItem } from '@/components/clubs/drawer/ClubDrawerTypes';
import type { RoutePhysioMetrics } from './plannerGeometry';
import { haptic } from '../../state/haptics';

interface ApiKitItem {
  id: string;
  name: string;
  brand?: string | null;
  category?: string | null;
  weight_g?: number | null;
  quantity?: number | null;
  is_checked?: boolean | null;
  image_url?: string | null;
  condition?: string | null;
}

interface ApiKit {
  id: string;
  name: string;
  season?: string | null;
  total_weight_g?: number | null;
  is_favorite?: boolean | null;
  materiel_kit_items?: ApiKitItem[];
}

export interface PlannerGearItem {
  id: string;
  name: string;
  brand?: string | null;
  category: string;
  weightG: number;
  imageUrl?: string | null;
  packed: boolean;
}

function normalizeKitName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function kitWeightG(kit: ApiKit): number {
  const items = kit.materiel_kit_items ?? [];
  const itemsSum = items.reduce((s, it) => s + (it.weight_g ?? 0) * (it.quantity ?? 1), 0);
  if (itemsSum > 0) return itemsSum;
  return typeof kit.total_weight_g === 'number' && kit.total_weight_g > 0 ? kit.total_weight_g : 0;
}

function dedupeKits(rawKits: readonly ApiKit[]): ApiKit[] {
  const bestByName = new Map<string, ApiKit>();
  const order: string[] = [];
  for (const kit of rawKits) {
    if (!kit?.id) continue;
    const key = normalizeKitName(kit.name || kit.id);
    const prev = bestByName.get(key);
    if (!prev) {
      order.push(key);
      bestByName.set(key, kit);
    } else {
      const prevScore = (prev.is_favorite ? 1000 : 0) + (prev.materiel_kit_items?.length ?? 0) * 10;
      const curScore = (kit.is_favorite ? 1000 : 0) + (kit.materiel_kit_items?.length ?? 0) * 10;
      if (curScore > prevScore) bestByName.set(key, kit);
    }
  }
  return order.map((k) => bestByName.get(k)!).filter(Boolean);
}

function toVaultItem(item: PlannerGearItem): ClubGearVaultItem {
  return {
    id: item.id,
    name: item.name,
    brand: item.brand ?? undefined,
    category: item.category,
    weightG: item.weightG,
    imageUrl: item.imageUrl ?? undefined,
    available: item.packed,
    condition: item.packed ? 'Emporté' : 'Retiré',
    conditionStatus: item.packed ? 'good' : 'worn',
    ownerName: item.category,
    ownershipScope: 'member',
  };
}

export interface PlannerGearTabProps {
  subLens: 'kit' | 'inventory';
  activeKitId: string | null;
  packWeightKg: number;
  physioMetrics: RoutePhysioMetrics | null;
  onSelectKit: (kitId: string | null, weightKg: number) => void;
  onPackWeightChange: (weightKg: number) => void;
}

export function PlannerGearTab({
  subLens,
  activeKitId,
  packWeightKg,
  physioMetrics,
  onSelectKit,
  onPackWeightChange,
}: PlannerGearTabProps) {
  const [kits, setKits] = useState<ApiKit[]>([]);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<PlannerGearItem[]>([]);
  const [newItemName, setNewItemName] = useState('');
  const [newItemWeightG, setNewItemWeightG] = useState('250');

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/materiel/kits')
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { kits?: ApiKit[] };
        if (cancelled || !Array.isArray(data.kits)) return;
        const clean = dedupeKits(data.kits);
        setKits(clean);
        const initial =
          (activeKitId ? clean.find((k) => k.id === activeKitId) : null) ??
          clean.find((k) => k.is_favorite && (k.materiel_kit_items?.length ?? 0) > 0) ??
          clean.find((k) => (k.materiel_kit_items?.length ?? 0) > 0) ??
          clean[0];
        if (initial) {
          const mapped: PlannerGearItem[] = (initial.materiel_kit_items ?? []).map((it) => ({
            id: it.id,
            name: it.name,
            brand: it.brand ?? null,
            category: it.category || 'Équipement',
            weightG: Math.round((it.weight_g ?? 0) * (it.quantity ?? 1)),
            imageUrl: it.image_url ?? null,
            packed: it.is_checked ?? true,
          }));
          setItems(mapped);
          const totalG = kitWeightG(initial);
          onSelectKit(initial.id, totalG > 0 ? Number((totalG / 1000).toFixed(1)) : packWeightKg);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChooseApiKit = (kit: ApiKit) => {
    haptic('tab');
    const mapped: PlannerGearItem[] = (kit.materiel_kit_items ?? []).map((it) => ({
      id: it.id,
      name: it.name,
      brand: it.brand ?? null,
      category: it.category || 'Équipement',
      weightG: Math.round((it.weight_g ?? 0) * (it.quantity ?? 1)),
      imageUrl: it.image_url ?? null,
      packed: it.is_checked ?? true,
    }));
    setItems(mapped);
    const totalG = kitWeightG(kit);
    onSelectKit(kit.id, totalG > 0 ? Number((totalG / 1000).toFixed(1)) : 0);
  };

  const packedStats = useMemo(() => {
    const packedCount = items.filter((i) => i.packed).length;
    const totalG = items.reduce((sum, i) => (i.packed ? sum + i.weightG : sum), 0);
    return { packedCount, totalCount: items.length, totalKg: Number((totalG / 1000).toFixed(1)) };
  }, [items]);

  const toggleItem = (id: string) => {
    haptic('tab');
    setItems((prev) => {
      const next = prev.map((it) => (it.id === id ? { ...it, packed: !it.packed } : it));
      const totalG = next.reduce((sum, i) => (i.packed ? sum + i.weightG : sum), 0);
      onPackWeightChange(Number((totalG / 1000).toFixed(1)));
      return next;
    });
  };

  const handleAddItem = () => {
    const name = newItemName.trim();
    if (!name) return;
    haptic('pin');
    const weightG = Math.max(0, Math.min(25_000, Number(newItemWeightG) || 200));
    setItems((prev) => {
      const next: PlannerGearItem[] = [
        { id: `custom-${Date.now()}`, name, category: 'Ajout rapide', weightG, packed: true },
        ...prev,
      ];
      const totalG = next.reduce((sum, i) => (i.packed ? sum + i.weightG : sum), 0);
      onPackWeightChange(Number((totalG / 1000).toFixed(1)));
      return next;
    });
    setNewItemName('');
  };

  const renderProductGrid = (interactive: boolean) => {
    if (loading) {
      return (
        <div className="xp20-rp-empty-hint">
          <Loader2 size={15} className="xp20-route-spin" aria-hidden="true" />
          <span>Chargement des produits de votre kit…</span>
        </div>
      );
    }
    if (items.length === 0) {
      return (
        <div className="xp20-rp-empty-hint">
          <Backpack size={15} aria-hidden="true" />
          <span>Ce kit ne contient aucun produit pour l’instant.</span>
        </div>
      );
    }
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 10,
        }}
      >
        {items.map((item) => (
          <ClubGearProductCard
            key={item.id}
            gear={toVaultItem(item)}
            onClick={interactive ? () => toggleItem(item.id) : undefined}
            actionSlot={
              interactive ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleItem(item.id);
                  }}
                  style={{
                    width: '100%',
                    height: 28,
                    borderRadius: 999,
                    border: item.packed
                      ? '0.5px solid #17402C'
                      : '0.5px solid rgba(23, 43, 36, 0.16)',
                    background: item.packed ? '#17402C' : 'rgba(255, 255, 255, 0.88)',
                    color: item.packed ? '#FFFFFF' : '#172B24',
                    fontSize: 11,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                    cursor: 'pointer',
                  }}
                >
                  {item.packed ? <Check size={12} aria-hidden="true" /> : null}
                  <span>{item.packed ? 'Emporté' : 'Ajouter'}</span>
                </button>
              ) : undefined
            }
          />
        ))}
      </div>
    );
  };

  /* Sous-volet 2 : INVENTAIRE INTERACTIF (Vrais produits + ajout rapide + poids) */
  if (subLens === 'inventory') {
    return (
      <div className="xp20-rp-pane">
        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">
              Produits emportés ({packedStats.packedCount}/{packedStats.totalCount})
            </span>
            <span className="xp20-rp-val-mono">{packWeightKg.toFixed(1)} kg</span>
          </div>

          <div className="xp20-rp-gear-add">
            <input
              type="text"
              className="xp20-rp-input"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddItem();
                }
              }}
              placeholder="Ajouter un produit (ex. Doudoune)…"
              aria-label="Nom du produit à ajouter au sac"
            />
            <input
              type="number"
              className="xp20-rp-input is-weight"
              value={newItemWeightG}
              onChange={(e) => setNewItemWeightG(e.target.value)}
              min={0}
              max={25000}
              step={50}
              aria-label="Poids en grammes"
            />
            <button
              type="button"
              className="xp20-rp-ico-btn is-tint"
              disabled={!newItemName.trim()}
              onClick={handleAddItem}
              aria-label="Ajouter ce produit"
            >
              <Plus size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        {renderProductGrid(true)}
      </div>
    );
  }

  /* Sous-volet 1 : VRAIS KITS EN DÉFILEMENT HORIZONTAL + VRAIS PRODUITS DU KIT */
  return (
    <div className="xp20-rp-pane">
      {/* Charge & Autonomie */}
      <div className="xp20-rp-card">
        <div className="xp20-rp-card-head">
          <span className="xp20-rp-eyebrow">Mes kits LKDV</span>
          <span className="xp20-rp-badge-soft">
            <Scale size={11} aria-hidden="true" />
            {packWeightKg.toFixed(1)} kg
          </span>
        </div>

        <div className="xp20-rp-kpi-grid">
          <div className="xp20-rp-kpi-tile">
            <Droplets size={14} aria-hidden="true" />
            <strong>{physioMetrics ? `${physioMetrics.estimatedWaterL} L` : '1.5 L'}</strong>
            <span>Eau conseillée</span>
          </div>
          <div className="xp20-rp-kpi-tile">
            <Flame size={14} aria-hidden="true" />
            <strong>{physioMetrics ? `${physioMetrics.estimatedKcal} kcal` : '—'}</strong>
            <span>
              {physioMetrics && physioMetrics.packPenaltyPct > 0
                ? `Charge -${physioMetrics.packPenaltyPct}% allure`
                : 'Charge optimisée'}
            </span>
          </div>
        </div>

        {/* Rail horizontal des VRAIS kits utilisateur */}
        {loading ? (
          <div className="xp20-rp-empty-hint">
            <Loader2 size={15} className="xp20-route-spin" aria-hidden="true" />
            <span>Chargement de vos kits…</span>
          </div>
        ) : kits.length === 0 ? (
          <div className="xp20-rp-empty-hint">
            <Backpack size={15} aria-hidden="true" />
            <span>Aucun kit enregistré sur votre compte.</span>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              gap: 10,
              overflowX: 'auto',
              scrollbarWidth: 'none',
              paddingBottom: 2,
            }}
            role="radiogroup"
            aria-label="Sélectionner un kit matériel"
          >
            {kits.map((kit) => {
              const selected = activeKitId === kit.id;
              const kg = (kitWeightG(kit) / 1000).toFixed(1).replace('.', ',');
              const firstItem = kit.materiel_kit_items?.[0];
              const thumb = resolveGearProductImage(
                firstItem?.name || kit.name,
                firstItem?.category || kit.season || 'sac',
                firstItem?.image_url ?? undefined,
              );
              return (
                <button
                  key={kit.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleChooseApiKit(kit)}
                  style={{
                    flex: 'none',
                    width: 158,
                    padding: 8,
                    borderRadius: 18,
                    border: selected
                      ? '1.5px solid #17402C'
                      : '0.5px solid rgba(23, 43, 36, 0.12)',
                    background: selected ? 'rgba(235, 242, 236, 0.92)' : 'rgba(255, 255, 255, 0.9)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 7,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: 76,
                      borderRadius: 12,
                      overflow: 'hidden',
                      background: 'rgba(23, 64, 44, 0.06)',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb}
                      alt={kit.name}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        right: 6,
                        bottom: 6,
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: 'rgba(255, 255, 255, 0.9)',
                        color: '#17402C',
                        fontFamily: 'var(--font-mono, monospace)',
                        fontSize: 10,
                        fontWeight: 800,
                      }}
                    >
                      {kg} kg
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <strong
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: '#172B24',
                        lineHeight: 1.2,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {kit.name}
                    </strong>
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: '#56665D' }}>
                      {kit.materiel_kit_items?.length ?? 0} produits
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Vrais produits du kit actif avec le design canonique ClubGearProductCard */}
      <div className="xp20-rp-block">
        <div className="xp20-rp-card-head" style={{ padding: '0 2px' }}>
          <span className="xp20-rp-eyebrow">Produits du kit ({items.length})</span>
        </div>
        {renderProductGrid(true)}
      </div>
    </div>
  );
}
