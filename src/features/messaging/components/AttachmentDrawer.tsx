'use client';

// src/features/messaging/components/AttachmentDrawer.tsx
//
// Clic sur un partage (kit, GPX, randonnée, équipement, note vocale, fichier) :
// - Équipement (`product`) : ouvre directement la vraie fiche produit canonique
//   `<KitProductSheetV2 />` sur place, enrichie depuis Supabase (`products`).
// - GPX : téléchargé puis dessiné sur une vraie carte.
// - Autres partages : drawer par-dessus la conversation.

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { toast } from 'sonner';
import { AccountDrawerHost } from '@/design/account/AccountDrawerHost';
import { useResolvedAttachmentUrl } from '@/features/messaging/hooks/useAttachmentUrl';
import { TraceMap, type TraceLineString } from './TraceMap';
import type { Message } from '../types/messaging.types';
import { GPXEngine } from '@/features/hiking/gpx/GPXEngine';
import { createClient } from '@/lib/supabase/client';
import { addToCart } from '@/lib/cart';
import type { PickerProduct } from '@/features/community/create/kit/types';
import type { UnifiedProduct } from '@/hooks/useEquipment';

const KitProductSheetV2 = dynamic(
  () =>
    import('@/features/community/v2/create/kit/KitProductSheetV2').then(
      (m) => m.KitProductSheetV2,
    ),
  { ssr: false },
);

export interface AttachmentDrawerProps {
  message: Message | null;
  onClose: () => void;
}

function buildInitialPickerProduct(message: Message): PickerProduct {
  const meta = (message.metadata ?? {}) as Record<string, unknown>;
  const rawId =
    (typeof meta.product_id === 'string' && meta.product_id.trim()) ||
    (typeof meta.id === 'string' && meta.id.trim()) ||
    message.id;
  const name =
    (typeof meta.name === 'string' && meta.name.trim()) ||
    (typeof message.content === 'string' && message.content.trim()) ||
    'Équipement';
  const brand = typeof meta.brand === 'string' && meta.brand.trim() ? meta.brand.trim() : null;
  const category =
    typeof meta.category === 'string' && meta.category.trim() ? meta.category.trim() : 'Équipement';
  const weightG =
    typeof meta.weight_g === 'number' && Number.isFinite(meta.weight_g) ? Math.round(meta.weight_g) : null;
  const priceCents =
    typeof meta.price_cents === 'number' && Number.isFinite(meta.price_cents)
      ? meta.price_cents
      : null;
  const priceEur = priceCents !== null ? priceCents / 100 : null;
  const priceLabel =
    priceEur !== null ? `${priceEur.toFixed(2).replace('.', ',')} €` : null;
  const image =
    typeof meta.photo_url === 'string' && meta.photo_url.trim() ? meta.photo_url.trim() : null;
  const description =
    typeof meta.description === 'string' && meta.description.trim()
      ? meta.description.trim()
      : null;

  return {
    key: `msg-product-${rawId}`,
    source: 'achat',
    id: rawId,
    name,
    brand,
    category,
    weightG,
    image,
    wear: null,
    description,
    priceLabel,
    cartable: null,
    ownershipId: null,
    productId: rawId,
  };
}

function ProductAttachmentSheet({
  message,
  onClose,
}: {
  message: Message;
  onClose: () => void;
}) {
  const initial = useMemo(() => buildInitialPickerProduct(message), [message]);
  const [product, setProduct] = useState<PickerProduct>(initial);

  useEffect(() => {
    setProduct(initial);
  }, [initial]);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    async function hydrateFromCatalog() {
      try {
        const meta = (message.metadata ?? {}) as Record<string, unknown>;
        const candidateId =
          (typeof meta.product_id === 'string' && meta.product_id.trim()) ||
          (typeof meta.id === 'string' && meta.id.trim()) ||
          null;
        const candidateName = initial.name.trim();

        type CatalogRow = {
          id: string;
          slug?: string | null;
          name?: string | null;
          brand?: string | null;
          category?: string | null;
          description?: string | null;
          price?: number | null;
          price_cents?: number | null;
          weight_g?: number | null;
          image_url?: string | null;
          images?: string[] | null;
          in_stock?: boolean | null;
          stock?: number | null;
        };

        let row: CatalogRow | null = null;
        if (candidateId) {
          const { data } = await supabase
            .from('products')
            .select(
              'id, slug, name, brand, category, description, price, price_cents, weight_g, image_url, images, in_stock, stock',
            )
            .eq('id', candidateId)
            .maybeSingle();
          if (data) row = data as CatalogRow;
        }
        if (!row && candidateName) {
          const { data } = await supabase
            .from('products')
            .select(
              'id, slug, name, brand, category, description, price, price_cents, weight_g, image_url, images, in_stock, stock',
            )
            .ilike('name', `%${candidateName.replace(/[%_]/g, '')}%`)
            .limit(1)
            .maybeSingle();
          if (data) row = data as CatalogRow;
        }

        if (cancelled || !row) return;

        const priceEur =
          typeof row.price === 'number' && Number.isFinite(row.price)
            ? row.price
            : typeof row.price_cents === 'number' && Number.isFinite(row.price_cents)
              ? row.price_cents / 100
              : null;
        const resolvedImage =
          (typeof row.image_url === 'string' && row.image_url.trim()) ||
          (Array.isArray(row.images) && typeof row.images[0] === 'string' ? row.images[0] : null) ||
          initial.image;
        const resolvedName = row.name?.trim() || initial.name;
        const resolvedWeight =
          typeof row.weight_g === 'number' && Number.isFinite(row.weight_g)
            ? Math.round(row.weight_g)
            : initial.weightG;

        const cartable: UnifiedProduct | null =
          priceEur !== null
            ? ({
                id: row.id,
                slug: row.slug || row.id,
                name: resolvedName,
                brand: row.brand || initial.brand || 'LKDV',
                category: row.category || initial.category || 'Équipement',
                price: priceEur,
                image: resolvedImage || '/assets/images/product-backpack.jpg',
                weight_g: resolvedWeight ?? undefined,
                description: row.description || initial.description || '',
                inStock: row.in_stock !== false && (row.stock == null || row.stock > 0),
              } as unknown as UnifiedProduct)
            : null;

        setProduct((prev) => ({
          ...prev,
          id: row!.id,
          productId: row!.id,
          name: resolvedName,
          brand: row!.brand?.trim() || prev.brand,
          category: row!.category?.trim() || prev.category,
          weightG: resolvedWeight,
          image: resolvedImage,
          description: row!.description?.trim() || prev.description,
          priceLabel:
            priceEur !== null ? `${priceEur.toFixed(2).replace('.', ',')} €` : prev.priceLabel,
          cartable,
        }));
      } catch {
        /* fallback sur les métadonnées du message */
      }
    }

    void hydrateFromCatalog();
    return () => {
      cancelled = true;
    };
  }, [initial, message.metadata]);

  return (
    <KitProductSheetV2
      product={product}
      initialCategory={product.category ?? undefined}
      currentKitWeightG={0}
      onClose={onClose}
      onAdd={(selected, overrides) => {
        if (selected.cartable) {
          addToCart(selected.cartable, overrides.quantity ?? 1);
          toast.success(`${selected.name} ajouté au panier`);
        } else {
          toast.success(`${selected.name} enregistré dans vos favoris matériel`);
        }
        onClose();
      }}
    />
  );
}

function AttachmentGpx({ content }: { content: string }) {
  const url = useResolvedAttachmentUrl(content);
  const [xml, setXml] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    fetch(url)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('http'))))
      .then((text) => {
        if (!cancelled) setXml(text);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  const geojson = useMemo<TraceLineString | null>(() => {
    if (!xml) return null;
    const coords = GPXEngine.extractCoordinates(xml);
    return coords.length > 1 ? { type: 'LineString', coordinates: coords } : null;
  }, [xml]);

  const points = geojson?.coordinates.length ?? 0;

  if (failed) return <p className="mattach-note">Le fichier n&apos;a pas pu être chargé.</p>;
  if (!xml) return <div className="mattach-skeleton" aria-hidden="true" />;
  if (!geojson) return <p className="mattach-note">Ce fichier ne contient pas de tracé exploitable.</p>;

  return (
    <>
      <TraceMap geojson={geojson} height={280} />
      <div className="mattach-meta">
        <span>{points} points</span>
        <a className="mattach-link" href={url ?? '#'} download>
          Télécharger le GPX
        </a>
      </div>
    </>
  );
}

function AttachmentMedia({ message }: { message: Message }) {
  const url = useResolvedAttachmentUrl(message.content);
  if (message.message_type === 'audio') {
    return url ? (
      <audio className="mattach-audio" src={url} controls />
    ) : (
      <div className="mattach-skeleton" aria-hidden="true" />
    );
  }
  if (message.message_type === 'video') {
    return url ? (
      <video className="mattach-video" src={url} controls playsInline />
    ) : (
      <div className="mattach-skeleton" aria-hidden="true" />
    );
  }
  const name = message.content.split('/').pop() ?? 'Pièce jointe';
  return (
    <div className="mattach-file">
      <span>{name}</span>
      {url ? (
        <a className="mattach-link" href={url} target="_blank" rel="noreferrer">
          Ouvrir le fichier
        </a>
      ) : null}
    </div>
  );
}

function AttachmentSummary({ message }: { message: Message }) {
  const meta = message.metadata ?? {};
  const rows: Array<{ label: string; value: string }> = [];

  if (message.message_type === 'kit') {
    if (typeof meta.kit_name === 'string') rows.push({ label: 'Kit', value: meta.kit_name });
    if (typeof meta.items_count === 'number') {
      rows.push({ label: 'Éléments', value: String(meta.items_count) });
    }
  }
  if (message.message_type === 'trail') {
    if (typeof meta.distance_km === 'number') {
      rows.push({ label: 'Distance', value: `${meta.distance_km.toFixed(1)} km` });
    }
    if (typeof meta.elevation_gain_m === 'number') {
      rows.push({ label: 'Dénivelé', value: `+${Math.round(meta.elevation_gain_m)} m` });
    }
    if (typeof meta.region === 'string') rows.push({ label: 'Région', value: meta.region });
  }

  if (rows.length === 0) return null;
  return (
    <dl className="mattach-rows">
      {rows.map((row) => (
        <div key={row.label}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function headingFor(message: Message): string {
  switch (message.message_type) {
    case 'gpx':
      return 'Trace GPX';
    case 'kit':
      return String(message.metadata?.kit_name || 'Kit partagé');
    case 'trail':
      return String(message.metadata?.name || 'Randonnée');
    case 'product':
      return String(message.metadata?.name || 'Équipement');
    case 'audio':
      return 'Note vocale';
    case 'video':
      return 'Vidéo';
    default:
      return 'Pièce jointe';
  }
}

export function AttachmentDrawer({ message, onClose }: AttachmentDrawerProps) {
  if (!message) {
    return (
      <AccountDrawerHost open={false} variant="card" title="" onClose={onClose}>
        <div />
      </AccountDrawerHost>
    );
  }

  // Produit partagé : ouvre directement le vrai drawer fiche produit LKDV sur place.
  if (message.message_type === 'product') {
    return <ProductAttachmentSheet message={message} onClose={onClose} />;
  }

  const isGpx = message.message_type === 'gpx';
  const isMedia =
    message.message_type === 'audio' ||
    message.message_type === 'video' ||
    message.message_type === 'file';

  return (
    <AccountDrawerHost open variant="card" title={headingFor(message)} hideHeader onClose={onClose}>
      <div className="mattach-scroll">
        <h3 className="mattach-title">{headingFor(message)}</h3>
        {isGpx ? <AttachmentGpx content={message.content} /> : null}
        {isMedia ? <AttachmentMedia message={message} /> : null}
        {!isGpx && !isMedia ? <AttachmentSummary message={message} /> : null}
        {message.content && !isGpx && !isMedia && message.message_type === 'text' ? (
          <p className="mattach-note">{message.content}</p>
        ) : null}
      </div>
    </AccountDrawerHost>
  );
}
