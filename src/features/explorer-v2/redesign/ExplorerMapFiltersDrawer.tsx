'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CloudDownload, Layers, Map as MapIcon, RotateCcw, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import type { MapBaseStyle } from '../state/types';
import type { AtomicExplorerPresetId, ExplorerPresetId } from '../state/presets';
import type { OfflinePackItem, UnifiedLayerItem } from '../types/encyclopedia';
import {
  LayersOfflineLens,
  LayersOverlaysLens,
  LayersPresetsLens,
  type LayersOfflineActiveDownload,
} from './lenses/LayersCategoryLenses';

export interface ExplorerMapFiltersDrawerProps {
  open: boolean;
  onClose: () => void;
  activePreset: ExplorerPresetId;
  onSelectPreset: (presetId: AtomicExplorerPresetId) => void;
  onResetFilters: () => void;
  layers: readonly UnifiedLayerItem[];
  onToggleLayer: (layerId: string, nextEnabled: boolean) => void;
  mapBaseStyle: MapBaseStyle;
  hasNationalTopo?: boolean;
  nationalTopoLabel?: string | null;
  onSelectBaseStyle: (style: MapBaseStyle) => void;
  coverageVisible: boolean;
  onToggleCoverage: () => void;
  offlinePacks: readonly OfflinePackItem[];
  offlineActiveDownload: LayersOfflineActiveDownload | null;
  currentSectorName: string;
  onDownloadCurrentSector: () => void;
  onFocusOfflinePack: (pack: OfflinePackItem) => void;
  onDeleteOfflinePack: (packId: string) => void;
}

export function ExplorerMapFiltersDrawer({
  open,
  onClose,
  activePreset,
  onSelectPreset,
  onResetFilters,
  layers,
  onToggleLayer,
  mapBaseStyle,
  hasNationalTopo = false,
  nationalTopoLabel = null,
  onSelectBaseStyle,
  coverageVisible,
  onToggleCoverage,
  offlinePacks,
  offlineActiveDownload,
  currentSectorName,
  onDownloadCurrentSector,
  onFocusOfflinePack,
  onDeleteOfflinePack,
}: ExplorerMapFiltersDrawerProps) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    document.body.classList.add('lkdv-dialog-open');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('lkdv-dialog-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const activeLayerCount = layers.filter((l) => l.enabled).length;
  const isModified = activePreset !== 'clean' || activeLayerCount > 0 || mapBaseStyle !== 'relief';

  const baseStyles: Array<{ id: MapBaseStyle; label: string }> = [
    { id: 'relief', label: 'Relief 3D' },
    { id: 'satellite', label: 'Satellite' },
    { id: 'plan', label: 'Plan' },
    ...(hasNationalTopo
      ? [{ id: 'national' as const, label: nationalTopoLabel?.trim() || 'IGN / National' }]
      : []),
  ];

  return createPortal(
    <div
      className="lkdv-mf-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Filtres de la carte"
      data-testid="xp20-map-filters-drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lkdv-mf-sheet" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="lkdv-mf-grabber-hit"
          aria-label="Fermer les filtres de la carte"
          onClick={onClose}
        >
          <span className="lkdv-mf-grabber" />
        </button>

        <div className="lkdv-mf-header">
          <div className="lkdv-mf-header-title">
            <span className="lkdv-mf-header-icon" aria-hidden="true">
              <SlidersHorizontal size={16} strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="lkdv-mf-title">Filtres de la carte</h2>
              <p className="lkdv-mf-subtitle">
                {activeLayerCount > 0
                  ? `${activeLayerCount} calque${activeLayerCount > 1 ? 's' : ''} actif${activeLayerCount > 1 ? 's' : ''}`
                  : 'Fond topo épuré'}
              </p>
            </div>
          </div>

          <div className="lkdv-mf-header-actions">
            {isModified ? (
              <button
                type="button"
                className="lkdv-mf-icon-btn"
                onClick={onResetFilters}
                aria-label="Réinitialiser les filtres en mode Épuré"
                title="Réinitialiser"
              >
                <RotateCcw size={15} strokeWidth={2.2} aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              className="lkdv-mf-icon-btn"
              onClick={onClose}
              aria-label="Fermer les filtres de la carte"
              title="Fermer"
            >
              <X size={16} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="lkdv-mf-body">
          {/* 1. Fond de carte (en haut du tiroir filtres) */}
          <section className="lkdv-mf-section" aria-label="Fond de carte">
            <div className="lkdv-mf-section-head">
              <MapIcon size={13} aria-hidden="true" />
              <span>Fond de carte</span>
            </div>
            <div className="lkdv-mf-style-row" role="radiogroup" aria-label="Style du fond de carte">
              {baseStyles.map((st) => {
                const active = mapBaseStyle === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`lkdv-mf-style-pill${active ? ' is-active' : ''}`}
                    onClick={() => onSelectBaseStyle(st.id)}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Pré-réglages rapides */}
          <section className="lkdv-mf-section" aria-label="Pré-réglages de carte">
            <div className="lkdv-mf-section-head">
              <Sparkles size={13} aria-hidden="true" />
              <span>Ambiances & pré-réglages</span>
            </div>
            <LayersPresetsLens activePreset={activePreset} onSelectPreset={onSelectPreset} />
          </section>

          {/* 3. Calques & filtres individuels */}
          <section className="lkdv-mf-section" aria-label="Calques détaillés">
            <div className="lkdv-mf-section-head">
              <Layers size={13} aria-hidden="true" />
              <span>Calques applicables</span>
            </div>
            <LayersOverlaysLens layers={layers} onToggleLayer={onToggleLayer} />
          </section>

          {/* 4. Zones hors-ligne */}
          <section className="lkdv-mf-section" aria-label="Cartes hors-ligne">
            <div className="lkdv-mf-section-head lkdv-mf-section-head-split">
              <span className="lkdv-mf-section-head-label">
                <CloudDownload size={13} aria-hidden="true" />
                <span>Hors-ligne</span>
              </span>
              <button
                type="button"
                className={`lkdv-mf-mini-toggle${coverageVisible ? ' is-active' : ''}`}
                aria-pressed={coverageVisible}
                onClick={onToggleCoverage}
              >
                {coverageVisible ? 'Emprises affichées' : 'Afficher emprises'}
              </button>
            </div>
            <LayersOfflineLens
              packs={offlinePacks}
              activeDownload={offlineActiveDownload}
              currentSectorName={currentSectorName}
              estimatedSizeMb={18}
              onDownloadCurrentSector={onDownloadCurrentSector}
              onFocusPack={onFocusOfflinePack}
              onDeletePack={onDeleteOfflinePack}
            />
          </section>
        </div>
      </div>
    </div>,
    document.body,
  );
}
