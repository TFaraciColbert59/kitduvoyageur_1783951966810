'use client';

import React, { useRef } from 'react';
import {
  Bookmark,
  CalendarPlus,
  Download,
  Eye,
  EyeOff,
  PenLine,
  Save,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import type { SavedRouteItem } from '@/features/routes/library/routeLibrary';
import { RouteMiniTraceSvg } from '../components/RouteMiniTraceSvg';
import { SPORT_META } from './PlannerTraceTab';

export interface PlannerLibraryTabProps {
  subLens: 'saved' | 'share';
  libraryItems: SavedRouteItem[];
  activeLibraryId: string | null;
  hasValidRoute: boolean;
  lineHidden: boolean;
  onLoadItem: (item: SavedRouteItem) => void;
  onDeleteItem: (id: string) => void;
  onSaveCurrent: () => void;
  onExportGpx: () => void;
  onImportGpxFile: (file: File) => void;
  onToggleLineHidden: () => void;
  onOpenPublishPost: () => void;
  onOpenPlanSortie: () => void;
  onOpenShareDiscussion: () => void;
}

export function PlannerLibraryTab({
  subLens,
  libraryItems,
  activeLibraryId,
  hasValidRoute,
  lineHidden,
  onLoadItem,
  onDeleteItem,
  onSaveCurrent,
  onExportGpx,
  onImportGpxFile,
  onToggleLineHidden,
  onOpenPublishPost,
  onOpenPlanSortie,
  onOpenShareDiscussion,
}: PlannerLibraryTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (subLens === 'share') {
    return (
      <div className="xp20-rp-pane">
        <input
          ref={fileInputRef}
          type="file"
          accept=".gpx,application/gpx+xml,text/xml"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportGpxFile(file);
            e.target.value = '';
          }}
        />

        {/* Enregistrement & GPX */}
        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Enregistrer &amp; fichiers</span>
          </div>
          <div className="xp20-rp-action-grid">
            <button
              type="button"
              className="xp20-rp-action-tile is-emphasis"
              disabled={!hasValidRoute}
              onClick={onSaveCurrent}
            >
              <Save size={17} aria-hidden="true" />
              <strong>Enregistrer</strong>
              <span>Dans Mes parcours</span>
            </button>

            <button
              type="button"
              className="xp20-rp-action-tile"
              disabled={!hasValidRoute}
              onClick={onExportGpx}
            >
              <Download size={17} aria-hidden="true" />
              <strong>Télécharger GPX</strong>
              <span>Montre &amp; GPS</span>
            </button>

            <button
              type="button"
              className="xp20-rp-action-tile"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={17} aria-hidden="true" />
              <strong>Importer GPX</strong>
              <span>Éditer sur la carte</span>
            </button>

            <button
              type="button"
              className={`xp20-rp-action-tile${lineHidden ? ' is-active' : ''}`}
              onClick={onToggleLineHidden}
            >
              {lineHidden ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              <strong>{lineHidden ? 'Afficher trace' : 'Masquer trace'}</strong>
              <span>Vue carte libre</span>
            </button>
          </div>
        </div>

        {/* Partage & Communauté sur place */}
        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Partager &amp; publier</span>
          </div>
          <div className="xp20-rp-action-grid is-three">
            <button
              type="button"
              className="xp20-rp-action-tile"
              disabled={!hasValidRoute}
              onClick={onOpenPublishPost}
            >
              <PenLine size={17} aria-hidden="true" />
              <strong>En Post</strong>
              <span>Communauté</span>
            </button>

            <button
              type="button"
              className="xp20-rp-action-tile"
              disabled={!hasValidRoute}
              onClick={onOpenPlanSortie}
            >
              <CalendarPlus size={17} aria-hidden="true" />
              <strong>En Sortie</strong>
              <span>Inviter</span>
            </button>

            <button
              type="button"
              className="xp20-rp-action-tile"
              disabled={!hasValidRoute}
              onClick={onOpenShareDiscussion}
            >
              <Send size={17} aria-hidden="true" />
              <strong>Discussion</strong>
              <span>Salons &amp; amis</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* Sous-volet 1 : MES PARCOURS ENREGISTRÉS */
  return (
    <div className="xp20-rp-pane">
      <div className="xp20-rp-card">
        <div className="xp20-rp-card-head">
          <span className="xp20-rp-eyebrow">Mes parcours ({libraryItems.length})</span>
          {hasValidRoute ? (
            <button type="button" className="xp20-rp-link-btn" onClick={onSaveCurrent}>
              <Save size={12} aria-hidden="true" />
              <span>Sauver l’actuel</span>
            </button>
          ) : null}
        </div>

        {libraryItems.length === 0 ? (
          <div className="xp20-rp-empty-hint">
            <Bookmark size={16} aria-hidden="true" />
            <span>Aucun parcours enregistré. Tracez au moins 2 étapes puis appuyez sur Enregistrer.</span>
          </div>
        ) : (
          <div className="xp20-rp-lib-cards">
            {libraryItems.map((item) => {
              const isCurrent = activeLibraryId === item.id;
              return (
                <div
                  key={item.id}
                  className={`xp20-rp-lib-card${isCurrent ? ' is-current' : ''}`}
                >
                  <button
                    type="button"
                    className="xp20-rp-lib-card-main"
                    onClick={() => onLoadItem(item)}
                  >
                    <div className="xp20-rp-lib-thumb" aria-hidden="true">
                      <RouteMiniTraceSvg
                        geojson={item.draft.geometry}
                        width={64}
                        height={40}
                      />
                    </div>
                    <div className="xp20-rp-lib-info">
                      <strong>{item.name}</strong>
                      <span>
                        {SPORT_META[item.draft.sport]?.short ?? item.draft.sport}
                        {item.draft.distanceKm != null
                          ? ` · ${item.draft.distanceKm.toFixed(1)} km`
                          : ''}
                        {' · '}
                        {item.draft.points.length} étapes
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="xp20-rp-mini-ico is-danger"
                    aria-label={`Supprimer ${item.name}`}
                    onClick={() => onDeleteItem(item.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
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
