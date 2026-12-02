'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { AccountDrawerHost } from '@/design/account/AccountDrawerHost';
import {
  KitCard,
  KIT_CARD_CSS,
  type KitEntry,
  type KitProductView,
} from '@/components/compte/drawer/cards/KitCard';
import type {
  ProductMessageMeta,
  TrailMessageMeta,
  KitMessageMeta,
} from '../types/messaging.types';
import { messagingService } from '../services/messagingService';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import { TraceMap, type TraceGeometry, type TraceLineString } from './TraceMap';
import { GPXEngine } from '@/features/hiking/gpx/GPXEngine';
import {
  fetchCatalogTrails,
  fetchTrailRealGeometry,
  fetchUserSavedTrails,
  flattenTraceToLineString,
  toGpxXml,
  type SharedTrailItem,
} from '../data/realTrailsData';

type InventoryItem = {
  id: string;
  name: string;
  photo_url: string | null;
  category: string | null;
  price_cents: number | null;
  product_slug: string | null;
};

type RawKitItemRow = {
  id: string;
  name?: string | null;
  category?: string | null;
  weight_g?: number | null;
  quantity?: number | null;
  condition?: string | null;
  priority?: string | null;
  vital?: boolean | null;
  brand?: string | null;
  description?: string | null;
  image_url?: string | null;
  photo_url?: string | null;
  price_cents?: number | null;
  status?: string | null;
};

type KitItem = {
  id: string;
  name: string;
  description?: string | null;
  total_weight_g?: number | null;
  generation?: number | null;
  field_proven_count?: number | null;
  cover_image_url?: string | null;
  outings?: number | null;
  materiel_kit_items?: RawKitItemRow[] | null;
};

function toKitCardEntry(kit: KitItem): KitEntry {
  const rawItems = Array.isArray(kit.materiel_kit_items) ? kit.materiel_kit_items : [];
  const products: KitProductView[] = rawItems.map((row, idx) => ({
    id: row.id || `${kit.id}-item-${idx}`,
    name: row.name?.trim() || 'Équipement',
    category: row.category ?? null,
    weightG: typeof row.weight_g === 'number' ? row.weight_g : null,
    quantity: typeof row.quantity === 'number' && row.quantity > 0 ? row.quantity : 1,
    condition: row.condition ?? null,
    priority: row.priority ?? null,
    vital: Boolean(row.vital),
    brand: row.brand ?? null,
    description: row.description ?? null,
    image: row.image_url ?? row.photo_url ?? null,
    priceCents: typeof row.price_cents === 'number' ? row.price_cents : null,
    status: row.status ?? null,
  }));
  const computedWeightG = products.reduce(
    (sum, p) => sum + (p.weightG ?? 0) * p.quantity,
    0,
  );
  const totalWeightG =
    typeof kit.total_weight_g === 'number' && kit.total_weight_g > 0
      ? kit.total_weight_g
      : computedWeightG;
  return {
    id: kit.id,
    realId: kit.id,
    name: kit.name,
    description: kit.description ?? null,
    total_weight_g: totalWeightG,
    generation: kit.generation ?? null,
    field_proven_count: kit.field_proven_count ?? null,
    cover_image_url: kit.cover_image_url ?? null,
    outings: kit.outings ?? null,
    items: products.length,
    products,
  };
}

interface ComposerMenuSheetProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserId: string;
  onSendGpx: (file: File, geojson?: TraceLineString | null) => void;
  onSendProduct: (meta: ProductMessageMeta) => void;
  onSendTrail: (meta: TrailMessageMeta) => void;
  onSendKit: (meta: KitMessageMeta) => void;
  onSendPhoto?: (file: File) => void;
  onPickPhoto?: () => void;
}

/** Défilement interne des listes longues : `.sh-b` ne défile pas (overflow hidden). */
const SCROLL = {
  flex: '1 1 auto',
  minHeight: 0,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  paddingTop: 10,
  maskImage: 'linear-gradient(to bottom, transparent 0, #000 10px, #000 calc(100% - 10px), transparent 100%)',
  WebkitMaskImage: 'linear-gradient(to bottom, transparent 0, #000 10px, #000 calc(100% - 10px), transparent 100%)',
} as const;

export const ComposerMenuSheet: React.FC<ComposerMenuSheetProps> = ({
  isOpen,
  onClose,
  currentUserId,
  onSendGpx,
  onSendProduct,
  onSendTrail,
  onSendKit,
  onSendPhoto,
}) => {
  const { haptic } = useHapticFeedback();
  const [view, setView] = useState<'menu' | 'gpx' | 'equip' | 'trail' | 'kit'>('menu');
  const [trailTab, setTrailTab] = useState<'saved' | 'catalog'>('saved');
  const [searchQuery, setSearchQuery] = useState('');
  const [preview, setPreview] = useState<
    | { type: 'kit'; item: KitItem }
    | { type: 'product'; item: InventoryItem }
    | { type: 'trail'; item: SharedTrailItem; geojson: TraceGeometry | null; loadingGeo?: boolean }
    | { type: 'gpx'; file: File; geojson: TraceGeometry | null; title?: string; distance_km?: number | null; elevation_gain_m?: number | null; loadingGeo?: boolean }
    | { type: 'photo'; file: File; url: string }
    | null
  >(null);

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [savedTrails, setSavedTrails] = useState<SharedTrailItem[]>([]);
  const [catalogTrails, setCatalogTrails] = useState<SharedTrailItem[]>([]);
  const [kits, setKits] = useState<KitItem[]>([]);
  const [loadingInv, setLoadingInv] = useState(false);
  const [loadingTrails, setLoadingTrails] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [loadingKits, setLoadingKits] = useState(false);
  const gpxInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const previewSeqRef = useRef(0);

  useEffect(() => {
    if (isOpen) {
      setView('menu');
      setPreview(null);
      setSearchQuery('');
    }
  }, [isOpen]);

  const openEquip = () => {
    haptic('light');
    setView('equip');
    setSearchQuery('');
    if (inventory.length === 0) {
      setLoadingInv(true);
      messagingService
        .getShareableInventory(currentUserId)
        .then(setInventory)
        .catch(() => setInventory([]))
        .finally(() => setLoadingInv(false));
    }
  };

  const openKits = () => {
    haptic('light');
    setView('kit');
    setSearchQuery('');
    if (kits.length === 0) {
      setLoadingKits(true);
      fetch('/api/materiel/kits')
        .then((r) => (r.ok ? r.json() : { kits: [] }))
        .then((data: { kits?: KitItem[] }) => setKits(data.kits ?? []))
        .catch(() => setKits([]))
        .finally(() => setLoadingKits(false));
    }
  };

  const loadTrailsAndCatalog = (autoSwitchToCatalogIfEmpty: boolean) => {
    setLoadingTrails(true);
    const savedPromise = fetchUserSavedTrails(currentUserId).catch(() => [] as SharedTrailItem[]);
    const catalogPromise =
      catalogTrails.length > 0
        ? Promise.resolve(catalogTrails)
        : (setLoadingCatalog(true), fetchCatalogTrails().catch(() => [] as SharedTrailItem[]));

    void Promise.all([savedPromise, catalogPromise]).then(([saved, catalog]) => {
      setSavedTrails(saved);
      setCatalogTrails(catalog);
      if (autoSwitchToCatalogIfEmpty && saved.length === 0 && catalog.length > 0) {
        setTrailTab('catalog');
      }
      setLoadingTrails(false);
      setLoadingCatalog(false);
    });
  };

  const openGpx = () => {
    haptic('light');
    setView('gpx');
    setSearchQuery('');
    loadTrailsAndCatalog(false);
  };

  const openTrails = () => {
    haptic('light');
    setView('trail');
    setSearchQuery('');
    loadTrailsAndCatalog(true);
  };

  // Recherche serveur en direct sur le catalogue PostGIS /api/hikes
  useEffect(() => {
    if (view !== 'trail' || trailTab !== 'catalog') return;
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    let active = true;
    const timer = setTimeout(() => {
      setLoadingCatalog(true);
      void fetchCatalogTrails(trimmed)
        .then((rows) => {
          if (active) setCatalogTrails(rows);
        })
        .finally(() => {
          if (active) setLoadingCatalog(false);
        });
    }, 260);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [view, trailTab, searchQuery]);

  const openTrailPreview = (trail: SharedTrailItem, asGpx = false) => {
    haptic('light');
    const seq = ++previewSeqRef.current;
    const initialGeo = trail.geojson;
    if (asGpx) {
      setPreview({
        type: 'gpx',
        file: new File([toGpxXml(trail.name, initialGeo)], `${trail.name}.gpx`, {
          type: 'application/gpx+xml',
        }),
        geojson: initialGeo,
        title: `${trail.name}.gpx`,
        distance_km: trail.distance_km,
        elevation_gain_m: trail.elevation_gain_m,
        loadingGeo: !initialGeo,
      });
    } else {
      setPreview({
        type: 'trail',
        item: trail,
        geojson: initialGeo,
        loadingGeo: !initialGeo,
      });
    }

    void fetchTrailRealGeometry(trail).then((hydrated) => {
      if (previewSeqRef.current !== seq) return;
      const geo = hydrated.geojson;
      const nextDist = hydrated.distance_km ?? trail.distance_km;
      const nextElev = hydrated.elevation_gain_m ?? trail.elevation_gain_m;
      if (asGpx) {
        setPreview({
          type: 'gpx',
          file: new File([toGpxXml(trail.name, geo)], `${trail.name}.gpx`, {
            type: 'application/gpx+xml',
          }),
          geojson: geo,
          title: `${trail.name}.gpx`,
          distance_km: nextDist,
          elevation_gain_m: nextElev,
          loadingGeo: false,
        });
      } else {
        setPreview({
          type: 'trail',
          item: {
            ...trail,
            distance_km: nextDist,
            elevation_gain_m: nextElev,
            geojson: geo,
          },
          geojson: geo,
          loadingGeo: false,
        });
      }
    });
  };

  const handleGpxPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      haptic('light');
      try {
        const text = await file.text();
        const coords = GPXEngine.extractCoordinates(text);
        const geojson: TraceLineString | null = coords.length > 1 ? { type: 'LineString', coordinates: coords } : null;
        setPreview({ type: 'gpx', file, geojson });
      } catch {
        setPreview({ type: 'gpx', file, geojson: null });
      }
    }
    if (gpxInputRef.current) gpxInputRef.current.value = '';
  };

  const handlePhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      haptic('light');
      const url = URL.createObjectURL(file);
      setPreview({ type: 'photo', file, url });
    }
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const backToMenu = () => {
    if (preview) {
      setPreview(null);
      return;
    }
    setView('menu');
    setSearchQuery('');
  };

  const confirmSend = () => {
    if (!preview) return;
    haptic('medium');
    if (preview.type === 'photo') {
      onSendPhoto?.(preview.file);
    } else if (preview.type === 'kit') {
      const itemsCount = Array.isArray(preview.item.materiel_kit_items)
        ? preview.item.materiel_kit_items.length
        : undefined;
      onSendKit({
        kind: 'kit',
        kit_id: preview.item.id,
        kit_name: preview.item.name,
        items_count: itemsCount,
        total_weight_g:
          typeof preview.item.total_weight_g === 'number' ? preview.item.total_weight_g : undefined,
        image_url: preview.item.cover_image_url ?? null,
      });
    } else if (preview.type === 'product') {
      onSendProduct({
        kind: 'product',
        id: preview.item.id,
        name: preview.item.name,
        photo_url: preview.item.photo_url,
        category: preview.item.category,
        price_cents: preview.item.price_cents,
        product_slug: preview.item.product_slug,
      });
    } else if (preview.type === 'trail') {
      const flat = flattenTraceToLineString(preview.geojson);
      onSendTrail({
        kind: 'trail',
        id: preview.item.id,
        name: preview.item.name,
        distance_km: preview.item.distance_km,
        elevation_gain_m: preview.item.elevation_gain_m,
        region: preview.item.region,
        geojson: flat ?? undefined,
        coordinates: flat?.coordinates,
      });
    } else if (preview.type === 'gpx') {
      onSendGpx(preview.file, flattenTraceToLineString(preview.geojson));
    }
    setPreview(null);
    onClose();
  };

  const handleClose = () => {
    setPreview(null);
    setView('menu');
    setSearchQuery('');
    onClose();
  };

  // Filtrages de recherche
  const q = searchQuery.trim().toLowerCase();
  const filteredInventory = inventory.filter((i) => !q || i.name.toLowerCase().includes(q) || (i.category || '').toLowerCase().includes(q));
  const filteredKits = kits.filter((k) => !q || k.name.toLowerCase().includes(q));
  const displayedTrails = trailTab === 'saved' ? savedTrails : catalogTrails;
  const filteredTrails = displayedTrails.filter((t) => !q || t.name.toLowerCase().includes(q) || (t.region || '').toLowerCase().includes(q));

  return (
    <AccountDrawerHost
      variant="card"
      open={isOpen}
      hideHeader={true}
      hideCloseButton={true}
      title={
        preview
          ? 'Vérifier la pièce jointe'
          : view === 'menu'
            ? 'Partager dans le chat'
            : view === 'equip'
              ? 'Équipement'
              : view === 'kit'
                ? 'Mes kits'
                : 'Randonnées'
      }
      onClose={handleClose}
      onBack={preview ? () => setPreview(null) : undefined}
    >
      <input
        ref={gpxInputRef}
        type="file"
        accept=".gpx,application/gpx+xml"
        style={{ display: 'none' }}
        onChange={handleGpxPick}
      />
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handlePhotoPick}
      />

      <div className="msheet-body" style={{ position: 'relative', flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {preview ? (
        <div
          className="composer-preview"
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            borderRadius: 24,
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            height: '100%',
            boxSizing: 'border-box',
          }}
        >
          {preview.type === 'photo' && (
            <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 24, background: '#0e1210', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview.url} alt="Aperçu photo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
          )}

          {(preview.type === 'trail' || preview.type === 'gpx') && (
            <div
              data-no-drag="true"
              style={{
                position: 'absolute',
                inset: 0,
                overflow: 'hidden',
                borderRadius: 24,
                background: '#EEF3EC',
              }}
            >
              {preview.geojson ? (
                <TraceMap
                  geojson={preview.geojson}
                  height="100%"
                  padding={{ top: 64, right: 28, bottom: 64, left: 28 }}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#56665D',
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  {preview.loadingGeo ? 'Chargement du tracé GPS…' : 'Tracé GPS indisponible pour cet itinéraire'}
                </div>
              )}

              {/* Pilule titre Explorer en Apple Liquid Glass clair */}
              <div
                style={{
                  position: 'absolute',
                  top: 10,
                  left: 52,
                  right: 12,
                  zIndex: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  pointerEvents: 'none',
                  gap: 6,
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    maxWidth: '100%',
                    padding: '6px 12px',
                    borderRadius: 999,
                    background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.86), rgba(246, 250, 247, 0.74))',
                    backdropFilter: 'blur(20px) saturate(185%)',
                    WebkitBackdropFilter: 'blur(20px) saturate(185%)',
                    border: '0.5px solid rgba(255, 255, 255, 0.92)',
                    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.96), 0 4px 16px rgba(23, 43, 36, 0.14)',
                    color: '#172B24',
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: '#17402C',
                      flex: 'none',
                    }}
                    aria-hidden="true"
                  />
                  <span
                    style={{
                      fontSize: 12.5,
                      fontWeight: 700,
                      letterSpacing: '-0.01em',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {preview.type === 'gpx' ? preview.title || preview.file.name : preview.item.name}
                  </span>
                </div>
              </div>

              {/* Pilule métriques Explorer en bas à gauche (distance + D+) */}
              {(() => {
                const dist = preview.type === 'trail' ? preview.item.distance_km : preview.distance_km;
                const elev = preview.type === 'trail' ? preview.item.elevation_gain_m : preview.elevation_gain_m;
                const region = preview.type === 'trail' ? preview.item.region : null;
                if (dist == null && elev == null && !region) return null;
                return (
                  <div
                    style={{
                      position: 'absolute',
                      left: 12,
                      bottom: 14,
                      right: 68,
                      zIndex: 10,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      flexWrap: 'wrap',
                      pointerEvents: 'none',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 12px',
                        borderRadius: 999,
                        background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.88), rgba(246, 250, 247, 0.76))',
                        backdropFilter: 'blur(20px) saturate(185%)',
                        WebkitBackdropFilter: 'blur(20px) saturate(185%)',
                        border: '0.5px solid rgba(255, 255, 255, 0.92)',
                        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.96), 0 4px 16px rgba(23, 43, 36, 0.14)',
                        color: '#17402C',
                        fontSize: 11.5,
                        fontWeight: 700,
                      }}
                    >
                      {dist != null ? <span>{String(dist).replace('.', ',')} km</span> : null}
                      {dist != null && elev != null ? <span style={{ opacity: 0.4 }}>·</span> : null}
                      {elev != null ? <span>+{elev} m D+</span> : null}
                      {dist == null && elev == null && region ? (
                        <span style={{ fontWeight: 600, color: '#56665D' }}>{region}</span>
                      ) : null}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {preview.type === 'product' && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, height: '100%', padding: '24px 16px' }}>
              <div
                style={{
                  position: 'relative',
                  width: 130,
                  height: 130,
                  borderRadius: 20,
                  overflow: 'hidden',
                  boxShadow: '0 8px 24px rgba(23, 43, 36, 0.15)',
                  border: '1px solid rgba(255, 255, 255, 0.9)',
                }}
              >
                <Image
                  src={preview.item.photo_url || '/assets/images/no_image.png'}
                  alt=""
                  fill
                  style={{ objectFit: 'cover' }}
                />
              </div>
              <div style={{ textAlign: 'center' }}>
                <b style={{ display: 'block', fontSize: 17, color: '#17402C', lineHeight: 1.3 }}>
                  {preview.item.name}
                </b>
                <span style={{ fontSize: 12, color: '#56665D', marginTop: 4, display: 'inline-block' }}>
                  {preview.item.category || 'Équipement d’aventure'}
                </span>
              </div>
            </div>
          )}

          {preview.type === 'kit' && (
            <div
              data-no-drag="true"
              style={{
                flex: '1 1 auto',
                minHeight: 0,
                height: '100%',
                overflowY: 'auto',
                overscrollBehavior: 'contain',
                padding: '46px 6px 66px',
                boxSizing: 'border-box',
              }}
            >
              <style dangerouslySetInnerHTML={{ __html: KIT_CARD_CSS }} />
              <KitCard
                kit={toKitCardEntry(preview.item)}
                viewer="owner"
                expandedHeight={250}
              />
            </div>
          )}

          {/* Bouton Envoyer : icône flèche uniquement, placé tout en bas à droite */}
          <button
            type="button"
            className="mbtn p"
            style={{
              position: 'absolute',
              right: 14,
              bottom: 14,
              zIndex: 60,
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'linear-gradient(180deg, #275d3f, #17402c)',
              color: '#ffffff',
              boxShadow: '0 4px 16px rgba(23, 64, 44, 0.5)',
              border: 'none',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
              padding: 0,
            }}
            onClick={confirmSend}
            aria-label="Confirmer l'envoi"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
            </svg>
          </button>
        </div>
      ) : (
        <>
          {/* Barre compacte Retour + Recherche (+ import GPX) pour les listes de pièces jointes */}
          {view !== 'menu' && (
            <div style={{ padding: '2px 2px 6px', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="lg gbtn"
                  aria-label="Retour"
                  onClick={backToMenu}
                  style={{ width: 34, height: 34, flex: 'none' }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </button>
                <div
                  style={{
                    flex: 1,
                    minWidth: 0,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    background: 'rgba(255, 255, 255, 0.68)',
                    borderRadius: 999,
                    height: 34,
                    padding: '0 12px',
                    boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5, marginRight: 6, flex: 'none' }}>
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </svg>
                  <input
                    type="text"
                    placeholder={
                      view === 'equip'
                        ? 'Rechercher un équipement…'
                        : view === 'kit'
                          ? 'Rechercher un kit…'
                          : 'Rechercher un itinéraire…'
                    }
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      border: 'none',
                      background: 'transparent',
                      fontSize: 13,
                      outline: 'none',
                      color: '#17402C',
                      WebkitAppearance: 'none',
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      style={{ border: 'none', background: 'transparent', padding: 2, cursor: 'pointer', opacity: 0.5, display: 'grid', placeItems: 'center' }}
                      aria-label="Effacer la recherche"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
                    </button>
                  )}
                </div>
                {(view === 'gpx' || view === 'trail') && (
                  <button
                    type="button"
                    className="lg gbtn"
                    aria-label="Importer un fichier GPX"
                    onClick={() => gpxInputRef.current?.click()}
                    style={{ width: 34, height: 34, flex: 'none' }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Sous-onglets pour la randonnée : Nos enregistrés vs Catalogue */}
              {view === 'trail' && (
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      haptic('light');
                      setTrailTab('saved');
                    }}
                    style={{
                      flex: 1,
                      height: 30,
                      borderRadius: 10,
                      border: 'none',
                      background: trailTab === 'saved' ? '#17402C' : 'rgba(255, 255, 255, 0.5)',
                      color: trailTab === 'saved' ? '#ffffff' : '#17402C',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    Nos enregistrés ({savedTrails.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      haptic('light');
                      setTrailTab('catalog');
                    }}
                    style={{
                      flex: 1,
                      height: 30,
                      borderRadius: 10,
                      border: 'none',
                      background: trailTab === 'catalog' ? '#17402C' : 'rgba(255, 255, 255, 0.5)',
                      color: trailTab === 'catalog' ? '#ffffff' : '#17402C',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    Catalogue ({catalogTrails.length})
                  </button>
                </div>
              )}
            </div>
          )}

          {view === 'menu' && (
            <div className="msheet-menu-list">
              <div
                className="li nt"
                onClick={() => {
                  haptic('light');
                  photoInputRef.current?.click();
                }}
              >
                <div>
                  <div className="ttl">Photo</div>
                  <div className="s2">Depuis votre galerie</div>
                </div>
                <button
                  type="button"
                  className="mbtn-arrow"
                  aria-label="Envoyer une photo"
                  onClick={(e) => {
                    e.stopPropagation();
                    haptic('light');
                    photoInputRef.current?.click();
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </div>

              <div className="li nt" onClick={openGpx}>
                <div>
                  <div className="ttl">Carte GPX</div>
                  <div className="s2">Fichier .gpx de votre itinéraire</div>
                </div>
                <button
                  type="button"
                  className="mbtn-arrow"
                  aria-label="Voir mes fichiers GPX"
                  onClick={(e) => {
                    e.stopPropagation();
                    openGpx();
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </div>

              <div className="li nt" onClick={openTrails}>
                <div>
                  <div className="ttl">Randonnée</div>
                  <div className="s2">Itinéraires enregistrés et tracés réels</div>
                </div>
                <button
                  type="button"
                  className="mbtn-arrow"
                  aria-label="Ouvrir les randonnées"
                  onClick={(e) => {
                    e.stopPropagation();
                    openTrails();
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </div>

              <div className="li nt" onClick={openEquip}>
                <div>
                  <div className="ttl">Équipement</div>
                  <div className="s2">Depuis votre inventaire</div>
                </div>
                <button
                  type="button"
                  className="mbtn-arrow"
                  aria-label="Ouvrir l’équipement"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEquip();
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </div>

              <div className="li nt" onClick={openKits}>
                <div>
                  <div className="ttl">Kit</div>
                  <div className="s2">Un kit de matériel</div>
                </div>
                <button
                  type="button"
                  className="mbtn-arrow"
                  aria-label="Ouvrir les kits"
                  onClick={(e) => {
                    e.stopPropagation();
                    openKits();
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {view === 'kit' && (
            loadingKits ? (
              <div className="msk-list" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div className="msk-row" key={i}>
                    <span className="msk-ico" />
                    <span className="msk-lines">
                      <span className="msk-line w70" />
                      <span className="msk-line w45" />
                    </span>
                  </div>
                ))}
              </div>
            ) : filteredKits.length === 0 ? (
              <div className="li nt">
                <div>
                  <div className="ttl">{searchQuery ? 'Aucun résultat' : 'Aucun kit à partager'}</div>
                  <div className="s2">{searchQuery ? 'Essayez un autre mot-clé.' : 'Vos kits de matériel apparaîtront ici.'}</div>
                </div>
                <button
                  type="button"
                  className="mbtn-arrow"
                  aria-label="Retour"
                  onClick={backToMenu}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            ) : (
              <div style={SCROLL}>
                {filteredKits.map((kit) => {
                  const count = Array.isArray(kit.materiel_kit_items) ? kit.materiel_kit_items.length : 0;
                  const weightKg =
                    typeof kit.total_weight_g === 'number' && kit.total_weight_g > 0
                      ? `${(kit.total_weight_g / 1000).toFixed(1).replace('.', ',')} kg`
                      : null;
                  const metaLabel = [
                    count > 0 ? `${count} pièce${count > 1 ? 's' : ''}` : null,
                    weightKg,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Kit de matériel';
                  return (
                    <div
                      className="li"
                      key={kit.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        haptic('light');
                        setPreview({ type: 'kit', item: kit });
                      }}
                    >
                      <span className="avi" aria-hidden="true">
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M7 8V6a5 5 0 0 1 10 0v2" />
                          <rect x="5" y="8" width="14" height="12" rx="3" />
                          <path d="M9 13h6" />
                        </svg>
                      </span>
                      <div>
                        <div className="ttl">
                          <span>{kit.name}</span>
                        </div>
                        <div className="s2">{metaLabel}</div>
                      </div>
                      <button
                        type="button"
                        className="mbtn-arrow"
                        aria-label={`Prévisualiser le kit ${kit.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          haptic('light');
                          setPreview({ type: 'kit', item: kit });
                        }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M9 6l6 6-6 6" />
                        </svg>
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {view === 'equip' && (
            loadingInv ? (
              <div className="msk-list" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div className="msk-row" key={i}>
                    <span className="msk-ico" />
                    <span className="msk-lines">
                      <span className="msk-line w70" />
                      <span className="msk-line w45" />
                    </span>
                  </div>
                ))}
              </div>
            ) : filteredInventory.length === 0 ? (
              <div className="li nt">
                <div>
                  <div className="ttl">{searchQuery ? 'Aucun résultat' : 'Aucun équipement disponible'}</div>
                  <div className="s2">{searchQuery ? 'Essayez un autre mot-clé.' : 'Vos matériels enregistrés apparaîtront ici.'}</div>
                </div>
                <button
                  type="button"
                  className="mbtn-arrow"
                  aria-label="Retour"
                  onClick={backToMenu}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            ) : (
              <div style={SCROLL}>
                {filteredInventory.map((item) => (
                  <div className="li" key={item.id}>
                    <span className="avi" aria-hidden="true">
                      {item.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.photo_url}
                          alt=""
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <svg
                          width="17"
                          height="17"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                          <line x1="12" y1="22.08" x2="12" y2="12" />
                        </svg>
                      )}
                    </span>
                    <div>
                      <div className="ttl">
                        <span>{item.name}</span>
                      </div>
                      <div className="s2">{item.category || 'Équipement'}</div>
                    </div>
                    <button
                      type="button"
                      className="mbtn-arrow"
                      aria-label={`Prévisualiser l’équipement ${item.name}`}
                      onClick={() => {
                        haptic('light');
                        setPreview({ type: 'product', item });
                      }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 6l6 6-6 6" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )
          )}

          {view === 'trail' && (
            loadingTrails || (trailTab === 'catalog' && loadingCatalog) ? (
              <div className="msk-list" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div className="msk-row" key={i}>
                    <span className="msk-ico" />
                    <span className="msk-lines">
                      <span className="msk-line w70" />
                      <span className="msk-line w45" />
                    </span>
                  </div>
                ))}
              </div>
            ) : filteredTrails.length === 0 ? (
              <div className="li nt">
                <div>
                  <div className="ttl">{searchQuery ? 'Aucun itinéraire trouvé' : 'Aucun tracé enregistré'}</div>
                  <div className="s2">
                    {searchQuery
                      ? 'Essayez un autre mot-clé.'
                      : trailTab === 'saved'
                        ? 'Enregistrez un parcours dans Explorer ou explorez le catalogue.'
                        : 'Aucun sentier disponible pour cette recherche.'}
                  </div>
                </div>
                <button
                  type="button"
                  className="mbtn"
                  onClick={() => (trailTab === 'saved' ? setTrailTab('catalog') : backToMenu())}
                >
                  {trailTab === 'saved' ? 'Catalogue' : 'Retour'}
                </button>
              </div>
            ) : (
              <div style={SCROLL}>
                {filteredTrails.map((t) => (
                  <div
                    className="li"
                    key={t.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => openTrailPreview(t, false)}
                  >
                    <span className="avi" aria-hidden="true">
                      <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m3 18 6-10 4 6 2-3 4 7H3Z" />
                      </svg>
                    </span>
                    <div>
                      <div className="ttl">
                        <span>{t.name}</span>
                      </div>
                      <div className="s2">
                        {[
                          t.distance_km != null ? `${String(t.distance_km).replace('.', ',')} km` : null,
                          t.elevation_gain_m != null ? `+${t.elevation_gain_m} m` : null,
                          t.region,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="mbtn-arrow"
                      aria-label={`Prévisualiser la randonnée ${t.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        openTrailPreview(t, false);
                      }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 6l6 6-6 6" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )
          )}

          {view === 'gpx' && (
            <div style={SCROLL}>
              <div
                className="li nt"
                style={{ marginBottom: 8, cursor: 'pointer' }}
                onClick={() => gpxInputRef.current?.click()}
              >
                <div>
                  <div className="ttl">Importer un fichier GPX</div>
                  <div className="s2">Depuis vos fichiers locaux ou iCloud Drive</div>
                </div>
                <button
                  type="button"
                  className="mbtn-arrow"
                  aria-label="Choisir un fichier GPX"
                  onClick={(e) => {
                    e.stopPropagation();
                    gpxInputRef.current?.click();
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </button>
              </div>

              {(savedTrails.length > 0 ? savedTrails : catalogTrails).map((t) => (
                <div
                  className="li"
                  key={`gpx-${t.id}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => openTrailPreview(t, true)}
                >
                  <span className="avi" aria-hidden="true">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m3 18 6-10 4 6 2-3 4 7H3Z" />
                    </svg>
                  </span>
                  <div>
                    <div className="ttl">
                      <span>{t.name}.gpx</span>
                    </div>
                    <div className="s2">
                      {[
                        t.distance_km != null ? `${String(t.distance_km).replace('.', ',')} km` : null,
                        t.region || 'Tracé GPX vérifié',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="mbtn-arrow"
                    aria-label={`Prévisualiser ${t.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      openTrailPreview(t, true);
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      </div>
    </AccountDrawerHost>
  );
};
