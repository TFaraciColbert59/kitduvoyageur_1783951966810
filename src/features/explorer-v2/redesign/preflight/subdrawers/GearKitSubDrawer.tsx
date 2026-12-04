'use client';

import React, { useMemo, useState } from 'react';
import { Backpack, Check, Plane, ShieldCheck } from 'lucide-react';
import {
  getGearItemById,
  queryGearItems,
  type GearActivityTag,
  type GearItemType,
} from '@/lib/materiel/taxonomy';
import type { PolymorphicActivityBriefing } from '@/lib/activity-intelligence';
import type { ActivityProfileSpec, SportFamilyId } from '../../../specs/activityProfileSpec.types';
import { ExplorerNestedSubDrawer } from '../../primitives/ExplorerNestedSubDrawer';

export interface AvailableKitSummary {
  id: string;
  name: string;
  weightKg?: number | null;
}

export interface GearKitSubDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: ActivityProfileSpec;
  briefing: PolymorphicActivityBriefing;
  availableKits?: readonly AvailableKitSummary[];
  selectedKitId?: string | null;
  onSelectKit?: (kitId: string | null) => void;
  packWeightKg?: number | null;
}

const FAMILY_TO_TAXONOMY_TAG: Record<SportFamilyId, GearActivityTag> = {
  running_trail: 'trail_running',
  hiking_trekking: 'rando_trek',
  cycling_mobility: 'velo_bikepacking',
  alpinism_vertical: 'alpinisme',
  snow_winter: 'ski_rando_neige',
  swimming_aquatic: 'plongee_snorkeling',
  nautical_wind_glide: 'surf',
  overland_vanlife_equestrian: 'roadtrip_vanlife',
  nature_science_photo: 'photo_video',
  indoor_strength_cardio: 'voyage_urbain',
  rehab_wellness: 'rando_trek',
  multisport_transverse: 'trail_running',
};

const SPEC_GEAR_CODE_TO_TAXONOMY_ID: Readonly<Record<string, string>> = {
  running_shoes: 'chaussures_trail',
  trail_shoes: 'chaussures_trail',
  hiking_boots: 'chaussures_randonnee_tige_haute',
  walking_shoes: 'chaussures_randonnee_tige_basse',
  poles: 'batons_randonnee_trail',
  nordic_poles: 'batons_randonnee_trail',
  hydration_vest: 'gilet_hydratation_trail',
  headlamp: 'lampe_frontale',
  backpack: 'sac_dos_randonnee_journee',
  water_filter: 'filtre_eau_portable',
  tent_bivouac: 'tente_bivouac_ultralight',
  sleeping_bag: 'sac_couchage_duvet',
  stove: 'rechaud_gaz_compact',
  climbing_rope_en892: 'corde_escalade_dynamique',
  harness: 'baudrier_escalade_alpinisme',
  helmet: 'casque_escalade_alpinisme',
  crampons: 'crampons_alpinisme',
  ice_axe: 'piolet_alpinisme',
  dva_shovel_probe: 'pack_securite_avalanche_dva',
  touring_skis: 'skis_randonnee_fixations',
  skins: 'peaux_phoque_ski_rando',
  airbag_pack: 'sac_airbag_avalanche',
  snowshoes: 'raquettes_neige',
  road_bike: 'velo_route_endurance',
  gravel_bike: 'velo_gravel_bikepacking',
  mtb: 'vtt_trail_enduro',
  bike_helmet: 'casque_velo_route_vtt',
  wetsuit: 'combinaison_neoprene',
  surfboard: 'planche_surf',
  pfd: 'gilet_aide_flottabilite',
  drybag: 'sac_etanche_nautique',
};

function resolveSpecGearItem(code: string): GearItemType | undefined {
  const direct = getGearItemById(code);
  if (direct) return direct;
  const mappedId = SPEC_GEAR_CODE_TO_TAXONOMY_ID[code];
  if (mappedId) {
    const mapped = getGearItemById(mappedId);
    if (mapped) return mapped;
  }
  return undefined;
}

/**
 * Sous-Drawer 3 : Sac, Quiver & Checklist Matériel Canonique (`LKDV_GEAR_TAXONOMY` + Usure EPI).
 */
export function GearKitSubDrawer({
  open,
  onOpenChange,
  profile,
  briefing,
  availableKits = [],
  selectedKitId = null,
  onSelectKit,
  packWeightKg = null,
}: GearKitSubDrawerProps) {
  const recommendedChecklist = useMemo<GearItemType[]>(() => {
    const heroItem = getGearItemById(briefing.gearOfTheDayPill.taxonomyItemId);
    const specItems = profile.gearAndEpi.gearCategoryCodes
      .map((code) => resolveSpecGearItem(code))
      .filter((i): i is GearItemType => Boolean(i));

    const tag = FAMILY_TO_TAXONOMY_TAG[profile.identity.familyId];
    const vitals = queryGearItems({
      activities: [tag],
      necessities: ['vital', 'essentiel'],
    }).slice(0, 5);

    const seen = new Set<string>();
    const merged: GearItemType[] = [];
    for (const item of [heroItem, ...specItems, ...vitals]) {
      if (item && !seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
      if (merged.length >= 6) break;
    }
    return merged;
  }, [briefing.gearOfTheDayPill.taxonomyItemId, profile.gearAndEpi.gearCategoryCodes, profile.identity.familyId]);

  const [checkedIds, setCheckedIds] = useState<string[]>(() =>
    recommendedChecklist.slice(0, 2).map((i) => i.id),
  );

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const checkedWeightGrams = useMemo(
    () =>
      recommendedChecklist
        .filter((item) => checkedIds.includes(item.id))
        .reduce((sum, item) => sum + (item.weightGramsRange?.[1] ?? 0), 0),
    [recommendedChecklist, checkedIds],
  );

  return (
    <ExplorerNestedSubDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Sac, Quiver & Équipement"
      subtitle={briefing.gearOfTheDayPill.detailFr}
    >
      <div data-testid="xp20-subdrawer-gear" className="flex flex-col gap-4 pb-2">
        {/* Sélecteur des Kits personnels de l'utilisateur */}
        {availableKits.length > 0 && onSelectKit ? (
          <div className="flex flex-col gap-2">
            <strong style={{ fontSize: 13.5, fontWeight: 700, color: '#172B24' }}>
              Mes kits prêts à partir
            </strong>
            <div className="flex flex-col gap-2">
              {availableKits.map((kit) => {
                const selected = selectedKitId === kit.id;
                return (
                  <button
                    key={kit.id}
                    type="button"
                    onClick={() => onSelectKit(selected ? null : kit.id)}
                    className="xp20-tactile"
                    style={{
                      minHeight: 48,
                      padding: '10px 12px',
                      borderRadius: 14,
                      border: 0,
                      background: selected ? '#17402C' : '#FFFFFF',
                      color: selected ? '#FFFFFF' : '#172B24',
                      boxShadow: selected
                        ? '0 6px 16px rgba(23, 64, 44, 0.22)'
                        : 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.14)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      cursor: 'pointer',
                    }}
                  >
                    <span className="inline-flex items-center gap-2.5 text-[13.5px] font-bold">
                      <Backpack size={16} aria-hidden="true" />
                      <span>{kit.name}</span>
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                      {kit.weightKg ? `${kit.weightKg.toFixed(1)} kg` : selected ? 'Actif' : 'Choisir'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Checklist interactive automatique issue de LKDV_GEAR_TAXONOMY */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <strong style={{ fontSize: 13.5, fontWeight: 700, color: '#172B24' }}>
              Sélection automatique ({checkedIds.length}/{recommendedChecklist.length})
            </strong>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: '#226148',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {packWeightKg != null
                ? `${packWeightKg.toFixed(1)} kg`
                : checkedWeightGrams > 0
                  ? `~${(checkedWeightGrams / 1000).toFixed(2)} kg cochés`
                  : ''}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {recommendedChecklist.map((item) => {
              const checked = checkedIds.includes(item.id);
              const shortTitle = item.label.split('(')[0]!.trim();
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => toggleItem(item.id)}
                  className="xp20-tactile"
                  style={{
                    minHeight: 52,
                    padding: '10px 12px',
                    borderRadius: 14,
                    border: 0,
                    background: checked ? '#EAF3E9' : '#FFFFFF',
                    boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <strong style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#172B24' }}>
                      {shortTitle}
                    </strong>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-medium" style={{ color: '#56665D' }}>
                      {item.weightGramsRange ? (
                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{item.weightGramsRange[1]} g</span>
                      ) : null}
                      {item.cabinAllowed === 'soute_uniquement' ? (
                        <span className="inline-flex items-center gap-1" style={{ color: '#8F671E' }}>
                          <Plane size={10} aria-hidden="true" /> Soute avion
                        </span>
                      ) : item.cabinAllowed === 'cabine_uniquement' ? (
                        <span className="inline-flex items-center gap-1" style={{ color: '#2C4C5E' }}>
                          <Plane size={10} aria-hidden="true" /> Cabine uniquement
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <span
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 999,
                      background: checked ? '#17402C' : '#F0F5EE',
                      color: checked ? '#FFFFFF' : 'transparent',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Check size={14} aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Règle d'usure dédiée & Seuils EPI normatifs */}
        {briefing.specialtyContext?.wearRuleFr || profile.gearAndEpi.defaultWearThresholds.length > 0 ? (
          <div
            style={{
              padding: '11px 13px',
              borderRadius: 14,
              background: '#FBF1DC',
              color: '#8F671E',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div className="inline-flex items-center gap-1.5 text-[12.5px] font-bold">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Entretien &amp; usure · {profile.identity.shortLabelFr}</span>
            </div>
            {briefing.specialtyContext?.wearRuleFr ? (
              <span style={{ fontSize: 12, fontWeight: 700, color: '#172B24' }}>
                {briefing.specialtyContext.wearRuleFr}
              </span>
            ) : null}
            {profile.gearAndEpi.defaultWearThresholds.map((th) => (
              <span key={th.componentKey} style={{ fontSize: 11.5, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                Révision conseillée à {th.warnAt} {th.unit} · limite {th.criticalAt} {th.unit}
                {th.normRef ? ` (${th.normRef})` : ''}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </ExplorerNestedSubDrawer>
  );
}
