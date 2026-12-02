'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  GitBranch,
  History,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { resolveGearProductImage } from '@/components/clubs/drawer/ClubGearProductCard';
import { buildRequirementsForTrip } from '@/features/compas/v6/engine/fusionGearEngine';
import type { CompasActivity } from '@/features/compas/v6/types';
import type { RouteSport } from '@/features/adventure-prep/routeProfiles';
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
  isGenerated?: boolean;
  materiel_kit_items?: ApiKitItem[];
}

export interface PlannerGearItem {
  id: string;
  name: string;
  brand?: string | null;
  category: string;
  weightG: number;
  quantity: number;
  imageUrl?: string | null;
  packed: boolean;
}

export interface KitLineageVersion {
  id: string;
  version: number;
  label: string;
  savedAt: string;
  totalWeightG: number;
  items: PlannerGearItem[];
}

type LineageStore = Record<string, KitLineageVersion[]>;

const LINEAGE_STORAGE_KEY = 'lkdv.planner.kit-lineage.v1';
const GENERATED_KITS_STORAGE_KEY = 'lkdv.planner.generated-kits.v1';

function loadLineageStore(): LineageStore {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LINEAGE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as LineageStore) : {};
  } catch {
    return {};
  }
}

function saveLineageStore(store: LineageStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LINEAGE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* quota */
  }
}

function loadGeneratedKits(): ApiKit[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GENERATED_KITS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ApiKit[]) : [];
  } catch {
    return [];
  }
}

function saveGeneratedKits(kits: ApiKit[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GENERATED_KITS_STORAGE_KEY, JSON.stringify(kits.slice(0, 12)));
  } catch {
    /* quota */
  }
}

function normalizeKitName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function mapApiItems(kit: ApiKit): PlannerGearItem[] {
  return (kit.materiel_kit_items ?? []).map((it, idx) => ({
    id: it.id || `item-${kit.id}-${idx}`,
    name: it.name,
    brand: it.brand ?? null,
    category: it.category || 'Équipement',
    weightG: Math.max(0, Math.round(it.weight_g ?? 0)),
    quantity: Math.max(1, Math.round(it.quantity ?? 1)),
    imageUrl: it.image_url ?? null,
    packed: it.is_checked ?? true,
  }));
}

function sumItemsWeightG(items: readonly PlannerGearItem[]): number {
  return items.reduce((sum, it) => sum + (it.packed ? it.weightG * it.quantity : 0), 0);
}

function kitWeightG(kit: ApiKit, lineage?: KitLineageVersion[]): number {
  if (lineage && lineage.length > 0) {
    const latest = lineage[lineage.length - 1];
    return latest.totalWeightG;
  }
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
    const key = kit.isGenerated ? kit.id : normalizeKitName(kit.name || kit.id);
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

function mapRouteSportToCompasActivity(sport: RouteSport | undefined): CompasActivity {
  switch (sport) {
    case 'trail':
    case 'course':
      return 'trail';
    case 'velo':
    case 'vtt':
    case 'gravel':
      return 'cycling';
    case 'alpinisme':
      return 'mountaineering';
    case 'ski_rando':
    case 'raquettes':
      return 'ski';
    case 'kayak':
      return 'water';
    default:
      return 'hiking';
  }
}

function formatWeightKg(grams: number): string {
  if (grams >= 1000) return `${(grams / 1000).toFixed(1).replace('.', ',')} kg`;
  return `${Math.round(grams)} g`;
}

function formatLineageDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export interface PlannerGearTabProps {
  subLens: 'kit' | 'inventory';
  activeKitId: string | null;
  packWeightKg: number;
  physioMetrics: RoutePhysioMetrics | null;
  routeTitle?: string;
  sport?: RouteSport;
  distanceKm?: number | null;
  elevationGainM?: number | null;
  durationMin?: number | null;
  onSelectKit: (kitId: string | null, weightKg: number) => void;
  onPackWeightChange: (weightKg: number) => void;
}

export function PlannerGearTab({
  subLens,
  activeKitId,
  packWeightKg,
  routeTitle,
  sport = 'marche',
  distanceKm = null,
  elevationGainM = null,
  durationMin = null,
  onSelectKit,
  onPackWeightChange,
}: PlannerGearTabProps) {
  const [kits, setKits] = useState<ApiKit[]>(() => loadGeneratedKits());
  const [loading, setLoading] = useState(true);
  const [lineageMap, setLineageMap] = useState<LineageStore>(() => loadLineageStore());
  const [openKitId, setOpenKitId] = useState<string | null>(null);
  const [draftItems, setDraftItems] = useState<PlannerGearItem[]>([]);
  const [activeVersionId, setActiveVersionId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [lineageExpanded, setLineageExpanded] = useState(false);

  // Formulaire d'ajout rapide d'article dans le kit ouvert
  const [addingItem, setAddingItem] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('Équipement');
  const [newItemWeightG, setNewItemWeightG] = useState('250');

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/materiel/kits')
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { kits?: ApiKit[] };
        if (cancelled || !Array.isArray(data.kits)) return;
        const localGen = loadGeneratedKits();
        const merged = dedupeKits([...localGen, ...data.kits]);
        setKits(merged);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const ensureKitLineage = useCallback(
    (kit: ApiKit, currentMap: LineageStore): { map: LineageStore; versions: KitLineageVersion[] } => {
      const existing = currentMap[kit.id];
      if (existing && existing.length > 0) {
        return { map: currentMap, versions: existing };
      }
      const initialItems = mapApiItems(kit);
      const v1: KitLineageVersion = {
        id: `${kit.id}-v1`,
        version: 1,
        label: kit.isGenerated ? 'Généré pour le parcours' : 'Modèle initial',
        savedAt: new Date().toISOString(),
        totalWeightG: sumItemsWeightG(initialItems),
        items: initialItems,
      };
      const nextMap: LineageStore = { ...currentMap, [kit.id]: [v1] };
      saveLineageStore(nextMap);
      return { map: nextMap, versions: [v1] };
    },
    [],
  );

  const openKit = useCallback(
    (kit: ApiKit) => {
      haptic('tab');
      const { map, versions } = ensureKitLineage(kit, lineageMap);
      if (map !== lineageMap) setLineageMap(map);
      const latest = versions[versions.length - 1];
      setOpenKitId(kit.id);
      setDraftItems(latest.items.map((it) => ({ ...it })));
      setActiveVersionId(latest.id);
      setDirty(false);
      setAddingItem(false);
      setLineageExpanded(subLens === 'inventory');
      const weightKg = Number((latest.totalWeightG / 1000).toFixed(2));
      onSelectKit(kit.id, weightKg > 0 ? weightKg : packWeightKg);
    },
    [ensureKitLineage, lineageMap, onSelectKit, packWeightKg, subLens],
  );

  // Si l'utilisateur bascule sur la sous-lentille Lignée (inventory) et qu'un kit est ouvert, déplie la lignée
  useEffect(() => {
    if (subLens === 'inventory' && openKitId) {
      setLineageExpanded(true);
    }
  }, [subLens, openKitId]);

  const handleGenerateForRoute = useCallback(() => {
    haptic('medium');
    setGenerating(true);

    const dist = distanceKm ?? 12;
    const dPlus = elevationGainM ?? 350;
    const durHours = (durationMin ?? Math.round((dist / 4) * 60)) / 60;
    const durationDays = durHours >= 10 || dist >= 32 ? Math.max(2, Math.ceil(dist / 22)) : 1;
    const nights = durationDays > 1 ? 'bivouac' : 'hebergement';
    const activity = mapRouteSportToCompasActivity(sport);

    const reqs = buildRequirementsForTrip({
      activity,
      nights,
      durationDays,
      profile: dPlus >= 800 || durationDays > 1 ? 'aventurier' : 'polyvalent',
      climate: {
        highAltitude: dPlus >= 700,
        coldNight: nights === 'bivouac',
        rainRisk: dist >= 10,
      },
    });

    const genId = `route-kit-${Date.now().toString(36)}`;
    const cleanTitle = routeTitle?.trim() || 'ce parcours';
    const kitName =
      cleanTitle.length > 28
        ? `Kit · ${cleanTitle.slice(0, 26).trim()}…`
        : `Kit · ${cleanTitle}`;

    const generatedItems: PlannerGearItem[] = reqs.map((req, idx) => ({
      id: `${genId}-it-${idx}`,
      name: req.name,
      category: req.category,
      weightG: req.defaultWeightG,
      quantity: 1,
      packed: true,
    }));

    const totalG = sumItemsWeightG(generatedItems);
    const newKit: ApiKit = {
      id: genId,
      name: kitName,
      season: durationDays > 1 ? 'Bivouac' : 'Journée',
      total_weight_g: totalG,
      isGenerated: true,
      materiel_kit_items: generatedItems.map((it) => ({
        id: it.id,
        name: it.name,
        category: it.category,
        weight_g: it.weightG,
        quantity: it.quantity,
        is_checked: it.packed,
      })),
    };

    const v1: KitLineageVersion = {
      id: `${genId}-v1`,
      version: 1,
      label: `Généré (${dist.toFixed(1)} km${dPlus > 0 ? ` · +${Math.round(dPlus)} m` : ''})`,
      savedAt: new Date().toISOString(),
      totalWeightG: totalG,
      items: generatedItems,
    };

    const nextGenKits = [newKit, ...loadGeneratedKits()].slice(0, 12);
    saveGeneratedKits(nextGenKits);

    setKits((prev) => dedupeKits([newKit, ...prev]));
    setLineageMap((prev) => {
      const next = { ...prev, [genId]: [v1] };
      saveLineageStore(next);
      return next;
    });

    setOpenKitId(genId);
    setDraftItems(generatedItems);
    setActiveVersionId(v1.id);
    setDirty(false);
    setLineageExpanded(false);
    onSelectKit(genId, Number((totalG / 1000).toFixed(2)));
    setGenerating(false);
  }, [distanceKm, durationMin, elevationGainM, onSelectKit, routeTitle, sport]);

  const openedKit = useMemo(
    () => (openKitId ? kits.find((k) => k.id === openKitId) ?? null : null),
    [kits, openKitId],
  );

  const openedLineage = useMemo(
    () => (openKitId ? lineageMap[openKitId] ?? [] : []),
    [lineageMap, openKitId],
  );

  const draftWeightG = useMemo(() => sumItemsWeightG(draftItems), [draftItems]);

  const mutateDraft = useCallback(
    (updater: (prev: PlannerGearItem[]) => PlannerGearItem[]) => {
      setDraftItems((prev) => {
        const next = updater(prev);
        const totalKg = Number((sumItemsWeightG(next) / 1000).toFixed(2));
        onPackWeightChange(totalKg);
        return next;
      });
      setDirty(true);
    },
    [onPackWeightChange],
  );

  const handleSaveToLineage = useCallback(() => {
    if (!openedKit) return;
    haptic('medium');
    const existing = lineageMap[openedKit.id] ?? [];
    const nextVersionNum = (existing[existing.length - 1]?.version ?? 0) + 1;
    const totalG = sumItemsWeightG(draftItems);
    const packedCount = draftItems.filter((it) => it.packed).length;
    const newVersion: KitLineageVersion = {
      id: `${openedKit.id}-v${nextVersionNum}-${Date.now().toString(36)}`,
      version: nextVersionNum,
      label: `Adaptation v${nextVersionNum} · ${packedCount} art.`,
      savedAt: new Date().toISOString(),
      totalWeightG: totalG,
      items: draftItems.map((it) => ({ ...it })),
    };

    const nextVersions = [...existing, newVersion].slice(-20);
    const nextMap: LineageStore = { ...lineageMap, [openedKit.id]: nextVersions };
    saveLineageStore(nextMap);
    setLineageMap(nextMap);
    setActiveVersionId(newVersion.id);
    setDirty(false);

    // Met à jour la carte du kit dans le carrousel
    setKits((prev) =>
      prev.map((k) =>
        k.id === openedKit.id
          ? {
              ...k,
              total_weight_g: totalG,
              materiel_kit_items: draftItems.map((it) => ({
                id: it.id,
                name: it.name,
                brand: it.brand ?? null,
                category: it.category,
                weight_g: it.weightG,
                quantity: it.quantity,
                is_checked: it.packed,
                image_url: it.imageUrl ?? null,
              })),
            }
          : k,
      ),
    );

    if (openedKit.isGenerated) {
      const updatedGen = loadGeneratedKits().map((k) =>
        k.id === openedKit.id
          ? {
              ...k,
              total_weight_g: totalG,
              materiel_kit_items: draftItems.map((it) => ({
                id: it.id,
                name: it.name,
                category: it.category,
                weight_g: it.weightG,
                quantity: it.quantity,
                is_checked: it.packed,
              })),
            }
          : k,
      );
      saveGeneratedKits(updatedGen);
    }

    onSelectKit(openedKit.id, Number((totalG / 1000).toFixed(2)));
  }, [draftItems, lineageMap, onSelectKit, openedKit]);

  const handleRestoreVersion = useCallback(
    (version: KitLineageVersion) => {
      if (!openedKit) return;
      haptic('tab');
      const restored = version.items.map((it) => ({ ...it }));
      setDraftItems(restored);
      setActiveVersionId(version.id);
      setDirty(false);
      onSelectKit(openedKit.id, Number((version.totalWeightG / 1000).toFixed(2)));
    },
    [onSelectKit, openedKit],
  );

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemName.trim();
    if (!trimmed) return;
    haptic('pin');
    const weight = Math.max(0, Math.round(Number(newItemWeightG) || 0));
    mutateDraft((prev) => [
      {
        id: `custom-${Date.now().toString(36)}`,
        name: trimmed,
        category: newItemCategory.trim() || 'Équipement',
        weightG: weight,
        quantity: 1,
        packed: true,
      },
      ...prev,
    ]);
    setNewItemName('');
    setNewItemWeightG('250');
    setAddingItem(false);
  };

  return (
    <div className="xp20-rp-pane">
      {/* 1. Bouton principal : Générer le kit adapté à ce parcours */}
      <button
        type="button"
        className="xp20-rp-kit-gen-cta"
        onClick={handleGenerateForRoute}
        disabled={generating}
      >
        <span className="xp20-rp-kit-gen-ico" aria-hidden="true">
          {generating ? (
            <Loader2 size={17} className="xp20-spin" />
          ) : (
            <Sparkles size={17} strokeWidth={2.2} />
          )}
        </span>
        <span className="xp20-rp-kit-gen-copy">
          <strong>Générer le kit pour ce parcours</strong>
          <span>
            {distanceKm != null
              ? `${distanceKm.toFixed(1)} km${elevationGainM ? ` · +${Math.round(elevationGainM)} m` : ''} · Moteur Compas`
              : 'Adapté au sport, distance et relief du tracé'}
          </span>
        </span>
      </button>

      {/* 2. Défilement horizontal de nos kits */}
      <div className="xp20-rp-card">
        <div className="xp20-rp-card-head">
          <span className="xp20-rp-eyebrow">Mes kits ({kits.length})</span>
          {openedKit ? (
            <span className="xp20-rp-badge-pill">{formatWeightKg(draftWeightG)}</span>
          ) : null}
        </div>

        {loading ? (
          <div className="xp20-rp-empty-hint">
            <Loader2 size={15} className="xp20-spin" aria-hidden="true" />
            <span>Chargement de vos kits…</span>
          </div>
        ) : kits.length === 0 ? (
          <div className="xp20-rp-empty-hint">
            <span>Aucun kit enregistré. Générez un kit sur mesure ci-dessus.</span>
          </div>
        ) : (
          <div className="xp20-rp-kit-rail" aria-label="Mes kits">
            {kits.map((kit) => {
              const isOpen = openKitId === kit.id;
              const isSelected = activeKitId === kit.id || isOpen;
              const lineage = lineageMap[kit.id];
              const weightG = kitWeightG(kit, lineage);
              const itemsCount =
                lineage && lineage.length > 0
                  ? lineage[lineage.length - 1].items.length
                  : kit.materiel_kit_items?.length ?? 0;
              const coverImg = resolveGearProductImage({
                name: kit.name,
                category: kit.season || 'Portage',
                imageUrl: kit.materiel_kit_items?.[0]?.image_url ?? undefined,
              });
              const versionCount = lineage?.length ?? 0;

              return (
                <button
                  key={kit.id}
                  type="button"
                  className={`xp20-rp-kit-card${isSelected ? ' is-selected' : ''}`}
                  aria-pressed={isOpen}
                  onClick={() => openKit(kit)}
                >
                  <div className="xp20-rp-kit-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={coverImg} alt="" loading="lazy" />
                    <span className="xp20-rp-kit-weight-pill">
                      {formatWeightKg(weightG)}
                    </span>
                    {versionCount > 1 ? (
                      <span className="xp20-rp-kit-lineage-pill">
                        <GitBranch size={10} aria-hidden="true" />v{versionCount}
                      </span>
                    ) : null}
                  </div>
                  <div className="xp20-rp-kit-card-body">
                    <strong>{kit.name}</strong>
                    <span>
                      {itemsCount} {itemsCount > 1 ? 'produits' : 'produit'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Éditeur complet + Lignée (s'affiche uniquement au clic sur un kit) */}
      {openedKit ? (
        <div className="xp20-rp-card xp20-rp-kit-editor" aria-label={`Édition du kit ${openedKit.name}`}>
          <div className="xp20-rp-card-head">
            <div className="xp20-rp-kit-editor-title">
              <strong>{openedKit.name}</strong>
              <span>
                {draftItems.filter((it) => it.packed).length}/{draftItems.length} emportés ·{' '}
                {formatWeightKg(draftWeightG)}
              </span>
            </div>
            <div className="xp20-rp-kit-editor-actions">
              <button
                type="button"
                className="xp20-rp-mini-ico"
                onClick={() => setAddingItem((v) => !v)}
                aria-label="Ajouter un produit au kit"
                title="Ajouter un produit"
              >
                <Plus size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="xp20-rp-mini-ico"
                onClick={() => setOpenKitId(null)}
                aria-label="Fermer l'éditeur du kit"
                title="Fermer"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Barre de sauvegarde dans la Lignée dès qu'une modification est faite */}
          {dirty ? (
            <button
              type="button"
              className="xp20-rp-lineage-save-btn"
              onClick={handleSaveToLineage}
            >
              <Save size={14} aria-hidden="true" />
              <span>Enregistrer cette adaptation dans la lignée (v{(openedLineage[openedLineage.length - 1]?.version ?? 1) + 1})</span>
            </button>
          ) : null}

          {/* Formulaire ajout produit */}
          {addingItem ? (
            <form className="xp20-rp-kit-add-form" onSubmit={handleAddItem}>
              <input
                type="text"
                className="xp20-rp-input"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Nom du produit (ex. Frontale Petzl)"
                aria-label="Nom du produit"
                autoFocus
              />
              <div className="xp20-rp-kit-add-row">
                <input
                  type="text"
                  className="xp20-rp-input"
                  value={newItemCategory}
                  onChange={(e) => setNewItemCategory(e.target.value)}
                  placeholder="Catégorie"
                  aria-label="Catégorie"
                />
                <input
                  type="number"
                  min={0}
                  max={20000}
                  className="xp20-rp-input xp20-rp-input-g"
                  value={newItemWeightG}
                  onChange={(e) => setNewItemWeightG(e.target.value)}
                  aria-label="Poids en grammes"
                />
                <button type="submit" className="xp20-rp-kit-add-submit" aria-label="Confirmer l'ajout">
                  <Check size={15} aria-hidden="true" />
                </button>
              </div>
            </form>
          ) : null}

          {/* Liste complète et modifiable des produits du kit */}
          {draftItems.length === 0 ? (
            <div className="xp20-rp-empty-hint">
              <span>Aucun produit dans ce kit. Touchez + pour en ajouter.</span>
            </div>
          ) : (
            <div className="xp20-rp-kit-items-list">
              {draftItems.map((item) => (
                <div
                  key={item.id}
                  className={`xp20-rp-kit-item-row${item.packed ? '' : ' is-unpacked'}`}
                >
                  <button
                    type="button"
                    className={`xp20-rp-kit-check${item.packed ? ' is-checked' : ''}`}
                    aria-pressed={item.packed}
                    aria-label={item.packed ? `Retirer ${item.name} du sac` : `Emporter ${item.name}`}
                    onClick={() => {
                      haptic('tab');
                      mutateDraft((prev) =>
                        prev.map((it) =>
                          it.id === item.id ? { ...it, packed: !it.packed } : it,
                        ),
                      );
                    }}
                  >
                    {item.packed ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : null}
                  </button>

                  <div className="xp20-rp-kit-item-main">
                    <input
                      type="text"
                      className="xp20-rp-kit-item-name"
                      value={item.name}
                      aria-label={`Nom de ${item.name}`}
                      onChange={(e) => {
                        const val = e.target.value;
                        mutateDraft((prev) =>
                          prev.map((it) => (it.id === item.id ? { ...it, name: val } : it)),
                        );
                      }}
                    />
                    <span className="xp20-rp-kit-item-cat">{item.category}</span>
                  </div>

                  <div className="xp20-rp-kit-item-controls">
                    <div className="xp20-rp-kit-qty">
                      <button
                        type="button"
                        aria-label={`Diminuer quantité de ${item.name}`}
                        onClick={() =>
                          mutateDraft((prev) =>
                            prev.map((it) =>
                              it.id === item.id
                                ? { ...it, quantity: Math.max(1, it.quantity - 1) }
                                : it,
                            ),
                          )
                        }
                      >
                        <Minus size={11} aria-hidden="true" />
                      </button>
                      <span>×{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Augmenter quantité de ${item.name}`}
                        onClick={() =>
                          mutateDraft((prev) =>
                            prev.map((it) =>
                              it.id === item.id
                                ? { ...it, quantity: Math.min(20, it.quantity + 1) }
                                : it,
                            ),
                          )
                        }
                      >
                        <Plus size={11} aria-hidden="true" />
                      </button>
                    </div>

                    <label className="xp20-rp-kit-weight-edit">
                      <input
                        type="number"
                        min={0}
                        max={20000}
                        step={10}
                        value={item.weightG}
                        aria-label={`Poids en grammes de ${item.name}`}
                        onChange={(e) => {
                          const g = Math.max(0, Math.round(Number(e.target.value) || 0));
                          mutateDraft((prev) =>
                            prev.map((it) => (it.id === item.id ? { ...it, weightG: g } : it)),
                          );
                        }}
                      />
                      <span>g</span>
                    </label>

                    <button
                      type="button"
                      className="xp20-rp-kit-item-del"
                      aria-label={`Supprimer ${item.name}`}
                      onClick={() => {
                        haptic('tab');
                        mutateDraft((prev) => prev.filter((it) => it.id !== item.id));
                      }}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Lignée & Sauvegardes (revenir sur un ancien modèle de kit) */}
          <div className="xp20-rp-lineage-box">
            <button
              type="button"
              className="xp20-rp-lineage-toggle"
              aria-expanded={lineageExpanded}
              onClick={() => {
                haptic('tab');
                setLineageExpanded((v) => !v);
              }}
            >
              <span className="xp20-rp-lineage-toggle-left">
                <History size={14} aria-hidden="true" />
                <span>Lignée &amp; sauvegardes ({openedLineage.length})</span>
              </span>
              <ChevronDown
                size={15}
                aria-hidden="true"
                className={lineageExpanded ? 'is-rotated' : undefined}
              />
            </button>

            {lineageExpanded ? (
              <div className="xp20-rp-lineage-list">
                {[...openedLineage].reverse().map((ver) => {
                  const isCurrent = activeVersionId === ver.id && !dirty;
                  return (
                    <div
                      key={ver.id}
                      className={`xp20-rp-lineage-row${isCurrent ? ' is-current' : ''}`}
                    >
                      <span className="xp20-rp-lineage-ver">v{ver.version}</span>
                      <div className="xp20-rp-lineage-meta">
                        <strong>{ver.label}</strong>
                        <span>
                          {formatWeightKg(ver.totalWeightG)} · {ver.items.length} art.
                          {ver.savedAt ? ` · ${formatLineageDate(ver.savedAt)}` : ''}
                        </span>
                      </div>
                      {isCurrent ? (
                        <span className="xp20-rp-lineage-active-tag">Actif</span>
                      ) : (
                        <button
                          type="button"
                          className="xp20-rp-lineage-restore-btn"
                          onClick={() => handleRestoreVersion(ver)}
                          aria-label={`Restaurer la version v${ver.version}`}
                          title="Revenir à ce modèle"
                        >
                          <RotateCcw size={13} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
