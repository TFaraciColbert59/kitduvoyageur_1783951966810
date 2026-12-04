'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { createPortal } from 'react-dom';
import { ChevronRight, Plus } from 'lucide-react';
import { generatedProductImage } from '@/components/compte/drawer/cards/productImage';
import type { PickerProduct } from '@/features/community/create/kit/types';
import type { ProductAddOverrides } from '@/features/community/v2/create/kit/KitProductSheetV2';
import { DrawerSection, EmptyBox, StatusBadge } from './DrawerPrimitives';
import { formatWeight } from './kitMath';
import type { CockpitData } from './model';
import ds from './cockpitDrawers.module.css';

const KitCatalogDrawerV2 = dynamic(
  () =>
    import('@/features/community/v2/create/kit/KitCatalogDrawerV2').then(
      (mod) => mod.KitCatalogDrawerV2,
    ),
  { ssr: false },
);

const KitProductSheetV2 = dynamic(
  () =>
    import('@/features/community/v2/create/kit/KitProductSheetV2').then(
      (mod) => mod.KitProductSheetV2,
    ),
  { ssr: false },
);

type CockpitKitItem = CockpitData['kit'][number];

function toPickerProduct(item: CockpitKitItem): PickerProduct {
  const source: PickerProduct['source'] = item.shopProductId
    ? 'achat'
    : 'inventory';
  return {
    key: item.id,
    source,
    id: item.shopProductId ?? item.inventoryItemId ?? item.id,
    name: item.title,
    brand: null,
    category: item.category ?? 'Divers',
    weightG: item.weightGrams ?? null,
    image: generatedProductImage(item.title, item.category ?? undefined),
    wear: null,
    priceLabel: null,
    cartable: null,
    productId: item.shopProductId ?? null,
    ownershipId: item.inventoryItemId ?? null,
    conditionLabel: item.condition ?? (item.packed ? 'Préparé' : 'À préparer'),
    description: item.notes ?? null,
  };
}

export interface HubKitChecklistBlockProps {
  items: CockpitKitItem[];
  totalWeightGrams: number;
  canEdit: boolean;
  fixture: boolean;
  onToggleKitItem: (itemId: string, nextPacked: boolean) => void;
  onAddKitItem?: (
    product: PickerProduct,
    targetCategory?: string,
    overrides?: ProductAddOverrides,
  ) => void;
  onRemoveKitItem?: (itemId: string) => void;
}

export function HubKitChecklistBlock({
  items,
  totalWeightGrams,
  canEdit,
  fixture,
  onToggleKitItem,
  onAddKitItem,
  onRemoveKitItem,
}: HubKitChecklistBlockProps) {
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const addedKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const item of items) {
      keys.add(item.id);
      if (item.shopProductId) keys.add(item.shopProductId);
      if (item.inventoryItemId) keys.add(item.inventoryItemId);
      keys.add(item.title.trim().toLowerCase());
    }
    return keys;
  }, [items]);

  const activeItem = activeIndex != null ? items[activeIndex] ?? null : null;
  const activeProduct = useMemo(
    () => (activeItem ? toPickerProduct(activeItem) : null),
    [activeItem],
  );

  const canAdd = canEdit && !fixture && typeof onAddKitItem === 'function';

  const addTrigger = canAdd ? (
    <button
      type="button"
      className={ds.kitAddPill}
      style={{ width: 32, height: 32, padding: 0, justifyContent: 'center' }}
      onClick={() => setCatalogOpen(true)}
      aria-label="Ajouter un produit à l'équipement du voyage"
      title="Ajouter un produit"
    >
      <Plus size={16} strokeWidth={2.4} aria-hidden="true" />
    </button>
  ) : null;

  return (
    <>
      {items.length > 0 ? (
        <DrawerSection title="Équipement du voyage" right={addTrigger}>
          {items.map((item, idx) => {
            const thumb = generatedProductImage(item.title, item.category ?? undefined);
            return (
              <div
                key={item.id}
                className={`${ds.row} ${ds.kitProductRow}`}
                style={{ opacity: item.packed ? 0.72 : 1 }}
              >
                {canEdit && !fixture && (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.packed}
                    aria-label={`Marquer ${item.title} comme préparé`}
                    className={ds.checkCircleBtn}
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleKitItem(item.id, !item.packed);
                    }}
                  >
                    <span className={ds.checkCircle} data-checked={item.packed} aria-hidden="true">
                      {item.packed && '✓'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className={ds.kitProductTrigger}
                  aria-label={`Ouvrir la fiche produit de ${item.title}`}
                  onClick={() => setActiveIndex(idx)}
                >
                  <span className={ds.kitProductThumb} aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumb} alt="" loading="lazy" />
                  </span>
                  <span className={ds.rowBody}>
                    <span
                      className={ds.rowTitle}
                      style={{ textDecoration: item.packed ? 'line-through' : undefined }}
                    >
                      {item.title}
                      {item.amount > 1 ? ` × ${item.amount}` : ''}
                    </span>
                    <span className={ds.rowSub}>
                      {item.packed ? 'Préparé' : 'À préparer'}
                      {item.category ? ` · ${item.category}` : ''}
                      {item.weightGrams ? ` · ${formatWeight(item.weightGrams * item.amount)}` : ''}
                    </span>
                  </span>
                  <span className={ds.rowRight}>
                    {item.vital && !item.packed && <StatusBadge tone="bad">Vital</StatusBadge>}
                    {item.shared && <StatusBadge tone="good">Partagé</StatusBadge>}
                    <ChevronRight size={15} className={ds.kitProductChevron} aria-hidden="true" />
                  </span>
                </button>
              </div>
            );
          })}
        </DrawerSection>
      ) : (
        <div className={ds.kitEmptyWrap}>
          <EmptyBox icon="backpack" message="Aucun équipement listé pour ce jour." />
          {canAdd && (
            <button
              type="button"
              className={ds.kitAddPillLarge}
              onClick={() => setCatalogOpen(true)}
            >
              <Plus size={16} strokeWidth={2.3} aria-hidden="true" />
              <span>Ajouter un produit depuis le catalogue</span>
            </button>
          )}
        </div>
      )}

      {canAdd && catalogOpen && typeof document !== 'undefined'
        ? createPortal(
            <div style={{ position: 'fixed', inset: 0, zIndex: 550, isolation: 'isolate' }}>
              <KitCatalogDrawerV2
                open={catalogOpen}
                inventory={[]}
                addedKeys={addedKeys}
                currentKitWeightG={totalWeightGrams}
                addedCount={items.length}
                onClose={() => setCatalogOpen(false)}
                onAddProduct={(product, targetCategory, overrides) => {
                  onAddKitItem?.(product, targetCategory, overrides);
                }}
                onRemoveProduct={(product) => {
                  const match = items.find(
                    (it) =>
                      it.id === product.id ||
                      it.shopProductId === product.id ||
                      it.inventoryItemId === product.id ||
                      it.title.trim().toLowerCase() === product.name.trim().toLowerCase(),
                  );
                  if (match) onRemoveKitItem?.(match.id);
                }}
                onCreateCustom={(presetName, category) => {
                  const trimmed = presetName.trim();
                  if (!trimmed) return;
                  onAddKitItem?.({
                    key: `custom-${trimmed.toLowerCase()}`,
                    source: 'inventory',
                    id: `custom-${Date.now()}`,
                    name: trimmed,
                    brand: null,
                    category: category ?? 'Divers',
                    weightG: null,
                    image: null,
                    wear: null,
                    priceLabel: null,
                    cartable: null,
                  });
                }}
              />
            </div>,
            document.body,
          )
        : null}

      {activeItem && activeProduct && typeof document !== 'undefined'
        ? createPortal(
            <div style={{ position: 'fixed', inset: 0, zIndex: 600, isolation: 'isolate' }}>
              <KitProductSheetV2
                product={activeProduct}
                initialCategory={activeItem.category ?? undefined}
                currentKitWeightG={totalWeightGrams}
                alreadyInKit
                positionLabel={`${(activeIndex ?? 0) + 1} / ${items.length}`}
                hasPrev={(activeIndex ?? 0) > 0}
                hasNext={(activeIndex ?? 0) < items.length - 1}
                onPrev={() =>
                  setActiveIndex((prev) => (prev != null && prev > 0 ? prev - 1 : prev))
                }
                onNext={() =>
                  setActiveIndex((prev) =>
                    prev != null && prev < items.length - 1 ? prev + 1 : prev,
                  )
                }
                onClose={() => setActiveIndex(null)}
                onAdd={(product, overrides, keepOpen) => {
                  onAddKitItem?.(product, overrides.category, overrides);
                  if (!keepOpen) setActiveIndex(null);
                }}
                onRemove={
                  canEdit && !fixture && onRemoveKitItem
                    ? () => {
                        onRemoveKitItem(activeItem.id);
                        setActiveIndex(null);
                      }
                    : undefined
                }
              />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
