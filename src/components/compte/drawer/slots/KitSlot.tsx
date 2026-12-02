'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  KitCard,
  KIT_CARD_CSS,
  resolveKitViewer,
  type KitEntry,
  type KitProductView,
  type KitViewer,
} from '../cards/KitCard';
import {
  GearRow,
  GEAR_ROW_CSS,
  gearCategory,
  type GearEntry,
} from '../cards/GearRow';
import type { PickerProduct } from '@/features/community/create/kit/types';

const KitProductSheetV2 = dynamic(
  () =>
    import('@/features/community/v2/create/kit/KitProductSheetV2').then(
      (mod) => mod.KitProductSheetV2
    ),
  { ssr: false }
);

function kitProductToPicker(
  product: KitProductView,
  kitName: string
): PickerProduct {
  const priceLabel =
    typeof product.priceCents === 'number' && product.priceCents > 0
      ? `${(product.priceCents / 100)
          .toFixed(product.priceCents % 100 === 0 ? 0 : 2)
          .replace('.', ',')} €`
      : null;

  return {
    key: product.id,
    source: product.isLent ? 'pret' : 'inventory',
    id: product.id,
    name: product.name,
    brand: product.brand ?? null,
    category: product.category ?? null,
    weightG: product.weightG ?? null,
    image: product.image ?? null,
    wear: null,
    conditionLabel: product.condition ?? (product.isLent ? 'Prêté' : 'Dans mon kit'),
    description: product.description ?? `Inclus dans ${kitName}.`,
    priceLabel,
    owner: null,
    cartable: null,
    ownershipId: null,
    productId: null,
  };
}

export type KitLens = 'kits' | 'inventory';
export type { KitViewer };

export interface KitSlotProps {
  /** Lentille du slot Kit : Kits ou Inventaire. */
  lens?: KitLens | string;
  /** Payload du bootstrap (`{ kits, gearItems, viewer… }`). */
  payload?: unknown;
  /** Raccourci de test/usage direct, prioritaire sur le payload. */
  kits?: KitEntry[];
  gearItems?: GearEntry[];
  /** Propriétaire ou visiteur ; sinon déduit du payload. */
  viewer?: KitViewer;
  [key: string]: unknown;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function readRows<T>(record: Record<string, unknown>, key: string): T[] {
  const value = record[key];
  return Array.isArray(value) ? (value as T[]) : [];
}

/** Sections par catégorie, dans l'ordre réel de l'inventaire. */
function groupGear(items: GearEntry[]): Array<[string, GearEntry[]]> {
  const groups = new Map<string, GearEntry[]>();
  for (const item of items) {
    const category = gearCategory(item);
    const group = groups.get(category);
    if (group) group.push(item);
    else groups.set(category, [item]);
  }
  return [...groups.entries()];
}

function gearKey(item: GearEntry, index: number): string {
  return (
    (typeof item.realId === 'string' && item.realId) ||
    (typeof item.id === 'string' && item.id) ||
    `gear-${index}`
  );
}

/**
 * Slot Kit du drawer Profil (`lens: 'kits' | 'inventory'`).
 *
 * - Kits : une `KitCard` par kit, avec image produit systématique et les
 *   actions kit existantes (fork, partage, fiche/référencement, royalties,
 *   historique, découverte).
 * - Inventaire : une `GearRow` par objet, sections par catégorie, image
 *   produit 44 px ; le visiteur ne voit ni prix ni prêt.
 *
 * Aucune donnée n'est inventée : tout vient des props ou du payload du
 * bootstrap ; un tableau vide donne l'état vide explicite du plan.
 */
export function KitSlot({
  lens = 'kits',
  payload,
  kits,
  gearItems,
  viewer,
}: KitSlotProps) {
  const inventoryLens = lens === 'inventory';
  const records = asRecord(payload);
  const kitList = Array.isArray(kits) ? kits : readRows<KitEntry>(records, 'kits');
  const gearList = Array.isArray(gearItems)
    ? gearItems
    : readRows<GearEntry>(records, 'gearItems');
  // Une lecture en échec n'est pas un inventaire vide : on le dit sans
  // transformer l'absence de données en « aucun matériel ».
  const gearUnavailable =
    !Array.isArray(gearItems) && records.gearItemsUnavailable === true;
  const kitsUnavailable =
    !Array.isArray(kits) && records.kitsUnavailable === true;
  // Les kits peuvent être lisibles alors que leur composition ou leurs visuels
  // manquent : on garde les cartes et on signale la lecture partielle.
  const kitContentUnavailable =
    !Array.isArray(kits) && records.kitContentUnavailable === true;
  const kitVisualsUnavailable =
    !Array.isArray(kits) && records.kitVisualsUnavailable === true;
  const kitNotice = kitContentUnavailable
    ? 'Le contenu détaillé des kits est momentanément indisponible.'
    : kitVisualsUnavailable
      ? 'Les visuels des kits sont momentanément indisponibles.'
      : null;
  const resolvedViewer = resolveKitViewer(viewer, records);
  const rootRef = useRef<HTMLDivElement>(null);
  const [availableHeight, setAvailableHeight] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    const host = root?.closest('.lkdv-drawer-viewport, .lkdv-slot-shell') as HTMLElement | null;
    if (!host) return;
    const measure = () =>
      setAvailableHeight(Math.max(380, Math.floor(host.getBoundingClientRect().height) - 96));
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(host);
    return () => observer?.disconnect();
  }, []);
  const unavailable = inventoryLens ? gearUnavailable : kitsUnavailable;
  const empty = inventoryLens ? gearList.length === 0 : kitList.length === 0;

  return (
    <div
      ref={rootRef}
      className="lkdv-kit-slot"
      data-testid="slot-content"
      data-slot="kit"
      data-lens={inventoryLens ? 'inventory' : 'kits'}
      data-viewer={resolvedViewer}
      data-state={unavailable ? 'error' : empty ? 'empty' : 'ready'}
    >
      <style
        dangerouslySetInnerHTML={{ __html: KIT_SLOT_CSS + KIT_CARD_CSS + GEAR_ROW_CSS }}
      />

      {inventoryLens ? (
        gearUnavailable ? (
          <div className="lkdv-slot-state" data-state="error" role="status">
            <span className="lkdv-slot-state-ico" aria-hidden="true">
              ⚠
            </span>
            <p>Matériel momentanément indisponible.</p>
          </div>
        ) : gearList.length === 0 ? (
          <div className="lkdv-slot-state" data-state="empty">
            <span className="lkdv-slot-state-ico" aria-hidden="true">
              ○
            </span>
            <p>Aucun matériel enregistré.</p>
          </div>
        ) : (
          <div className="lkdv-gear-groups">
            {groupGear(gearList).map(([category, items]) => (
              <section
                key={category}
                className="lkdv-gear-group"
                aria-label={`Inventaire — ${category}`}
              >
                <h3 className="lkdv-gear-cat">{category}</h3>
                <ul className="lkdv-gear-list" aria-label={`Matériel ${category}`}>
                  {items.map((item, index) => (
                    <GearRow
                      key={gearKey(item, index)}
                      item={item}
                      viewer={resolvedViewer}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )
      ) : kitsUnavailable ? (
        <div className="lkdv-slot-state" data-state="error" role="status">
          <span className="lkdv-slot-state-ico" aria-hidden="true">
            ⚠
          </span>
          <p>Kits momentanément indisponibles.</p>
        </div>
      ) : kitList.length === 0 ? (
        <div className="lkdv-slot-state" data-state="empty">
          <span className="lkdv-slot-state-ico" aria-hidden="true">
            ○
          </span>
          <p>Aucun kit enregistré.</p>
        </div>
      ) : (
        <>
          {kitNotice ? (
            <p className="lkdv-kit-note" role="note">
              {kitNotice}
            </p>
          ) : null}
          <ul className="lkdv-kit-list" aria-label="Kits enregistrés">
            {kitList.map((kit, index) => {
              const key =
                (typeof kit.realId === 'string' && kit.realId) ||
                (typeof kit.id === 'string' && kit.id) ||
                `kit-${index}`;
              const kitDisplayName =
                (typeof kit.n === 'string' && kit.n.trim()) ||
                (typeof kit.name === 'string' && kit.name.trim()) ||
                'Mon kit';
              return (
                <li key={key} className="lkdv-kit-list-item">
                  <KitCard
                    kit={kit}
                    viewer={resolvedViewer}
                    payload={records}
                    expandedHeight={availableHeight || undefined}
                    contentUnavailable={kitContentUnavailable}
                    renderProductPane={({
                      product,
                      products,
                      index,
                      totalWeightG,
                      onPrev,
                      onNext,
                      onBack,
                    }) => (
                      <KitProductSheetV2
                        embedded
                        product={kitProductToPicker(product, kitDisplayName)}
                        initialCategory={product.category || undefined}
                        currentKitWeightG={totalWeightG}
                        alreadyInKit
                        positionLabel={`${index + 1} / ${products.length}`}
                        hasPrev={products.length > 1}
                        hasNext={products.length > 1}
                        onPrev={onPrev}
                        onNext={onNext}
                        onAdd={() => onBack()}
                        onClose={onBack}
                      />
                    )}
                  />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

export const KIT_SLOT_CSS = `
.lkdv-kit-slot{display:flex!important;flex-direction:column!important;gap:8px!important;width:100%!important;min-width:0!important;box-sizing:border-box!important;}
.lkdv-kit-note{margin:0!important;padding:7px 10px!important;border-radius:12px!important;background:var(--card-tint-strong,rgba(236,244,233,.72))!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.85),0 0 0 .5px rgba(23,43,36,.07)!important;font:500 11px/1.35 var(--sf,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif)!important;color:var(--label2,#56665D)!important;}
.lkdv-kit-list{list-style:none!important;margin:0!important;padding:0 0 52px 0!important;display:flex!important;flex-direction:column!important;gap:8px!important;width:100%!important;min-width:0!important;}
.lkdv-kit-list-item{min-width:0!important;margin:0!important;padding:0!important;}
`;

export default KitSlot;
