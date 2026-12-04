'use client';

import React from 'react';
import {
  Activity,
  Bike,
  Car,
  Compass,
  Dumbbell,
  Footprints,
  HeartPulse,
  Mountain,
  MountainSnow,
  Sailboat,
  Snowflake,
  Sparkles,
  Tent,
  Upload,
  Waves,
} from 'lucide-react';
import type {
  AcquisitionPipelineId,
  ActivityProfileSpec,
  PrimarySpeedUnit,
  SportFamilyId,
} from '../../specs/activityProfileSpec.types';

/**
 * Libellés humains propres (zéro snake_case technique dans l'interface utilisateur).
 */
export function formatPipelineLabelFr(pipeline: AcquisitionPipelineId): string {
  switch (pipeline) {
    case 'gps_outdoor':
      return 'GPS Outdoor';
    case 'gps_baro_alpine':
      return 'GPS + Baromètre Alpin';
    case 'gps_water':
      return 'GPS Nautique';
    case 'indoor_no_gps':
      return 'Intérieur · Sans GPS';
    case 'hybrid_sensor':
      return 'Hybride Capteurs & GPS';
    case 'manual_import':
      return 'Import .GPX / .FIT';
    default:
      return 'Suivi adaptatif';
  }
}

export function formatSpeedUnitBadgeFr(unit: PrimarySpeedUnit, slugId?: string): string {
  if (slugId === 'manual_generic_import') return 'Import GPX · FIT';
  switch (unit) {
    case 'min_per_km':
      return 'Allure · min/km';
    case 'km_per_h':
      return 'Vitesse · km/h';
    case 'm_per_h_vam':
      return 'Ascension · m/h';
    case 'knots':
      return 'Nautique · nœuds';
    case 'min_per_100m':
      return 'Natation · /100 m';
    case 'min_per_500m':
      return 'Rame · /500 m';
    case 'watts':
      return 'Puissance · Watts';
    case 'reps_tonnage':
      return 'Force · Séries & kg';
    case 'duration_only':
      return 'Chrono · Durée';
    default:
      return 'Suivi sport';
  }
}

export function renderSportIcon(
  familyId: SportFamilyId,
  slugId?: string,
  size = 17,
): React.ReactNode {
  if (slugId === 'manual_generic_import') return <Upload size={size} aria-hidden="true" />;
  if (slugId === 'trekking_bivouac') return <Tent size={size} aria-hidden="true" />;
  if (slugId === 'trail_running' || slugId === 'ultra_trail') {
    return <Footprints size={size} aria-hidden="true" />;
  }
  switch (familyId) {
    case 'running_trail':
      return <Activity size={size} aria-hidden="true" />;
    case 'hiking_trekking':
      return <Mountain size={size} aria-hidden="true" />;
    case 'cycling_mobility':
      return <Bike size={size} aria-hidden="true" />;
    case 'alpinism_vertical':
      return <MountainSnow size={size} aria-hidden="true" />;
    case 'snow_winter':
      return <Snowflake size={size} aria-hidden="true" />;
    case 'swimming_aquatic':
      return <Waves size={size} aria-hidden="true" />;
    case 'nautical_wind_glide':
      return <Sailboat size={size} aria-hidden="true" />;
    case 'overland_vanlife_equestrian':
      return <Car size={size} aria-hidden="true" />;
    case 'nature_science_photo':
      return <Sparkles size={size} aria-hidden="true" />;
    case 'indoor_strength_cardio':
      return <Dumbbell size={size} aria-hidden="true" />;
    case 'rehab_wellness':
      return <HeartPulse size={size} aria-hidden="true" />;
    default:
      return <Compass size={size} aria-hidden="true" />;
  }
}

const ALL_88_SPORT_SIGNATURES: Record<string, string> = {
  // 1. Neige & Grand Froid (8)
  ski_touring: 'BERA · Montée VAM',
  splitboard: 'BERA · Sans piège plat',
  alpine_ski: 'Descentes · Neige & Iso 0°',
  snowboard: 'Descentes · Poudre & Fart',
  nordic_ski: 'Fartage · Glisse /km',
  snowshoeing: 'Pentes <30° · Faune',
  snowkite_speedriding: 'Vent nds · Taille d’aile',
  polar_pulka_mushing: 'Froid ressenti · Pulka',
  // 2. Course, Trail & Athlétisme (7)
  running: 'Allure · Chaleur & RP',
  trail_running: 'Allure pente · Eau/h',
  ultra_trail: 'Nuit · Ravitaillement',
  skyrunning_kv: 'Crêtes · Ascension m/h',
  course_orientation: 'Boussole · Balises',
  track_athletics: 'Piste 400 m · Couloirs',
  cani_trail_run: 'Binôme chien · Chaleur',
  // 3. Vélo, Gravel, VTT & Mobilité (10)
  road_cycling: 'Vent · Pression 28 mm',
  gravel_cycling: 'Chemins · Pression pneus',
  mtb_xc_trail: 'Sentiers · Adhérence',
  mtb_enduro_dh: 'Spéciales · Protections',
  bikepacking_touring: 'Étapes · Eau & Bivouac',
  bike_commute: 'Trajet · CO₂ évité',
  ebike_road_trek: 'VAE · Autonomie batterie',
  emtb: 'VTTAE · D+ & Batterie',
  wheelchair_handbike: 'Sol lisse · Sans obstacle',
  skate_roller_longboard: 'Sol sec · Glisse urbaine',
  // 4. Rando, Trek & Marche (8)
  hiking: 'Temps Naismith · Eau',
  trekking_bivouac: 'Autonomie · Nuit & Sac',
  walking: 'Balade · Pas & Durée',
  nordic_walking: 'Bâtons · Cadence active',
  fastpacking: 'Sac léger · Rythme rapide',
  pilgrimage: 'Étapes · Gîtes & Eau',
  cani_rando: 'Binôme chien · Pauses eau',
  family_stroller_hike: 'Doux · Poussette & Ombre',
  // 5. Alpinisme, Escalade & Vol Libre (8)
  mountaineering: 'Course · Iso 0° & Nuit',
  rock_climbing_outdoor: 'Falaise · Grip & Vent',
  bouldering: 'Bloc · Adhérence rocher',
  via_ferrata: 'Câble · Alerte orage',
  ice_climbing: 'Cascade · Gel & Secours',
  indoor_climbing: 'Salle · Voies & Blocs',
  canyoning: 'Rivière · Risque crue',
  speleologie: 'Sous-terre · Sans GPS',
  paragliding_hike_fly: 'Vol libre · Vent & Espace',
  hang_gliding_sailplane: 'Vol · Plafond & Vent',
  skydiving_wingsuit: 'Saut · Vent sol & Visi',
  // 6. Natation, Plongée & Aquatique (8)
  swim_pool: 'Bassin · Longueurs & Chrono',
  swim_open_water: 'Eau libre · Bouée & T°',
  ice_cold_swimming: 'Eau froide · Chrono sûr',
  wild_swimming_hot_springs: 'Baignade · T° & Courant',
  scuba_diving: 'Plongée · Profondeur & Air',
  freediving_snorkeling_spear: 'Apnée · Binôme & Visi',
  // 7. Nautique, Vent & Glisse (15)
  surf_shortboard_longboard: 'Houle · Énergie & Vent',
  bodyboard_bodysurf: 'Vagues · Courants & Baïnes',
  surf_foil_downwind: 'Foil · Houle & Vent',
  kitesurf: 'Vent nds · Taille d’aile',
  wingfoil: 'Vent nds · Surface wing',
  windsurf: 'Vent nds · Surface voile',
  sailing: 'Voile · Cap & Grains',
  land_sand_yachting: 'Plage · Vent & Marée',
  kayak_sea_lake: 'Mer/Lac · Vent & Dérive',
  kayak_whitewater: 'Rivière · Débit & Seuils',
  stand_up_paddle: 'Paddle · Vent de face',
  packraft: 'Marche + Rivière · Sac',
  canoe_bivouac: 'Descente · Bivouac berge',
  rowing_outdoor: 'Aviron · Plan d’eau',
  // 8. Overland, Vanlife, Moto & Équestre (5)
  vanlife_camper: 'Niveau 4 roues · Spot nuit',
  overlanding_4x4: 'Pistes · Pression & Sol',
  moto_trail_adv: 'Off-road · Autonomie',
  roadtrip_scenic: 'Cols · Panoramas & Pause',
  equestrian_trail: 'Cheval · Sols & Abreuvoirs',
  // 9. Nature, Science, Photo & Drone (7)
  astrophotography_stargazing: 'Ciel noir · Voie Lactée',
  landscape_golden_photo: 'Lumière dorée · Horizon',
  wildlife_birdwatching: 'Faune · Vent & Discrétion',
  foraging_mycology: 'Pluie 72h · Sol & Forêt',
  angling_fishing: 'Pêche · Pression & Rives',
  bushcraft_survival: 'Camp · Risque feu & Eau',
  fpv_drone_outdoor: 'Drone · Vent & Zones vol',
  // 10. Salle, Force & Cardio Intérieur (5)
  treadmill_running: 'Tapis · Allure & Pente',
  indoor_cycling: 'Home-trainer · Watts & FC',
  indoor_rowing: 'Rameur · Allure /500 m',
  strength_weights: 'Force · Séries & Charges',
  hiit_cardio: 'Intervalles · Zones FC',
  // 11. Santé, Rééducation & Bien-Être (5)
  yoga_pilates: 'Respiration · Mobilité',
  rehab_physio_mobility: 'Reprise douce · Privé',
  rehab_physio_walk: 'Marche santé · Privé',
  visually_impaired_guiding: 'Guidage vocal · Sécurisé',
  senior_gentle_longevity: 'Doux · Ombre & Pauses',
  // 12. Multisport & Import (2)
  multisport_enchainement: 'Enchaînement · Transitions',
  manual_generic_import: 'Import fichier .GPX / .FIT',
};

export function getProfileSubtitleFr(profile: ActivityProfileSpec): string {
  const sig = ALL_88_SPORT_SIGNATURES[profile.identity.slugId];
  if (sig) return sig;
  if (profile.privacyAndCompliance.rgpdArt9SensitiveHealth) {
    return 'Confidentiel · Santé';
  }
  return formatSpeedUnitBadgeFr(profile.algorithms.primarySpeedUnit, profile.identity.slugId);
}

export interface IosToggleSwitchProps {
  checked: boolean;
  onToggle: () => void;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  accentColor?: string;
}

/**
 * Interrupteur natif style iOS 18 Liquid Glass (track vert forêt + pastille blanche animée).
 */
export function IosToggleSwitch({
  checked,
  onToggle,
  label,
  description,
  icon,
  accentColor = 'var(--xp-hud-accent, #17402c)',
}: IosToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      style={{
        width: '100%',
        minHeight: 52,
        padding: '10px 12px',
        borderRadius: 16,
        border: '0.5px solid rgba(23, 64, 44, 0.08)',
        background: checked ? 'rgba(23, 64, 44, 0.045)' : 'rgba(255, 255, 255, 0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'background-color 180ms ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 auto' }}>
        {icon ? (
          <span
            aria-hidden="true"
            style={{
              width: 34,
              height: 34,
              borderRadius: 11,
              background: checked ? 'rgba(23, 64, 44, 0.14)' : 'rgba(23, 64, 44, 0.07)',
              color: '#17402C',
              display: 'grid',
              placeItems: 'center',
              flex: 'none',
            }}
          >
            {icon}
          </span>
        ) : null}
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              color: 'var(--xp-hud-ink, #172b24)',
              lineHeight: 1.2,
            }}
          >
            {label}
          </div>
          {description ? (
            <div
              style={{
                marginTop: 2,
                fontSize: 11.5,
                fontWeight: 500,
                color: 'var(--xp-hud-ink-muted, #56665d)',
                lineHeight: 1.25,
              }}
            >
              {description}
            </div>
          ) : null}
        </div>
      </div>

      {/* Track iOS 18 */}
      <span
        aria-hidden="true"
        style={{
          position: 'relative',
          width: 46,
          height: 28,
          borderRadius: 999,
          flex: 'none',
          background: checked ? accentColor : 'rgba(23, 64, 44, 0.16)',
          transition: 'background-color 180ms ease',
          padding: 3,
          boxSizing: 'border-box',
          display: 'inline-flex',
          alignItems: 'center',
        }}
      >
        <span
          style={{
            width: 22,
            height: 22,
            borderRadius: 999,
            background: '#FFFFFF',
            boxShadow: '0 2px 6px rgba(16, 32, 25, 0.22)',
            transform: checked ? 'translateX(18px)' : 'translateX(0px)',
            transition: 'transform 180ms var(--ease-glass)',
          }}
        />
      </span>
    </button>
  );
}
