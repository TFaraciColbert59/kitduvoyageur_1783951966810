'use client';

import React from 'react';
import { Compass, Crosshair, Loader2, MapPin, Navigation, Sparkles, Zap } from 'lucide-react';
import {
  ebikeSupportedForSport,
  SURFACE_PREFERENCES,
  type RouteRoutingOptions,
  type RouteSport,
  type SurfacePreference,
} from '@/features/adventure-prep/routeProfiles';
import { PlannerCompassDial } from './PlannerCompassDial';
import { haptic } from '../../state/haptics';

export type LoopAnchorMode = 'auto' | 'gps' | 'map' | 'start';

const QUICK_DISTANCES = [5, 10, 20, 35, 60] as const;

const SURFACE_LABELS: Record<SurfacePreference, string> = {
  balanced: 'Équilibré',
  prefer_paved: 'Asphalte',
  prefer_unpaved: 'Chemins',
  prefer_trails: 'Sentiers',
};

export interface PlannerLoopTabProps {
  subLens: 'compass' | 'options';
  sport: RouteSport;
  loopKm: number;
  onLoopKmChange: (km: number) => void;
  loopBearing: number;
  onLoopBearingChange: (deg: number) => void;
  loopBusy: boolean;
  estimatedDurationLabel: string;
  anchorMode: LoopAnchorMode;
  onAnchorModeChange: (mode: LoopAnchorMode) => void;
  hasUserCoords: boolean;
  hasStartPoint: boolean;
  options: RouteRoutingOptions;
  onSurfaceChange: (pref: SurfacePreference) => void;
  onToggleEbike: () => void;
  onGenerateLoop: () => void;
}

export function PlannerLoopTab({
  subLens,
  sport,
  loopKm,
  onLoopKmChange,
  loopBearing,
  onLoopBearingChange,
  loopBusy,
  estimatedDurationLabel,
  anchorMode,
  onAnchorModeChange,
  hasUserCoords,
  hasStartPoint,
  options,
  onSurfaceChange,
  onToggleEbike,
  onGenerateLoop,
}: PlannerLoopTabProps) {
  if (subLens === 'options') {
    return (
      <div className="xp20-rp-pane">
        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Point d’ancrage</span>
          </div>
          <div className="xp20-rp-tile-grid">
            <button
              type="button"
              className={`xp20-rp-tile${anchorMode === 'auto' ? ' is-active' : ''}`}
              aria-pressed={anchorMode === 'auto'}
              onClick={() => {
                haptic('tab');
                onAnchorModeChange('auto');
              }}
            >
              <Sparkles size={16} aria-hidden="true" />
              <strong>Automatique</strong>
              <span>Départ, GPS ou carte</span>
            </button>
            <button
              type="button"
              className={`xp20-rp-tile${anchorMode === 'gps' ? ' is-active' : ''}`}
              aria-pressed={anchorMode === 'gps'}
              disabled={!hasUserCoords}
              onClick={() => {
                haptic('tab');
                onAnchorModeChange('gps');
              }}
            >
              <Navigation size={16} aria-hidden="true" />
              <strong>Position GPS</strong>
              <span>{hasUserCoords ? 'Prête' : 'Indisponible'}</span>
            </button>
            <button
              type="button"
              className={`xp20-rp-tile${anchorMode === 'map' ? ' is-active' : ''}`}
              aria-pressed={anchorMode === 'map'}
              onClick={() => {
                haptic('tab');
                onAnchorModeChange('map');
              }}
            >
              <Crosshair size={16} aria-hidden="true" />
              <strong>Centre carte</strong>
              <span>Zone affichée</span>
            </button>
            <button
              type="button"
              className={`xp20-rp-tile${anchorMode === 'start' ? ' is-active' : ''}`}
              aria-pressed={anchorMode === 'start'}
              disabled={!hasStartPoint}
              onClick={() => {
                haptic('tab');
                onAnchorModeChange('start');
              }}
            >
              <MapPin size={16} aria-hidden="true" />
              <strong>1ère étape</strong>
              <span>{hasStartPoint ? 'Posée' : 'Aucune'}</span>
            </button>
          </div>
        </div>

        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Revêtement souhaité</span>
          </div>
          <div className="xp20-rp-chip-row">
            {SURFACE_PREFERENCES.map((pref) => {
              const active = (options.surfacePref ?? 'balanced') === pref;
              return (
                <button
                  key={pref}
                  type="button"
                  className={`xp20-rp-pill${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => onSurfaceChange(pref)}
                >
                  {SURFACE_LABELS[pref]}
                </button>
              );
            })}
          </div>

          {ebikeSupportedForSport(sport) ? (
            <div className="xp20-rp-switch-row">
              <div className="xp20-rp-switch-copy">
                <Zap size={15} aria-hidden="true" />
                <div>
                  <strong>Assistance électrique (VAE)</strong>
                  <span>Adapte le dénivelé et la durée estimée</span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(options.ebike)}
                className={`xp20-rp-switch${options.ebike ? ' is-on' : ''}`}
                onClick={onToggleEbike}
              >
                <span />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  /* Sous-volet 1 : COMPAS & DISTANCE (Vue compacte Liquid Glass qui laisse le dock bas-droite dégagé) */
  return (
    <div className="xp20-rp-pane">
      <div className="xp20-rp-card xp20-rp-loop-hero">
        <div className="xp20-rp-loop-top-grid">
          <PlannerCompassDial bearingDeg={loopBearing} onChange={onLoopBearingChange} />

          <div className="xp20-rp-loop-readout-col">
            <div className="xp20-rp-loop-metric">
              <strong>{loopKm} km</strong>
              <span>Distance cible</span>
            </div>
            <div className="xp20-rp-loop-metric">
              <strong>{estimatedDurationLabel}</strong>
              <span>Durée estimée</span>
            </div>
          </div>
        </div>

        <input
          type="range"
          min={2}
          max={100}
          step={1}
          value={loopKm}
          onChange={(e) => onLoopKmChange(Number(e.target.value))}
          aria-label="Distance cible de la boucle en kilomètres"
          className="xp20-rp-slider"
        />

        <div className="xp20-rp-chip-row is-centered">
          {QUICK_DISTANCES.map((km) => (
            <button
              key={km}
              type="button"
              className={`xp20-rp-pill is-sm${loopKm === km ? ' is-active' : ''}`}
              onClick={() => {
                haptic('tab');
                onLoopKmChange(km);
              }}
            >
              {km} km
            </button>
          ))}
        </div>

        <button
          type="button"
          className="xp20-rp-primary-cta"
          disabled={loopBusy}
          onClick={onGenerateLoop}
        >
          {loopBusy ? (
            <Loader2 size={16} className="xp20-route-spin" aria-hidden="true" />
          ) : (
            <Compass size={16} aria-hidden="true" />
          )}
          <span>{loopBusy ? 'Génération de la boucle…' : 'Générer la boucle'}</span>
        </button>
      </div>
    </div>
  );
}
