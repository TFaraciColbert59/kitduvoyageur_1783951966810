'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark,
  Cloud,
  CloudOff,
  MapPin,
  Mountain,
  Play,
  Route,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CARNET_SPRING } from '@/components/carnet/v2/CarnetDrawerMotion';
import type { SavedPlace } from '../savedPlaces';
import { resolvePoiPresentation } from '../poiTaxonomy';
import { distanceKm } from '../sheet/context';
import { renderPoiIcon } from './lenses/ExplorerPoiDetailView';

export interface SavedPlacesDrawerProps {
  places: ReadonlyArray<SavedPlace>;
  syncedToCloud?: boolean;
  userCoords?: [number, number] | null;
  onSelectPlace: (place: SavedPlace) => void;
  onPlayPlace?: (place: SavedPlace) => void;
  onRouteToPlace?: (place: SavedPlace) => void;
  onRemovePlace: (place: SavedPlace) => void;
  onImportGpxFile?: (file: File) => void;
  onClose: () => void;
}

const KIND_FALLBACK_LABELS: Record<SavedPlace['kind'], string> = {
  poi: 'Repère',
  highlight: 'À découvrir',
  place: 'Lieu',
  route: 'Parcours',
};

function formatDistancePill(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round(km * 1000))} m`;
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
  return `${Math.round(km)} km`;
}

function resolveSavedPlaceVisual(place: SavedPlace) {
  if (place.kind === 'route') {
    return {
      badge: 'Parcours',
      color: '#17402C',
      bgTint: 'rgba(23, 64, 44, 0.12)',
      borderTint: 'rgba(23, 64, 44, 0.2)',
      icon: <Route size={18} color="#17402C" aria-hidden="true" />,
    };
  }
  const pres = resolvePoiPresentation(place.kind, place.subtype);
  const badge =
    place.subtype || place.kind === 'poi'
      ? pres.shortBadge
      : KIND_FALLBACK_LABELS[place.kind] ?? pres.shortBadge;
  return {
    badge,
    color: pres.color,
    bgTint: pres.bgTint,
    borderTint: 'rgba(23, 64, 44, 0.14)',
    icon: renderPoiIcon(pres.iconKey, 18, pres.color),
  };
}

export function SavedPlacesDrawer({
  places,
  syncedToCloud = false,
  userCoords = null,
  onSelectPlace,
  onPlayPlace,
  onRouteToPlace,
  onRemovePlace,
  onImportGpxFile,
  onClose,
}: SavedPlacesDrawerProps) {
  const [query, setQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const filteredPlaces = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return places;
    return places.filter((place) => {
      const hay = [
        place.name,
        place.areaLabel ?? '',
        place.subtype ?? '',
        KIND_FALLBACK_LABELS[place.kind] ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(clean);
    });
  }, [places, query]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && onImportGpxFile) {
      onImportGpxFile(file);
    }
    event.target.value = '';
  };

  const handlePlay = (place: SavedPlace) => {
    if (onPlayPlace) {
      onPlayPlace(place);
    } else if (onRouteToPlace) {
      onRouteToPlace(place);
    } else {
      onSelectPlace(place);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mes lieux enregistrés"
      className="xp20-saved-scrim"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, x: 24, scale: 0.98 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        exit={{ opacity: 0, x: 20, scale: 0.98 }}
        transition={CARNET_SPRING}
        className="xp20-saved-sheet"
      >
        {/* Header */}
        <div className="xp20-saved-head">
          <div className="xp20-saved-head-meta">
            <div className="xp20-saved-title-row">
              <span className="xp20-saved-head-icon" aria-hidden="true">
                <Bookmark size={16} />
              </span>
              <h2 className="xp20-saved-title">Mes lieux enregistrés</h2>
              <span className="xp20-saved-count">{places.length}</span>
            </div>

            <span className="xp20-saved-sync" data-synced={syncedToCloud ? 'true' : undefined}>
              {syncedToCloud ? (
                <Cloud size={11} aria-hidden="true" />
              ) : (
                <CloudOff size={11} aria-hidden="true" />
              )}
              <span>{syncedToCloud ? 'Synchronisé cloud' : 'Enregistré sur cet appareil'}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer mes lieux enregistrés"
            className="xp20-saved-close xp20-tactile"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Search + Optional GPX Import */}
        <div className="xp20-saved-tools">
          <div className="xp20-saved-search">
            <Search size={14} color="#56665D" aria-hidden="true" style={{ flex: 'none' }} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un refuge, sommet, trace…"
              aria-label="Rechercher dans mes lieux enregistrés"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Effacer la recherche"
                className="xp20-saved-search-clear"
              >
                <X size={13} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {onImportGpxFile ? (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".gpx,application/gpx+xml"
                onChange={handleFileChange}
                style={{ display: 'none' }}
                aria-hidden="true"
                tabIndex={-1}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="xp20-saved-import xp20-tactile"
              >
                <Upload size={13} aria-hidden="true" />
                <span>Importer une trace GPX</span>
              </button>
            </>
          ) : null}
        </div>

        {/* Saved Places List */}
        <div className="xp20-saved-list">
          {filteredPlaces.length === 0 ? (
            <div className="xp20-saved-empty">
              <span className="xp20-saved-empty-ico" aria-hidden="true">
                <Bookmark size={20} />
              </span>
              <strong>
                {places.length === 0
                  ? 'Aucun lieu enregistré'
                  : 'Aucun lieu ne correspond à votre recherche'}
              </strong>
              <span>
                {places.length === 0
                  ? 'Enregistrez vos refuges, points d’eau, sommets ou parcours favoris pour les retrouver rapidement.'
                  : 'Essayez un autre mot-clé ou effacez le filtre.'}
              </span>
            </div>
          ) : (
            filteredPlaces.map((place) => {
              const visual = resolveSavedPlaceVisual(place);
              const distFromUser =
                userCoords &&
                Number.isFinite(place.lng) &&
                Number.isFinite(place.lat)
                  ? distanceKm(userCoords, [place.lng, place.lat])
                  : null;
              const isNearby = distFromUser !== null && distFromUser <= 0.5;

              return (
                <article key={place.id} className="xp20-saved-card">
                  <button
                    type="button"
                    onClick={() => onSelectPlace(place)}
                    className="xp20-saved-card-main"
                  >
                    <span
                      className="xp20-saved-medallion"
                      style={{
                        background: visual.bgTint,
                        color: visual.color,
                        borderColor: visual.borderTint,
                      }}
                      aria-hidden="true"
                    >
                      {visual.icon}
                    </span>

                    <div className="xp20-saved-card-copy">
                      <span className="xp20-saved-card-name">{place.name}</span>

                      <div className="xp20-saved-card-tags">
                        <span
                          className="xp20-saved-kind-pill"
                          style={{
                            background: visual.bgTint,
                            color: visual.color,
                          }}
                        >
                          {visual.badge}
                        </span>

                        {place.areaLabel ? (
                          <span className="xp20-saved-meta-chip">
                            <MapPin size={10} aria-hidden="true" />
                            <span>{place.areaLabel}</span>
                          </span>
                        ) : null}

                        {typeof place.eleM === 'number' && Number.isFinite(place.eleM) ? (
                          <span className="xp20-saved-meta-chip">
                            <Mountain size={10} aria-hidden="true" />
                            <span>{Math.round(place.eleM)} m</span>
                          </span>
                        ) : null}

                        {distFromUser !== null ? (
                          <span
                            className="xp20-saved-dist-chip"
                            data-near={isNearby ? 'true' : undefined}
                          >
                            {isNearby ? 'Sur place' : `À ${formatDistancePill(distFromUser)}`}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>

                  <div className="xp20-saved-card-actions">
                    <button
                      type="button"
                      onClick={() => handlePlay(place)}
                      aria-label={`Lancer ${place.name}`}
                      title={`Lancer ${place.name}`}
                      className="xp20-saved-play-btn xp20-tactile"
                    >
                      <Play size={16} fill="currentColor" aria-hidden="true" style={{ marginLeft: 2 }} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemovePlace(place)}
                      aria-label={`Supprimer ${place.name}`}
                      title="Supprimer"
                      className="xp20-saved-del-btn xp20-tactile"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </motion.div>
    </div>
  );
}
