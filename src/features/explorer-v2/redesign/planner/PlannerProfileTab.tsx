'use client';

import React from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Backpack,
  Clock,
  Droplets,
  Flame,
  Gauge,
  LocateFixed,
  Mountain,
  Plus,
  Route,
  Tent,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  ebikeSupportedForSport,
  SURFACE_PREFERENCES,
  type RouteRoutingOptions,
  type RouteSport,
  type SurfacePreference,
} from '@/features/adventure-prep/routeProfiles';
import type {
  ElevationProfileStats,
  RouteNearbyPoi,
  RoutePhysioMetrics,
} from './plannerGeometry';
import { PlannerElevationChart } from './PlannerElevationChart';
import { haptic } from '../../state/haptics';

const SURFACE_DETAILS: Record<SurfacePreference, { label: string; sub: string }> = {
  balanced: { label: 'Équilibré', sub: 'Mixte optimal' },
  prefer_paved: { label: 'Asphalte', sub: 'Bitume & voies vertes' },
  prefer_unpaved: { label: 'Chemins', sub: 'Pistes & gravel' },
  prefer_trails: { label: 'Sentiers', sub: 'Singles & GR' },
};

const POI_KIND_LABELS: Record<string, string> = {
  water: 'Eau',
  spring: 'Source',
  refuge: 'Refuge',
  shelter: 'Abri',
  bivouac: 'Bivouac',
  summit: 'Sommet',
  viewpoint: 'Belvédère',
  access: 'Accès',
};

export interface PlannerProfileTabProps {
  subLens: 'relief' | 'metrics' | 'routing';
  sport: RouteSport;
  hasRoute: boolean;
  elevationStats: ElevationProfileStats | null;
  physioMetrics: RoutePhysioMetrics | null;
  packWeightKg: number;
  elevationLoading: boolean;
  poisAlongRoute: RouteNearbyPoi[];
  onInsertRoutePoi: (poi: RouteNearbyPoi) => void;
  onFocusCoords?: (coords: [number, number], zoom?: number) => void;
  options: RouteRoutingOptions;
  onSurfaceChange: (pref: SurfacePreference) => void;
  onToggleAvoidSteps: () => void;
  onToggleAvoidFerries: () => void;
  onToggleEbike: () => void;
  speedKmH: number;
  onSpeedChange: (speed: number) => void;
  provider: string | null;
}

export function PlannerProfileTab({
  subLens,
  sport,
  hasRoute,
  elevationStats,
  physioMetrics,
  packWeightKg,
  elevationLoading,
  poisAlongRoute,
  onInsertRoutePoi,
  onFocusCoords,
  options,
  onSurfaceChange,
  onToggleAvoidSteps,
  onToggleAvoidFerries,
  onToggleEbike,
  speedKmH,
  onSpeedChange,
  provider,
}: PlannerProfileTabProps) {
  /* Sous-volet 2 : MÉTRIQUES RÉELLES COMPLÈTES (interactives) */
  if (subLens === 'metrics') {
    if (!hasRoute || !elevationStats || !physioMetrics) {
      return (
        <div className="xp20-rp-pane">
          <div className="xp20-rp-card">
            <p className="xp20-rp-empty-copy">
              Tracez au moins 2 étapes pour calculer les métriques réelles (km-effort, calories,
              hydratation, répartition des pentes et heure d’arrivée).
            </p>
          </div>
        </div>
      );
    }

    const totalSplit = Math.max(
      0.1,
      elevationStats.climbDistKm + elevationStats.flatDistKm + elevationStats.descentDistKm,
    );
    const climbPct = Math.round((elevationStats.climbDistKm / totalSplit) * 100);
    const flatPct = Math.round((elevationStats.flatDistKm / totalSplit) * 100);
    const descentPct = Math.max(0, 100 - climbPct - flatPct);

    return (
      <div className="xp20-rp-pane">
        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Relief &amp; altitudes</span>
            <span className="xp20-rp-ele-badge">{elevationStats.difficulty}</span>
          </div>

          <div className="xp20-rp-kpi-grid">
            <div className="xp20-rp-kpi-tile">
              <ArrowUpRight size={14} aria-hidden="true" />
              <strong>+{elevationStats.gainM} m</strong>
              <span>D+ cumulé</span>
            </div>
            <div className="xp20-rp-kpi-tile">
              <ArrowDownRight size={14} aria-hidden="true" />
              <strong>-{elevationStats.lossM} m</strong>
              <span>D- cumulé</span>
            </div>
            <button
              type="button"
              className="xp20-rp-kpi-tile is-clickable"
              onClick={() => {
                haptic('pin');
                onFocusCoords?.(
                  [elevationStats.highestPoint.lon, elevationStats.highestPoint.lat],
                  14,
                );
              }}
              title="Centrer la carte sur le point culminant"
            >
              <Mountain size={14} aria-hidden="true" />
              <strong>{elevationStats.maxM} m</strong>
              <span>Point haut · km {elevationStats.highestPoint.distKm}</span>
            </button>
            <button
              type="button"
              className="xp20-rp-kpi-tile is-clickable"
              onClick={() => {
                haptic('pin');
                onFocusCoords?.(
                  [elevationStats.lowestPoint.lon, elevationStats.lowestPoint.lat],
                  14,
                );
              }}
              title="Centrer la carte sur le point bas"
            >
              <LocateFixed size={14} aria-hidden="true" />
              <strong>{elevationStats.minM} m</strong>
              <span>Point bas · moy. {elevationStats.avgM} m</span>
            </button>
            <div className="xp20-rp-kpi-tile">
              <TrendingUp size={14} aria-hidden="true" />
              <strong>{elevationStats.maxGradePct}%</strong>
              <span>Pente max</span>
            </div>
            <div className="xp20-rp-kpi-tile">
              <Gauge size={14} aria-hidden="true" />
              <strong>{elevationStats.avgClimbGradePct}%</strong>
              <span>Pente moy. montée</span>
            </div>
          </div>

          {/* Répartition Montée / Plat / Descente */}
          <div className="xp20-rp-split-wrap">
            <div className="xp20-rp-split-bar" aria-label="Répartition montée, plat et descente">
              <span className="is-climb" style={{ width: `${climbPct}%` }} />
              <span className="is-flat" style={{ width: `${flatPct}%` }} />
              <span className="is-descent" style={{ width: `${descentPct}%` }} />
            </div>
            <div className="xp20-rp-split-legend">
              <span>↗ {elevationStats.climbDistKm} km ({climbPct}%)</span>
              <span>→ {elevationStats.flatDistKm} km ({flatPct}%)</span>
              <span>↘ {elevationStats.descentDistKm} km ({descentPct}%)</span>
            </div>
          </div>
        </div>

        {/* Physiologie, Effort & Autonomie */}
        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Effort, énergie &amp; autonomie</span>
            <span className="xp20-rp-badge-soft">
              <Backpack size={11} aria-hidden="true" />
              {packWeightKg.toFixed(1)} kg
            </span>
          </div>

          <div className="xp20-rp-kpi-grid">
            <div className="xp20-rp-kpi-tile">
              <Activity size={14} aria-hidden="true" />
              <strong>{physioMetrics.effortKm} km-e</strong>
              <span>Indice IBP ~{physioMetrics.ibpIndex}</span>
            </div>
            <div className="xp20-rp-kpi-tile">
              <Flame size={14} aria-hidden="true" />
              <strong>{physioMetrics.estimatedKcal} kcal</strong>
              <span>Dépense estimée</span>
            </div>
            <div className="xp20-rp-kpi-tile">
              <Droplets size={14} aria-hidden="true" />
              <strong>{physioMetrics.estimatedWaterL} L</strong>
              <span>Eau recommandée</span>
            </div>
            <div className="xp20-rp-kpi-tile">
              <Clock size={14} aria-hidden="true" />
              <strong>{physioMetrics.etaLabel}</strong>
              <span>
                Arrivée ETA{physioMetrics.packPenaltyPct > 0 ? ` (-${physioMetrics.packPenaltyPct}% sac)` : ''}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Sous-volet 3 : ROUTAGE & ALLURE */
  if (subLens === 'routing') {
    return (
      <div className="xp20-rp-pane">
        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Préférence de revêtement</span>
            {provider ? <span className="xp20-rp-badge-soft">{provider}</span> : null}
          </div>
          <div className="xp20-rp-tile-grid">
            {SURFACE_PREFERENCES.map((pref) => {
              const active = (options.surfacePref ?? 'balanced') === pref;
              return (
                <button
                  key={pref}
                  type="button"
                  className={`xp20-rp-tile${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => {
                    haptic('tab');
                    onSurfaceChange(pref);
                  }}
                >
                  <Route size={15} aria-hidden="true" />
                  <strong>{SURFACE_DETAILS[pref].label}</strong>
                  <span>{SURFACE_DETAILS[pref].sub}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Contraintes terrain</span>
          </div>
          <div className="xp20-rp-switches">
            <div className="xp20-rp-switch-row">
              <div className="xp20-rp-switch-copy">
                <div>
                  <strong>Éviter les escaliers</strong>
                  <span>Privilégie les rampes et chemins roulants</span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(options.avoidSteps)}
                aria-label="Éviter les escaliers"
                className={`xp20-rp-switch${options.avoidSteps ? ' is-on' : ''}`}
                onClick={onToggleAvoidSteps}
              >
                <span />
              </button>
            </div>

            <div className="xp20-rp-switch-row">
              <div className="xp20-rp-switch-copy">
                <div>
                  <strong>Éviter les ferries</strong>
                  <span>Uniquement ponts et passages terrestres</span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(options.avoidFerries)}
                aria-label="Éviter les ferries"
                className={`xp20-rp-switch${options.avoidFerries ? ' is-on' : ''}`}
                onClick={onToggleAvoidFerries}
              >
                <span />
              </button>
            </div>

            {ebikeSupportedForSport(sport) ? (
              <div className="xp20-rp-switch-row">
                <div className="xp20-rp-switch-copy">
                  <Zap size={15} aria-hidden="true" />
                  <div>
                    <strong>Assistance électrique (VAE)</strong>
                    <span>Recalcule l’allure et les pentes</span>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(options.ebike)}
                  aria-label="Assistance électrique VAE"
                  className={`xp20-rp-switch${options.ebike ? ' is-on' : ''}`}
                  onClick={onToggleEbike}
                >
                  <span />
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Allure de référence</span>
            <span className="xp20-rp-val-mono">{speedKmH.toFixed(1)} km/h</span>
          </div>
          <input
            type="range"
            min={2}
            max={35}
            step={0.5}
            value={speedKmH}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            aria-label="Ajuster la vitesse estimée"
            className="xp20-rp-slider"
          />
          <div className="xp20-rp-slider-scale" aria-hidden="true">
            <span>2 km/h</span>
            <span>Rando · Gravel · Route</span>
            <span>35 km/h</span>
          </div>
        </div>
      </div>
    );
  }

  /* Sous-volet 1 : VUE SIMPLIFIÉE INTERACTIVE (Profil SVG + Repères cliquables) */
  return (
    <div className="xp20-rp-pane">
      <div className="xp20-rp-card">
        <PlannerElevationChart
          stats={elevationStats}
          loading={elevationLoading}
          hasRoute={hasRoute}
          nearbyPois={poisAlongRoute}
          onFocusCoords={onFocusCoords}
        />
      </div>

      <div className="xp20-rp-card">
        <div className="xp20-rp-card-head">
          <span className="xp20-rp-eyebrow">Repères le long du tracé</span>
          <span className="xp20-rp-badge-soft">
            <Gauge size={11} aria-hidden="true" />
            {speedKmH.toFixed(1)} km/h
          </span>
        </div>

        {poisAlongRoute.length === 0 ? (
          <p className="xp20-rp-empty-copy">
            {hasRoute
              ? 'Aucun point d’eau, refuge ou sommet détecté à moins de 350 m du tracé.'
              : 'Les points d’eau, refuges et sommets à proximité de votre trace apparaîtront ici.'}
          </p>
        ) : (
          <div className="xp20-rp-poi-along-list">
            {poisAlongRoute.map((poi) => (
              <div key={poi.id} className="xp20-rp-poi-along-row">
                <button
                  type="button"
                  className="xp20-rp-poi-along-focus"
                  onClick={() => {
                    haptic('pin');
                    onFocusCoords?.([poi.lon, poi.lat], 14.5);
                  }}
                >
                  <span className="xp20-rp-poi-along-ico" aria-hidden="true">
                    {poi.kind === 'water' || poi.kind === 'spring' ? (
                      <Droplets size={14} />
                    ) : poi.kind === 'bivouac' || poi.kind === 'refuge' || poi.kind === 'shelter' ? (
                      <Tent size={14} />
                    ) : (
                      <Mountain size={14} />
                    )}
                  </span>
                  <span className="xp20-rp-poi-along-copy">
                    <strong>{poi.name}</strong>
                    <span>
                      {POI_KIND_LABELS[poi.kind] ?? 'Repère'} · km {poi.distAlongKm.toFixed(1)} · à{' '}
                      {poi.offsetM} m
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="xp20-rp-mini-ico"
                  aria-label={`Insérer ${poi.name} comme étape`}
                  title="Insérer en étape"
                  onClick={() => onInsertRoutePoi(poi)}
                >
                  <Plus size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
