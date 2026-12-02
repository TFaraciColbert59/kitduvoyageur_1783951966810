'use client';

import React from 'react';
import {
  BookOpen,
  Compass,
  Globe2,
  Layers,
  Map as MapIcon,
  MapPin,
  Minus,
  Mountain,
  Plus,
  Route,
  Satellite,
  Sparkles,
} from 'lucide-react';
import type { MapModeConfig } from '@/features/compte/map/types';
import type { MapScale } from '@/features/compte/map/camera';

export type CompteMapBaseStyle = 'relief' | 'satellite' | 'plan';

export interface CompteMapLayerToggles {
  tracks: boolean;
  carnets: boolean;
  massifs: boolean;
  pois: boolean;
}

export function CompteMapAttribution({ baseStyle = 'relief' }: { baseStyle?: CompteMapBaseStyle }) {
  return (
    <div className="lkdv-map-attribution">
      {baseStyle === 'satellite' ? (
        <>
          <a href="https://www.esri.com" target="_blank" rel="noreferrer noopener">
            Powered by Esri
          </a>
          <span aria-hidden="true"> · </span>
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer noopener">
            © OSM
          </a>
        </>
      ) : (
        <>
          <a href="https://openfreemap.org" target="_blank" rel="noreferrer noopener">
            OpenFreeMap
          </a>
          <span aria-hidden="true"> · </span>
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer noopener">
            © OSM
          </a>
        </>
      )}
    </div>
  );
}

export interface CompteMapHudProps {
  config: MapModeConfig;
  scale: MapScale;
  onScale: (scale: MapScale) => void;
  onRecenter: () => void;
  onLayers: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  /** Style Explorer actif (Relief, Satellite, Plan). */
  baseStyle?: CompteMapBaseStyle;
  onBaseStyleChange?: (style: CompteMapBaseStyle) => void;
  /** Relief 3D (DEM Terrarium). */
  terrain3d?: boolean;
  onToggleTerrain3d?: () => void;
  /** Visibilité des couches personnelles sur /compte. */
  layerToggles?: CompteMapLayerToggles;
  onToggleLayer?: (key: keyof CompteMapLayerToggles) => void;
  /** Panneau flottant de personnalisation ouvert. */
  layersOpen?: boolean;
  /** Le carnet garde les trois contrôles de la maquette (pas de calques). */
  showLayers?: boolean;
  /** Tiroir ouvert (fiche carnet) : contrôles masqués, retirés de l'ordre de tabulation. */
  hidden?: boolean;
}

const SCALE_ITEMS = [
  { id: 'globe' as const, label: 'Vue globe', Icon: Globe2 },
  { id: 'massif' as const, label: 'Vue massif', Icon: Mountain },
  { id: 'sentier' as const, label: 'Vue sentier', Icon: Compass },
];

const BASE_STYLES: Array<{ id: CompteMapBaseStyle; label: string; Icon: typeof Mountain }> = [
  { id: 'relief', label: 'Relief', Icon: Mountain },
  { id: 'satellite', label: 'Satellite', Icon: Satellite },
  { id: 'plan', label: 'Plan', Icon: MapIcon },
];

const LAYER_CHIPS: Array<{
  key: keyof CompteMapLayerToggles;
  label: string;
  Icon: typeof Route;
}> = [
  { key: 'tracks', label: 'Traces', Icon: Route },
  { key: 'carnets', label: 'Carnets', Icon: BookOpen },
  { key: 'massifs', label: 'Massifs', Icon: Mountain },
  { key: 'pois', label: 'Repères', Icon: MapPin },
];

/**
 * Contrôles Liquid Glass de la carte Explorer sur /compte :
 * - sélecteur d'échelle verre en haut à gauche (globe / massif / sentier),
 * - rail compact verre à droite (calques/fond de carte, recentrage, zoom + / −),
 * - popover Liquid Glass de choix de fond (Relief / Satellite / Plan), relief 3D et filtres.
 */
export function CompteMapHud({
  config,
  scale,
  onScale,
  onRecenter,
  onLayers,
  onZoomIn,
  onZoomOut,
  baseStyle = 'relief',
  onBaseStyleChange,
  terrain3d = true,
  onToggleTerrain3d,
  layerToggles,
  onToggleLayer,
  layersOpen = false,
  showLayers = true,
  hidden = false,
}: CompteMapHudProps) {
  if (config.hud === 'none') return null;

  return (
    <div
      className="lkdv-map-hud"
      data-hidden={hidden ? 'true' : undefined}
      aria-hidden={hidden ? true : undefined}
      inert={hidden ? true : undefined}
    >
      <div className="lkdv-map-scale" role="group" aria-label="Échelle de la carte">
        {SCALE_ITEMS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={scale === id ? 'active' : ''}
            aria-pressed={scale === id}
            aria-label={label}
            title={label}
            onClick={() => onScale(id)}
          >
            <Icon size={15} strokeWidth={2.1} aria-hidden="true" />
          </button>
        ))}
      </div>

      <div className="lkdv-map-controls" role="group" aria-label="Contrôles de la carte">
        {showLayers ? (
          <button
            type="button"
            className={layersOpen ? 'is-active' : undefined}
            aria-expanded={layersOpen}
            onClick={onLayers}
            aria-label="Personnaliser la carte d'empreinte"
            title="Fond de carte et calques"
          >
            <Layers size={16} strokeWidth={2.1} aria-hidden="true" />
          </button>
        ) : null}
        <button type="button" onClick={onRecenter} aria-label="Recentrer" title="Recentrer">
          <MapPin size={16} strokeWidth={2.1} aria-hidden="true" />
        </button>
        <button type="button" onClick={onZoomIn} aria-label="Zoom avant" title="Zoom avant">
          <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <button type="button" onClick={onZoomOut} aria-label="Zoom arrière" title="Zoom arrière">
          <Minus size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      {showLayers && layersOpen ? (
        <div
          className="lkdv-map-layers-popover"
          role="dialog"
          aria-label="Fond de carte et calques"
        >
          {onBaseStyleChange ? (
            <div className="lkdv-map-pop-group">
              <span className="lkdv-map-pop-label">Fond de carte</span>
              <div className="lkdv-map-pop-seg" role="group" aria-label="Fond de carte">
                {BASE_STYLES.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    className={baseStyle === id ? 'is-on' : undefined}
                    aria-pressed={baseStyle === id}
                    onClick={() => onBaseStyleChange(id)}
                  >
                    <Icon size={12} strokeWidth={2.1} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {onToggleTerrain3d ? (
            <div className="lkdv-map-pop-row">
              <span className="lkdv-map-pop-label">Relief 3D</span>
              <button
                type="button"
                className={`lkdv-map-pop-toggle ${terrain3d ? 'is-on' : ''}`}
                aria-pressed={terrain3d}
                onClick={onToggleTerrain3d}
              >
                <Sparkles size={11} strokeWidth={2.2} aria-hidden="true" />
                <span>{terrain3d ? 'Activé' : 'Désactivé'}</span>
              </button>
            </div>
          ) : null}

          {layerToggles && onToggleLayer ? (
            <div className="lkdv-map-pop-group">
              <span className="lkdv-map-pop-label">Empreinte</span>
              <div className="lkdv-map-pop-chips">
                {LAYER_CHIPS.map(({ key, label, Icon }) => {
                  const active = layerToggles[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`lkdv-map-pop-chip ${active ? 'is-on' : ''}`}
                      aria-pressed={active}
                      onClick={() => onToggleLayer(key)}
                    >
                      <Icon size={11} strokeWidth={2.2} aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default CompteMapHud;
