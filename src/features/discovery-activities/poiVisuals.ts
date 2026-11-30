/**
 * Registre visuel canonique des POIs d'Activités Découverte LKDV.
 *
 * Source unique partagée par toutes les cartes de l'app :
 * - `/explorer` (`MapStage` 2D + `explorerThree3DLayer` GLB 3D Neopolis)
 * - Compas V6 (`CompasMapView` pastilles tracé + modèles 3D flottants)
 * - Communauté (`ExploreWorldMap`), Carnets (`CarnetMap`), Clubs (`ClubMap`), Hub (`CampMap`)
 *
 * Palette 100 % compatible Bible Design LKDV (aucun noir pur `#000`).
 */

import type { Floating3DEntityKind } from '@/features/explorer-v2/map/explorerThree3DLayer';
import type { DiscoveryActivity, DiscoveryActivityTypeId } from './types';

export interface DiscoveryPoiVisual {
  readonly activityType: DiscoveryActivityTypeId;
  readonly emoji: string;
  readonly label: string;
  readonly bg: string;
  readonly ring: string;
  readonly kind3D: Floating3DEntityKind;
}

export const DISCOVERY_POI_VISUALS: Readonly<Record<DiscoveryActivityTypeId, DiscoveryPoiVisual>> = {
  panorama: {
    activityType: 'panorama',
    emoji: '⛰️',
    label: 'Panorama',
    bg: 'rgba(180, 114, 18, 0.94)',
    ring: 'rgba(217, 146, 36, 0.34)',
    kind3D: 'viewpoint',
  },
  baignade: {
    activityType: 'baignade',
    emoji: '🏊',
    label: 'Baignade',
    bg: 'rgba(2, 132, 199, 0.94)',
    ring: 'rgba(56, 189, 248, 0.36)',
    kind3D: 'water',
  },
  cascade: {
    activityType: 'cascade',
    emoji: '💧',
    label: 'Cascade',
    bg: 'rgba(8, 145, 178, 0.94)',
    ring: 'rgba(34, 211, 238, 0.36)',
    kind3D: 'spring',
  },
  bien_etre_source: {
    activityType: 'bien_etre_source',
    emoji: '♨️',
    label: 'Source chaude',
    bg: 'rgba(13, 148, 136, 0.95)',
    ring: 'rgba(45, 212, 191, 0.38)',
    kind3D: 'spring',
  },
  escalade: {
    activityType: 'escalade',
    emoji: '🧗',
    label: 'Escalade',
    bg: 'rgba(180, 83, 9, 0.94)',
    ring: 'rgba(245, 158, 11, 0.36)',
    kind3D: 'summit',
  },
  via_ferrata: {
    activityType: 'via_ferrata',
    emoji: '🪜',
    label: 'Via Ferrata',
    bg: 'rgba(194, 65, 12, 0.94)',
    ring: 'rgba(251, 146, 60, 0.36)',
    kind3D: 'saddle',
  },
  kayak_paddle: {
    activityType: 'kayak_paddle',
    emoji: '🛶',
    label: 'Kayak & Pagaie',
    bg: 'rgba(3, 105, 161, 0.94)',
    ring: 'rgba(56, 189, 248, 0.34)',
    kind3D: 'pokedex_aqua',
  },
  surf_glisse: {
    activityType: 'surf_glisse',
    emoji: '🏄',
    label: 'Surf & Glisse',
    bg: 'rgba(14, 116, 144, 0.94)',
    ring: 'rgba(34, 211, 238, 0.36)',
    kind3D: 'water',
  },
  velo_spot: {
    activityType: 'velo_spot',
    emoji: '🚵',
    label: 'Spot Vélo',
    bg: 'rgba(5, 150, 105, 0.94)',
    ring: 'rgba(52, 211, 153, 0.36)',
    kind3D: 'bike_shop',
  },
  observation_faune: {
    activityType: 'observation_faune',
    emoji: '🦌',
    label: 'Faune & Flore',
    bg: 'rgba(21, 128, 61, 0.94)',
    ring: 'rgba(74, 222, 128, 0.36)',
    kind3D: 'pokedex_mammal',
  },
  gastronomie_locale: {
    activityType: 'gastronomie_locale',
    emoji: '🧀',
    label: 'Local & Terroir',
    bg: 'rgba(166, 94, 34, 0.94)',
    ring: 'rgba(217, 146, 62, 0.36)',
    kind3D: 'village',
  },
  artisanat_culture: {
    activityType: 'artisanat_culture',
    emoji: '🏛️',
    label: 'Culture',
    bg: 'rgba(109, 68, 168, 0.94)',
    ring: 'rgba(167, 139, 250, 0.36)',
    kind3D: 'carnet',
  },
  refuge_cabane: {
    activityType: 'refuge_cabane',
    emoji: '🛖',
    label: 'Refuge & Cabane',
    bg: 'rgba(146, 64, 14, 0.94)',
    ring: 'rgba(217, 119, 6, 0.36)',
    kind3D: 'wilderness_hut',
  },
  bivouac_spot: {
    activityType: 'bivouac_spot',
    emoji: '⛺',
    label: 'Bivouac',
    bg: 'rgba(23, 64, 44, 0.95)',
    ring: 'rgba(34, 97, 72, 0.38)',
    kind3D: 'bivouac',
  },
  insolite: {
    activityType: 'insolite',
    emoji: '✨',
    label: 'Pépite insolite',
    bg: 'rgba(34, 97, 72, 0.95)',
    ring: 'rgba(61, 154, 114, 0.38)',
    kind3D: 'saved_place',
  },
  autre: {
    activityType: 'autre',
    emoji: '📍',
    label: 'Activité',
    bg: 'rgba(34, 97, 72, 0.94)',
    ring: 'rgba(61, 154, 114, 0.36)',
    kind3D: 'saved_place',
  },
};

function normalizeSearchText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Infère le type d'activité découverte le plus pertinent depuis un titre ou un badge
 * (utile pour spécialiser les `activity_gem` générés par l'IA Compas au lieu d'un `✨` générique).
 */
export function inferDiscoveryActivityTypeFromText(
  title?: string | null,
  badge?: string | null,
): DiscoveryActivityTypeId {
  const hay = normalizeSearchText(`${title ?? ''} ${badge ?? ''}`);
  if (!hay.trim()) return 'insolite';

  if (/\b(source chaude|sources chaudes|thermes|thermal|onsen|sauna|bain chaud|bains chauds|hot spring|geotherm|lagoon|lagon bleu|reykjadalur)\b/.test(hay)) {
    return 'bien_etre_source';
  }
  if (/\b(cascade|chute d|waterfall|foss|gorge|gorges|canyon)\b/.test(hay)) {
    return 'cascade';
  }
  if (/\b(kayak|canoe|paddle|sup|rafting|pagaie|navigation|fjord en bateau|croisiere)\b/.test(hay)) {
    return 'kayak_paddle';
  }
  if (/\b(surf|kitesurf|windsurf|voile|plongee|snorkeling|apnee|ski|snowboard|glisse|raquettes)\b/.test(hay)) {
    return 'surf_glisse';
  }
  if (/\b(baignade|plage|crique|lagon|lac de baignade|piscine naturelle|swim)\b/.test(hay)) {
    return 'baignade';
  }
  if (/\b(via ferrata|ferrata)\b/.test(hay)) {
    return 'via_ferrata';
  }
  if (/\b(escalade|bloc|blocs|boulder|falaise|grimpe|alpinisme|glacier|crampons)\b/.test(hay)) {
    return 'escalade';
  }
  if (/\b(velo|vtt|gravel|cyclisme|bikepacking|piste cyclable|bike)\b/.test(hay)) {
    return 'velo_spot';
  }
  if (/\b(faune|flore|baleine|macareux|oiseau|ornitho|chamois|bouquetin|renard|ours|safari|observation|aurore|aurores|boreale|etoiles|astronomie|pokedex)\b/.test(hay)) {
    return 'observation_faune';
  }
  if (/\b(bivouac|camping|tente|nuit sous)\b/.test(hay)) {
    return 'bivouac_spot';
  }
  if (/\b(refuge|cabane|bergerie|buron|chalet|abri)\b/.test(hay)) {
    return 'refuge_cabane';
  }
  if (/\b(gastronomie|fromage|fromagerie|marche|producteur|brasserie|boulangerie|vignoble|degustation|ferme|table|restaurant|cafe|food|street food)\b/.test(hay)) {
    return 'gastronomie_locale';
  }
  if (/\b(musee|chateau|abbaye|eglise|temple|ruines|patrimoine|artisanat|atelier|histoire|culture|quartier historique|galerie|monument|village)\b/.test(hay)) {
    return 'artisanat_culture';
  }
  if (/\b(panorama|belvedere|sommet|cretes|crete|col |pic |point de vue|lever de soleil|coucher de soleil|viewpoint|crater|cratere|volcan|caldeira)\b/.test(hay)) {
    return 'panorama';
  }

  return 'insolite';
}

export function isDiscoveryActivityTypeId(value: string | null | undefined): value is DiscoveryActivityTypeId {
  if (!value) return false;
  return Object.prototype.hasOwnProperty.call(DISCOVERY_POI_VISUALS, value);
}

/**
 * Résout le visuel POI adéquat (icône, couleur, anneau, modèle 3D GLB)
 * à partir d'un `activityType` explicite ou, à défaut, du titre/badge.
 */
export function resolveDiscoveryPoiVisual(
  activityType?: string | null,
  title?: string | null,
  badge?: string | null,
): DiscoveryPoiVisual {
  const resolvedType = isDiscoveryActivityTypeId(activityType)
    ? activityType
    : inferDiscoveryActivityTypeFromText(title, badge);
  const base = DISCOVERY_POI_VISUALS[resolvedType];
  if (resolvedType === 'surf_glisse') {
    const hay = normalizeSearchText(`${title ?? ''} ${badge ?? ''}`);
    if (/\b(ski|snowboard|raquettes|neige|nordique|glacier|traîneau|traineau)\b/.test(hay)) {
      return {
        ...base,
        emoji: '⛷️',
        label: 'Ski & Neige',
        kind3D: 'summit',
      };
    }
  }
  return base;
}

/**
 * Construit un élément DOM bouton de marqueur MapLibre cohérent LKDV
 * pour afficher une activité découverte sur toute carte (ExploreWorldMap, CarnetMap, ClubMap, CampMap).
 */
export function createDiscoveryPoiMarkerElement(
  activity: Pick<DiscoveryActivity, 'id' | 'name' | 'activityType' | 'priceLabel' | 'score' | 'trustStatus'>,
  options?: {
    selected?: boolean;
    compact?: boolean;
    onClick?: () => void;
  },
): HTMLButtonElement {
  const visual = resolveDiscoveryPoiVisual(activity.activityType, activity.name);
  const compact = options?.compact ?? false;
  const selected = options?.selected ?? false;
  const size = compact ? 30 : 34;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'lkdv-disc-map-pin';
  btn.dataset.discoveryPinId = activity.id;
  btn.dataset.discoveryType = visual.activityType;
  btn.setAttribute(
    'aria-label',
    `${visual.label} · ${activity.name}${activity.priceLabel ? ` · ${activity.priceLabel}` : ''}`,
  );
  btn.title = `${visual.label} — ${activity.name} (${activity.priceLabel || 'Wiki LKDV'})`;

  Object.assign(btn.style, {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '9999px',
    border: '2px solid rgba(251, 250, 246, 0.98)',
    background: visual.bg,
    color: '#fbfaf6',
    fontSize: compact ? '14px' : '16px',
    lineHeight: '1',
    cursor: 'pointer',
    padding: '0',
    boxShadow: selected
      ? `0 0 0 5px ${visual.ring}, 0 6px 16px rgba(23, 43, 36, 0.34)`
      : `0 0 0 2px ${visual.ring}, 0 3px 10px rgba(23, 43, 36, 0.24)`,
    transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 160ms ease',
    transform: selected ? 'scale(1.14)' : 'scale(1)',
  });

  const emojiSpan = document.createElement('span');
  emojiSpan.setAttribute('aria-hidden', 'true');
  emojiSpan.textContent = visual.emoji;
  btn.appendChild(emojiSpan);

  if (activity.trustStatus === 'verifie_communaute') {
    const dot = document.createElement('span');
    dot.setAttribute('aria-hidden', 'true');
    Object.assign(dot.style, {
      position: 'absolute',
      right: '-2px',
      bottom: '-2px',
      width: '11px',
      height: '11px',
      borderRadius: '9999px',
      background: '#226148',
      border: '1.5px solid #fbfaf6',
      display: 'block',
    });
    btn.appendChild(dot);
  }

  if (options?.onClick) {
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      options.onClick?.();
    });
  }

  return btn;
}
