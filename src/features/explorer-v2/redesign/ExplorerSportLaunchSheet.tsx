'use client';

import React, { useMemo, useState } from 'react';
import { Compass, Lock, Play, Search, X } from 'lucide-react';
import { StackSlideView } from '@/components/carnet/v2/CarnetDrawerMotion';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import {
  listActivityProfiles,
  listSportFamilies,
  resolveActivityProfile,
} from '../specs/resolveActivityProfile';
import type { ActivityProfileSpec, SportFamilyId } from '../specs/activityProfileSpec.types';
import type { Sport, SportMetricKey, SportSelection } from '../state/types';
import { getProfileSubtitleFr, renderSportIcon } from './primitives/IosGlassControls';
import '@/styles/explorer-hud-extremes.css';

export interface ExplorerSportLaunchSheetProps {
  gpsReady?: boolean;
  activeRouteName?: string | null;
  lastUsedSlug?: string | null;
  favoriteSlugs?: readonly string[];
  onSelectSport: (sport: Sport, selection?: SportSelection) => void;
  onClose: () => void;
}

const DEFAULT_PINNED_FAVORITES = [
  'hiking',
  'trail_running',
  'surf_shortboard_longboard',
  'road_cycling',
  'running',
  'vanlife_camper',
] as const;

function toLegacySelection(profile: ActivityProfileSpec): SportSelection {
  const metrics: SportMetricKey[] =
    profile.algorithms.primarySpeedUnit === 'min_per_km'
      ? ['distance', 'duration', 'elevation', 'pace']
      : profile.algorithms.primarySpeedUnit === 'km_per_h'
        ? ['distance', 'duration', 'elevation', 'speed']
        : ['distance', 'duration', 'elevation'];
  return {
    sport: profile.identity.legacySport,
    variantId: profile.identity.legacyVariantId,
    variantLabel: profile.identity.shortLabelFr,
    catalogSlug: profile.identity.slugId,
    environment: profile.identity.environment === 'indoor' ? 'indoor' : 'outdoor',
    metrics,
  };
}

/**
 * Lanceur d'activité Liquid Glass (88 activités · 12 familles) :
 * Sobriété stricte Bible LKDV : zéro bouton `×` redondant (l'encoche centrale du sheet contrôle le tiroir),
 * zéro eyebrow majuscule, Icônes > Libellés sur les familles, retour haptique instantané.
 */
export function ExplorerSportLaunchSheet({
  gpsReady = false,
  activeRouteName = null,
  lastUsedSlug = null,
  favoriteSlugs,
  onSelectSport,
}: ExplorerSportLaunchSheetProps) {
  const [selectedFamily, setSelectedFamily] = useState<SportFamilyId | 'all'>('all');
  const [search, setSearch] = useState('');
  const { haptic } = useHapticFeedback();

  const heroProfile = useMemo(
    () => resolveActivityProfile(lastUsedSlug ?? 'hiking'),
    [lastUsedSlug],
  );

  const families = useMemo(() => listSportFamilies(), []);
  const allProfiles = useMemo(() => listActivityProfiles(), []);

  const pinnedOrder = useMemo(() => {
    const slugs =
      favoriteSlugs && favoriteSlugs.length > 0 ? favoriteSlugs : DEFAULT_PINNED_FAVORITES;
    return new Map<string, number>(slugs.map((slug, idx) => [slug, idx]));
  }, [favoriteSlugs]);

  const visibleProfiles = useMemo(() => {
    const base =
      selectedFamily === 'all'
        ? allProfiles
        : allProfiles.filter((p) => p.identity.familyId === selectedFamily);

    const q = search.trim().toLowerCase();
    const filtered = q
      ? base.filter((p) => {
          const hay = [
            p.identity.labelFr,
            p.identity.shortLabelFr,
            p.identity.slugId.replace(/_/g, ' '),
            ...p.identity.legacySlugAliases,
            getProfileSubtitleFr(p),
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        })
      : base;

    if (selectedFamily !== 'all' || q) return filtered;

    return [...filtered].sort((a, b) => {
      const rankA = pinnedOrder.get(a.identity.slugId) ?? 999;
      const rankB = pinnedOrder.get(b.identity.slugId) ?? 999;
      return rankA - rankB;
    });
  }, [allProfiles, selectedFamily, search, pinnedOrder]);

  const handlePick = (profile: ActivityProfileSpec) => {
    haptic('light');
    onSelectSport(profile.identity.legacySport, toLegacySelection(profile));
  };

  return (
    <StackSlideView stackKey="sport-launch">
      <div
        className="flex h-full min-h-0 flex-1 flex-col overflow-hidden"
        data-testid="xp20-sport-launch-sheet"
      >
        {/* En-tête épuré (Zéro × redondant — l'encoche haute du drawer contrôle déjà la fermeture) */}
        <div
          className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 pb-2.5 pt-1"
          style={{
            background: '#FAF9F5',
          }}
        >
          <div className="min-w-0 flex-1">
            <h2
              className="truncate text-[17px] font-bold leading-tight tracking-tight"
              style={{ color: '#172B24', margin: 0 }}
            >
              {activeRouteName ? activeRouteName : 'Choisir une activité'}
            </h2>
          </div>

          <span
            aria-label={gpsReady ? 'Signal GPS prêt' : 'Recherche GPS'}
            style={{
              height: 28,
              padding: '0 10px',
              borderRadius: 999,
              background: gpsReady ? '#EAF3E9' : 'rgba(23, 64, 44, 0.07)',
              color: gpsReady ? '#3D6038' : '#56665D',
              fontSize: 11.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              flexShrink: 0,
            }}
          >
            <span
              className="xp20-pulse-dot"
              aria-hidden="true"
              style={{
                width: 7,
                height: 7,
                borderRadius: 999,
                background: gpsReady ? '#3D6038' : '#8F671E',
                color: gpsReady ? '#3D6038' : '#8F671E',
              }}
            />
            GPS
          </span>
        </div>

        {/* Corps fluide */}
        <div
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-6 pt-1"
          style={{
            paddingBottom: 'calc(var(--safe-bottom, 0px) + 28px)',
            WebkitOverflowScrolling: 'touch',
            overscrollBehavior: 'contain',
          }}
        >
          {/* Reprise 1-tap ultra-sobre (Zéro eyebrow majuscule) */}
          {!search.trim() ? (
            <div
              style={{
                borderRadius: 16,
                padding: '11px 13px',
                background: 'rgba(255, 255, 255, 0.92)',
                boxShadow:
                  'inset 0 1px 0 rgba(255, 255, 255, 0.96), 0 8px 22px rgba(16, 32, 25, 0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 13,
                    background: `${heroProfile.identity.accentHex}18`,
                    color: heroProfile.identity.accentHex,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {renderSportIcon(heroProfile.identity.familyId, heroProfile.identity.slugId, 20)}
                </span>
                <div className="min-w-0">
                  <strong
                    className="block truncate text-[15px] font-bold tracking-tight"
                    style={{ color: '#172B24' }}
                  >
                    {heroProfile.identity.labelFr}
                  </strong>
                  <span className="block text-[12px] font-medium" style={{ color: '#56665D' }}>
                    {getProfileSubtitleFr(heroProfile)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="xp20-tactile"
                onClick={() => handlePick(heroProfile)}
                style={{
                  height: 40,
                  padding: '0 16px',
                  borderRadius: 999,
                  border: 0,
                  background: '#17402C',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer',
                  flexShrink: 0,
                  boxShadow: '0 6px 16px rgba(23, 64, 44, 0.22)',
                }}
              >
                <Play size={13} fill="currentColor" aria-hidden="true" />
                <span>Lancer</span>
              </button>
            </div>
          ) : null}

          {/* Recherche instantanée */}
          <div
            className="flex items-center gap-2.5 px-3.5"
            style={{
              minHeight: 44,
              borderRadius: 14,
              background: '#FFFFFF',
              boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.14), 0 2px 8px rgba(16, 32, 25, 0.03)',
              flexShrink: 0,
            }}
          >
            <Search size={16} aria-hidden="true" style={{ color: '#56665D', flexShrink: 0 }} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Surf, trail, vanlife, ski, compostelle…"
              aria-label="Rechercher une activité"
              className="w-full bg-transparent text-[14px] font-medium outline-none"
              style={{ color: '#172B24' }}
            />
            {search ? (
              <button
                type="button"
                className="xp20-tactile"
                onClick={() => setSearch('')}
                aria-label="Effacer la recherche"
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 999,
                  background: 'rgba(23, 64, 44, 0.08)',
                  color: '#172B24',
                  display: 'grid',
                  placeItems: 'center',
                  border: 0,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <X size={13} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Barre de familles Icône + Mot court */}
          <div
            className="flex gap-1.5 overflow-x-auto pb-0.5"
            style={{ scrollbarWidth: 'none', flexShrink: 0 }}
            role="tablist"
            aria-label="Familles d'activités"
          >
            <button
              type="button"
              role="tab"
              className="xp20-tactile"
              aria-selected={selectedFamily === 'all'}
              onClick={() => {
                haptic('selection');
                setSelectedFamily('all');
              }}
              style={{
                height: 36,
                padding: '0 13px',
                borderRadius: 999,
                flexShrink: 0,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                border: 0,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: selectedFamily === 'all' ? '#17402C' : 'rgba(255, 255, 255, 0.88)',
                color: selectedFamily === 'all' ? '#FFFFFF' : '#172B24',
                boxShadow:
                  selectedFamily === 'all'
                    ? '0 4px 12px rgba(23, 64, 44, 0.2)'
                    : 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.12)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <Compass size={13} aria-hidden="true" />
              <span>Toutes ({allProfiles.length})</span>
            </button>
            {families.map((fam) => {
              const active = selectedFamily === fam.id;
              return (
                <button
                  key={fam.id}
                  type="button"
                  role="tab"
                  className="xp20-tactile"
                  aria-selected={active}
                  onClick={() => {
                    haptic('selection');
                    setSelectedFamily(fam.id);
                  }}
                  style={{
                    height: 36,
                    padding: '0 12px',
                    borderRadius: 999,
                    flexShrink: 0,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5.5,
                    background: active ? '#17402C' : 'rgba(255, 255, 255, 0.88)',
                    color: active ? '#FFFFFF' : '#172B24',
                    boxShadow: active
                      ? '0 4px 12px rgba(23, 64, 44, 0.2)'
                      : 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.12)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {renderSportIcon(fam.id, undefined, 13)}
                  <span>{fam.shortLabelFr}</span>
                </button>
              );
            })}
          </div>

          {/* Grille 2 colonnes fluide, élévation unique par tuile */}
          {visibleProfiles.length === 0 ? (
            <div
              className="rounded-2xl py-8 text-center text-[13.5px] font-medium"
              style={{
                background: 'rgba(255, 255, 255, 0.72)',
                color: '#56665D',
              }}
            >
              Aucune activité pour « {search} » — essaye un synonyme (ex. kayak, bloc, bivouac).
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {visibleProfiles.map((profile) => {
                const isArt9 = profile.privacyAndCompliance.rgpdArt9SensitiveHealth;
                return (
                  <button
                    key={profile.identity.slugId}
                    type="button"
                    className="xp20-tile-interactive"
                    onClick={() => handlePick(profile)}
                    style={{
                      minHeight: 60,
                      padding: '10px 11px',
                      borderRadius: 15,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      minWidth: 0,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 11,
                        background: `${profile.identity.accentHex}16`,
                        color: profile.identity.accentHex,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {renderSportIcon(profile.identity.familyId, profile.identity.slugId, 17)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span
                          className="truncate text-[13.5px] font-bold leading-tight"
                          style={{ color: '#172B24' }}
                        >
                          {profile.identity.shortLabelFr}
                        </span>
                        {isArt9 ? (
                          <Lock
                            size={10}
                            aria-label="Données santé protégées"
                            style={{ color: '#56665D', flexShrink: 0 }}
                          />
                        ) : null}
                      </div>
                      <div
                        className="mt-0.5 truncate text-[11px] font-medium"
                        style={{ color: '#56665D' }}
                      >
                        {getProfileSubtitleFr(profile)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </StackSlideView>
  );
}
