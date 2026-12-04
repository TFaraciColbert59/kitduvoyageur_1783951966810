'use client';

import React, { useMemo, useState } from 'react';
import { Lock, Search, X } from 'lucide-react';
import { StackSlideView } from '@/components/carnet/v2/CarnetDrawerMotion';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import {
  listActivityProfiles,
  listSportFamilies,
} from '../specs/resolveActivityProfile';
import type { ActivityProfileSpec } from '../specs/activityProfileSpec.types';
import type { Sport, SportMetricKey, SportSelection } from '../state/types';
import { ActivityGlyphIcon } from './primitives/ActivityGlyphIcon';
import '@/styles/explorer-hud-extremes.css';
import '@/styles/explorer-activity-lkdv.css';

export interface ExplorerSportLaunchSheetProps {
  gpsReady?: boolean;
  activeRouteName?: string | null;
  lastUsedSlug?: string | null;
  favoriteSlugs?: readonly string[];
  onSelectSport: (sport: Sport, selection?: SportSelection) => void;
  onClose: () => void;
}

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
 * Lanceur d'activité épuré LKDV (88 activités · 12 catégories · grille 3×3) :
 * Recherche instantanée en haut, puis 12 catégories avec 88 icônes SVG dédiées + nom court uniquement.
 */
export function ExplorerSportLaunchSheet({
  onSelectSport,
}: ExplorerSportLaunchSheetProps) {
  const [search, setSearch] = useState('');
  const { haptic } = useHapticFeedback();

  const families = useMemo(() => listSportFamilies(), []);
  const allProfiles = useMemo(() => listActivityProfiles(), []);

  const groupedByCategory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return families
      .map((fam) => {
        const items = allProfiles.filter((p) => {
          if (p.identity.familyId !== fam.id) return false;
          if (!q) return true;
          const hay = [
            p.identity.labelFr,
            p.identity.shortLabelFr,
            p.identity.slugId.replace(/_/g, ' '),
            fam.labelFr,
            ...p.identity.legacySlugAliases,
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        });
        return { family: fam, items };
      })
      .filter((group) => group.items.length > 0);
  }, [allProfiles, families, search]);

  const handlePick = (profile: ActivityProfileSpec) => {
    haptic('light');
    onSelectSport(profile.identity.legacySport, toLegacySelection(profile));
  };

  return (
    <StackSlideView stackKey="sport-launch">
      <div className="lkdv-act-shell" data-testid="xp20-sport-launch-sheet">
        {/* Recherche épurée uniquement (zéro titre redondant, zéro badge GPS, zéro barre familles) */}
        <div className="px-4 pb-2 pt-1.5">
          <div
            className="flex items-center gap-2.5 px-3.5"
            style={{
              minHeight: 42,
              borderRadius: 14,
              background: '#FFFFFF',
              boxShadow:
                'inset 0 0 0 0.5px rgba(23, 43, 36, 0.14), 0 2px 8px rgba(16, 32, 25, 0.03)',
            }}
          >
            <Search size={15} aria-hidden="true" style={{ color: '#56665D', flexShrink: 0 }} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une activité…"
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
        </div>

        {/* Grille 3×3 groupée par catégories : uniquement icône dédiée + nom */}
        <div
          className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-6 pt-2"
          style={{
            paddingBottom: 'calc(var(--safe-bottom, 0px) + 28px)',
            WebkitOverflowScrolling: 'touch',
            overscrollBehavior: 'contain',
          }}
        >
          {groupedByCategory.length === 0 ? (
            <div
              className="rounded-2xl py-8 text-center text-[13.5px] font-medium"
              style={{
                background: 'rgba(255, 255, 255, 0.72)',
                color: '#56665D',
              }}
            >
              Aucune activité pour « {search} »
            </div>
          ) : (
            groupedByCategory.map(({ family, items }) => (
              <section key={family.id} aria-label={family.labelFr} className="flex flex-col gap-2">
                <h3
                  style={{
                    margin: '0 2px',
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: '#56665D',
                    letterSpacing: '-0.01em',
                  }}
                >
                  {family.labelFr}
                </h3>

                <div className="grid grid-cols-3 gap-2">
                  {items.map((profile) => {
                    const isArt9 = profile.privacyAndCompliance.rgpdArt9SensitiveHealth;
                    return (
                      <button
                        key={profile.identity.slugId}
                        type="button"
                        onClick={() => handlePick(profile)}
                        className="lkdv-act-tile xp20-card-press"
                        style={{
                          minHeight: 84,
                          padding: '10px 6px 9px',
                          borderRadius: 16,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 7,
                          textAlign: 'center',
                          position: 'relative',
                        }}
                      >
                        {isArt9 ? (
                          <Lock
                            size={10}
                            aria-hidden="true"
                            style={{
                              position: 'absolute',
                              top: 7,
                              right: 7,
                              color: '#56665D',
                              opacity: 0.7,
                            }}
                          />
                        ) : null}
                        <span
                          aria-hidden="true"
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 12,
                            background: `${profile.identity.accentHex}14`,
                            color: profile.identity.accentHex,
                            display: 'grid',
                            placeItems: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <ActivityGlyphIcon slugId={profile.identity.slugId} size={21} />
                        </span>
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: '#172B24',
                            lineHeight: 1.18,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            width: '100%',
                          }}
                        >
                          {profile.identity.shortLabelFr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </StackSlideView>
  );
}

export default ExplorerSportLaunchSheet;
