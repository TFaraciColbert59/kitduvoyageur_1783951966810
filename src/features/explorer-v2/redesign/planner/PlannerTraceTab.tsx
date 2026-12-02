'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Route,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { RouteSport } from '@/features/adventure-prep/routeProfiles';
import type {
  RouteRevisionPoint,
  RouteSection,
  RouteShapeMode,
  WaypointInsertMode,
  WaypointSemanticKind,
} from '@/features/adventure-prep/routeRevision';
import { haptic } from '../../state/haptics';

export interface GeocodeSuggestion {
  label: string;
  subtitle?: string;
  lat: number;
  lon: number;
}

export const SPORT_META: Record<RouteSport, { label: string; short: string }> = {
  marche: { label: 'Rando / Marche', short: 'Rando' },
  route: { label: 'Vélo route', short: 'Route' },
  gravel: { label: 'Gravel', short: 'Gravel' },
  vtt: { label: 'VTT', short: 'VTT' },
  enduro: { label: 'Enduro', short: 'Enduro' },
};

const WAYPOINT_TYPES: ReadonlyArray<{ id: WaypointSemanticKind; label: string }> = [
  { id: 'waypoint', label: 'Passage' },
  { id: 'water', label: 'Eau' },
  { id: 'refuge', label: 'Refuge' },
  { id: 'bivouac', label: 'Bivouac' },
  { id: 'viewpoint', label: 'Vue' },
  { id: 'summit', label: 'Sommet' },
  { id: 'access', label: 'Accès' },
  { id: 'danger', label: 'Vigilance' },
];

export interface PlannerTraceTabProps {
  subLens: 'quick' | 'details';
  title: string;
  onTitleChange: (next: string) => void;
  sport: RouteSport;
  ebikeEnabled: boolean;
  shapeMode: RouteShapeMode;
  onSelectShapeMode: (mode: RouteShapeMode) => void;
  onReverse: () => void;
  insertMode: WaypointInsertMode;
  onToggleInsertMode: () => void;
  points: RouteRevisionPoint[];
  sections: RouteSection[];
  placeQuery: string;
  onPlaceQueryChange: (q: string) => void;
  placeResults: GeocodeSuggestion[];
  searchingPlace: boolean;
  onSearchPlace: () => void;
  onPickPlaceResult: (res: GeocodeSuggestion) => void;
  onFocusPoint?: (coords: [number, number]) => void;
  onReorderPoint: (fromIdx: number, toIdx: number) => void;
  onRemovePoint: (idx: number) => void;
  onUpdatePointMeta: (idx: number, patch: Partial<RouteRevisionPoint>) => void;
  onToggleManualSection: (fromIdx: number) => void;
  onRecalculate: () => void;
  onClearAll: () => void;
  onOpenLoopTab: () => void;
  lastEditorByPointId?: Record<string, { name: string; color: string }>;
}

export function PlannerTraceTab({
  subLens,
  title,
  onTitleChange,
  sport,
  ebikeEnabled,
  shapeMode,
  onSelectShapeMode,
  onReverse,
  insertMode,
  onToggleInsertMode,
  points,
  sections,
  placeQuery,
  onPlaceQueryChange,
  placeResults,
  searchingPlace,
  onSearchPlace,
  onPickPlaceResult,
  onFocusPoint,
  onReorderPoint,
  onRemovePoint,
  onUpdatePointMeta,
  onToggleManualSection,
  onRecalculate,
  onClearAll,
  onOpenLoopTab,
  lastEditorByPointId = {},
}: PlannerTraceTabProps) {
  const [editingIdx, setEditingIdx] = useState<number | null>(null);

  if (subLens === 'details') {
    return (
      <div className="xp20-rp-pane">
        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Forme du parcours</span>
            <button type="button" className="xp20-rp-link-btn" onClick={onToggleInsertMode}>
              {insertMode === 'append' ? 'Insertion : fin' : 'Insertion : optimale'}
            </button>
          </div>
          <div className="xp20-rp-chip-row">
            {(
              [
                ['one_way', 'Aller simple'],
                ['loop', 'Fermer boucle'],
                ['out_and_back', 'Aller-retour'],
              ] as const
            ).map(([modeId, label]) => (
              <button
                key={modeId}
                type="button"
                className={`xp20-rp-pill${shapeMode === modeId ? ' is-active' : ''}`}
                aria-pressed={shapeMode === modeId}
                onClick={() => onSelectShapeMode(modeId)}
              >
                <Route size={13} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
            <button
              type="button"
              className="xp20-rp-pill"
              disabled={points.length < 2}
              onClick={onReverse}
            >
              <ArrowLeftRight size={13} aria-hidden="true" />
              <span>Inverser</span>
            </button>
          </div>
        </div>

        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Étapes &amp; tronçons ({points.length}/12)</span>
            <div className="xp20-rp-inline-actions">
              {points.length >= 2 ? (
                <button type="button" className="xp20-rp-link-btn" onClick={onRecalculate}>
                  <RefreshCw size={12} aria-hidden="true" />
                  <span>Recalculer</span>
                </button>
              ) : null}
              {points.length > 0 ? (
                <button
                  type="button"
                  className="xp20-rp-link-btn is-danger"
                  onClick={onClearAll}
                >
                  <Trash2 size={12} aria-hidden="true" />
                  <span>Effacer</span>
                </button>
              ) : null}
            </div>
          </div>

          {points.length === 0 ? (
            <p className="xp20-rp-empty-copy">
              Aucune étape posée. Touchez la carte 3D ou ajoutez un lieu depuis la vue rapide.
            </p>
          ) : (
            <div className="xp20-rp-pts-list">
              {points.map((pt, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === points.length - 1 && points.length > 1;
                const isManualNext = sections.some(
                  (s) => s.fromIndex === idx && s.mode === 'manual',
                );
                const isEditing = editingIdx === idx;
                const editor = lastEditorByPointId[pt.id];
                return (
                  <div key={pt.id} className="xp20-rp-pt-card">
                    <div className="xp20-rp-pt-row">
                      <span
                        className={`xp20-rp-pt-num${isFirst ? ' is-start' : isLast ? ' is-end' : ''}`}
                      >
                        {idx + 1}
                      </span>
                      <button
                        type="button"
                        className="xp20-rp-pt-info"
                        onClick={() => {
                          haptic('tab');
                          setEditingIdx(isEditing ? null : idx);
                        }}
                      >
                        <strong>
                          {pt.name || (isFirst ? 'Départ' : isLast ? 'Arrivée' : `Étape ${idx + 1}`)}
                        </strong>
                        <span>
                          {pt.lat.toFixed(4)}, {pt.lon.toFixed(4)}
                          {editor ? ` · par ${editor.name}` : ''}
                        </span>
                      </button>
                      <div className="xp20-rp-pt-ctrls">
                        <button
                          type="button"
                          className="xp20-rp-mini-ico"
                          disabled={idx === 0}
                          aria-label={`Monter l’étape ${idx + 1}`}
                          onClick={() => onReorderPoint(idx, idx - 1)}
                        >
                          <ArrowUp size={13} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="xp20-rp-mini-ico"
                          disabled={idx === points.length - 1}
                          aria-label={`Descendre l’étape ${idx + 1}`}
                          onClick={() => onReorderPoint(idx, idx + 1)}
                        >
                          <ArrowDown size={13} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="xp20-rp-mini-ico is-danger"
                          aria-label={`Supprimer l’étape ${idx + 1}`}
                          onClick={() => onRemovePoint(idx)}
                        >
                          <X size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="xp20-rp-pt-editor">
                        <input
                          type="text"
                          className="xp20-rp-input"
                          value={pt.name ?? ''}
                          onChange={(e) => onUpdatePointMeta(idx, { name: e.target.value })}
                          placeholder="Nom de l’étape…"
                          aria-label={`Nom de l’étape ${idx + 1}`}
                        />
                        <div className="xp20-rp-chip-row">
                          {WAYPOINT_TYPES.map((t) => {
                            const active = (pt.semanticKind ?? 'waypoint') === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                className={`xp20-rp-pill is-sm${active ? ' is-active' : ''}`}
                                aria-pressed={active}
                                onClick={() => onUpdatePointMeta(idx, { semanticKind: t.id })}
                              >
                                {t.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    {idx < points.length - 1 ? (
                      <button
                        type="button"
                        className={`xp20-rp-seg-toggle${isManualNext ? ' is-manual' : ''}`}
                        aria-pressed={isManualNext}
                        onClick={() => onToggleManualSection(idx)}
                      >
                        <span className="xp20-rp-seg-dot" aria-hidden="true" />
                        <span>
                          {isManualNext
                            ? 'Tronçon manuel (ligne directe)'
                            : 'Tronçon routé · Passer en ligne directe'}
                        </span>
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* Sous-volet 1 : VUE SIMPLIFIÉE & ULTRA-ÉPURÉE (Activité & Repères déplacés dans le filtre bas-droite) */
  return (
    <div className="xp20-rp-pane">
      <div className="xp20-rp-title-wrap">
        <input
          type="text"
          className="xp20-rp-title-input"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Nom de votre itinéraire"
          aria-label="Nom de l’itinéraire"
        />
        <span className="xp20-rp-badge-soft is-inline">
          {SPORT_META[sport].short}
          {ebikeEnabled ? ' · VAE' : ''}
        </span>
      </div>

      {/* Recherche temps réel d'étape (autocomplétion géocodage) */}
      <div className="xp20-rp-block">
        <div className="xp20-rp-search-bar">
          {searchingPlace ? (
            <Loader2 size={15} className="xp20-rp-search-ico xp20-route-spin" aria-hidden="true" />
          ) : (
            <Search size={15} className="xp20-rp-search-ico" aria-hidden="true" />
          )}
          <input
            type="search"
            value={placeQuery}
            onChange={(e) => onPlaceQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (placeResults.length > 0) {
                  onPickPlaceResult(placeResults[0]);
                } else {
                  onSearchPlace();
                }
              }
            }}
            placeholder="Rechercher un col, village, gare, sommet…"
            aria-label="Rechercher un lieu à ajouter à l’itinéraire"
          />
          {placeQuery.trim().length > 0 ? (
            <button
              type="button"
              className="xp20-rp-search-clear"
              aria-label="Effacer la recherche"
              onClick={() => onPlaceQueryChange('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {placeResults.length > 0 ? (
          <div className="xp20-rp-results" role="listbox" aria-label="Suggestions de lieux">
            {placeResults.map((res, idx) => (
              <button
                key={`${res.lat}-${res.lon}-${idx}`}
                type="button"
                role="option"
                aria-selected={false}
                className="xp20-rp-result-row"
                onClick={() => onPickPlaceResult(res)}
              >
                <span className="xp20-rp-result-pin" aria-hidden="true">
                  <MapPin size={13} />
                </span>
                <span className="xp20-rp-result-copy">
                  <strong>{res.label}</strong>
                  {res.subtitle ? <small>{res.subtitle}</small> : null}
                </span>
                <Plus size={14} className="xp20-rp-result-add" aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : placeQuery.trim().length >= 2 && !searchingPlace ? (
          <div className="xp20-rp-results-empty">
            Aucun lieu trouvé pour « {placeQuery.trim()} »
          </div>
        ) : null}
      </div>

      {/* Résumé compact et interactif des étapes */}
      <div className="xp20-rp-card">
        <div className="xp20-rp-card-head">
          <span className="xp20-rp-eyebrow">Étapes ({points.length}/12)</span>
          {points.length === 0 ? (
            <button type="button" className="xp20-rp-link-btn" onClick={onOpenLoopTab}>
              <Sparkles size={12} aria-hidden="true" />
              <span>Boucle auto</span>
            </button>
          ) : null}
        </div>

        {points.length === 0 ? (
          <div className="xp20-rp-empty-hint">
            <MapPin size={16} aria-hidden="true" />
            <span>Touchez la carte 3D ou ouvrez le filtre en bas à droite pour insérer un repère proche.</span>
          </div>
        ) : (
          <div className="xp20-rp-pts-compact">
            {points.map((pt, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === points.length - 1 && points.length > 1;
              const editor = lastEditorByPointId[pt.id];
              return (
                <div key={pt.id} className="xp20-rp-pt-slim">
                  <button
                    type="button"
                    className="xp20-rp-pt-slim-focus"
                    onClick={() => {
                      haptic('pin');
                      onFocusPoint?.([pt.lon, pt.lat]);
                    }}
                  >
                    <span
                      className={`xp20-rp-pt-num${isFirst ? ' is-start' : isLast ? ' is-end' : ''}`}
                    >
                      {idx + 1}
                    </span>
                    <span className="xp20-rp-pt-slim-name">
                      {pt.name || (isFirst ? 'Départ' : isLast ? 'Arrivée' : `Étape ${idx + 1}`)}
                    </span>
                    {editor ? (
                      <span
                        className="xp20-rp-collab-dot"
                        style={{ backgroundColor: editor.color }}
                        title={`Modifié par ${editor.name}`}
                      />
                    ) : null}
                  </button>
                  <button
                    type="button"
                    className="xp20-rp-mini-ico"
                    aria-label={`Supprimer l’étape ${idx + 1}`}
                    onClick={() => onRemovePoint(idx)}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
