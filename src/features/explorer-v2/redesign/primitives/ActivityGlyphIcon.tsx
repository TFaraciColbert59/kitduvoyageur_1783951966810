'use client';

import React from 'react';

export interface ActivityGlyphIconProps {
  slugId: string;
  size?: number;
  className?: string;
}

/**
 * 88 icônes SVG vectorielles sur-mesure (style SF Symbols / Lucide, grille 24×24, stroke 1.75) —
 * une icône dédiée et reconnaissable pour chaque activité du catalogue LKDV.
 */
export function ActivityGlyphIcon({ slugId, size = 22, className }: ActivityGlyphIconProps) {
  const s = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true as const,
  };

  switch (slugId) {
    // ── 1. COURSE, TRAIL & ATHLÉTISME (7) ──────────────────────────────────
    case 'running':
      return (
        <svg {...s}>
          <circle cx="15" cy="4.5" r="1.8" />
          <path d="M10.5 11.5 13 8.5l3 2 2.5-1" />
          <path d="M13 8.5 10 14l4.5 2-1.5 4.5" />
          <path d="M10 14 6 16.5" />
        </svg>
      );
    case 'trail_running':
      return (
        <svg {...s}>
          <path d="M3 19 9 9l4 6 3-4 5 8Z" />
          <path d="M7.5 14.5 10 13l2 2" />
        </svg>
      );
    case 'ultra_trail':
      return (
        <svg {...s}>
          <path d="M17.5 4.5a3.5 3.5 0 0 0 3 5.2A4 4 0 1 1 17.5 4.5Z" />
          <path d="M3 19c2.5-5 5-5 7.5 0s5 5 7.5 0" />
          <path d="M5 13 9 8l3 4" />
        </svg>
      );
    case 'skyrunning_kv':
      return (
        <svg {...s}>
          <path d="M3 20 11 6l4 7 2-3 4 10" />
          <path d="M12 3v6M9.5 5.5 12 3l2.5 2.5" />
        </svg>
      );
    case 'course_orientation':
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="8.5" />
          <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
        </svg>
      );
    case 'track_athletics':
      return (
        <svg {...s}>
          <rect x="3" y="6" width="18" height="12" rx="6" />
          <rect x="6.5" y="9" width="11" height="6" rx="3" />
        </svg>
      );
    case 'cani_trail_run':
      return (
        <svg {...s}>
          <circle cx="7.5" cy="9.5" r="1.4" />
          <circle cx="11" cy="7.2" r="1.4" />
          <circle cx="15" cy="7.5" r="1.4" />
          <circle cx="17.5" cy="10.5" r="1.4" />
          <path d="M8.5 15.5c0-2 1.8-3.5 3.8-3.5s3.7 1.5 3.7 3.5c0 1.4-1.2 2.2-2.5 2-1-.2-1.5-.2-2.5 0-1.3.2-2.5-.6-2.5-2Z" />
        </svg>
      );

    // ── 2. RANDO, TREK & MARCHE (8) ────────────────────────────────────────
    case 'hiking':
      return (
        <svg {...s}>
          <path d="M6 19.5V10a6 6 0 0 1 12 0v9.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5Z" />
          <path d="M9 10h6M9 14h6M10 4V2.5h4V4" />
        </svg>
      );
    case 'trekking_bivouac':
      return (
        <svg {...s}>
          <path d="M3 19 12 5l9 14Z" />
          <path d="M12 5v14M9.5 19l2.5-5 2.5 5" />
        </svg>
      );
    case 'walking':
      return (
        <svg {...s}>
          <path d="M8 14c-1.5 0-2.5-1.5-2-4 .4-2 1.6-3.5 2.8-3.5S10.5 8 10 10.5C9.6 12.6 9 14 8 14Z" />
          <circle cx="8" cy="17.5" r="1.6" />
          <path d="M16 17c-1.5 0-2.5-1.5-2-4 .4-2 1.6-3.5 2.8-3.5s1.7 1.5 1.2 4c-.4 2.1-1 3.5-2 3.5Z" />
          <circle cx="16" cy="20" r="1.4" />
        </svg>
      );
    case 'nordic_walking':
      return (
        <svg {...s}>
          <path d="M6 20 11 4M18 20 13 4" />
          <path d="M4.5 16h3M16.5 16h3" />
        </svg>
      );
    case 'fastpacking':
      return (
        <svg {...s}>
          <path d="M6 19V9a5 5 0 0 1 10 0v10H6Z" />
          <path d="M12.5 8 10 13h3l-1.5 4" />
        </svg>
      );
    case 'pilgrimage':
      return (
        <svg {...s}>
          <path d="M12 19c-4.5 0-8-3-8-7.5C4 7.5 7.5 5 12 5s8 2.5 8 6.5c0 4.5-3.5 7.5-8 7.5Z" />
          <path d="M12 5v14M8.5 6l3.5 13M15.5 6 12 19M5.5 9.5 12 19M18.5 9.5 12 19" />
        </svg>
      );
    case 'cani_rando':
      return (
        <svg {...s}>
          <path d="M5 17v-5l2-3 2 2h6l2-2 2 3v5" />
          <path d="M8 17v3M16 17v3M10 13h.01M14 13h.01" />
        </svg>
      );
    case 'family_stroller_hike':
      return (
        <svg {...s}>
          <path d="M4 6h3l2.5 8h7.5l2-5H9" />
          <circle cx="10" cy="18" r="2" />
          <circle cx="16.5" cy="18" r="2" />
          <path d="M11 9a4 4 0 0 1 7.5 0" />
        </svg>
      );

    // ── 3. VÉLO, GRAVEL, VTT & MOBILITÉ (10) ───────────────────────────────
    case 'road_cycling':
      return (
        <svg {...s}>
          <circle cx="5.5" cy="16.5" r="3.5" />
          <circle cx="18.5" cy="16.5" r="3.5" />
          <path d="M5.5 16.5 10 9h5l3.5 7.5M10 9l2.5 7.5h-7M15 9l1-3h2.5a1.5 1.5 0 0 1 0 3" />
        </svg>
      );
    case 'gravel_cycling':
      return (
        <svg {...s}>
          <circle cx="6" cy="16" r="3.5" />
          <circle cx="18" cy="16" r="3.5" />
          <path d="M6 16 10.5 9.5h4.5L18 16M10.5 9.5 12 16" />
          <path d="M3 21h3M9 21h2M14 21h3M20 21h1" />
        </svg>
      );
    case 'mtb_xc_trail':
      return (
        <svg {...s}>
          <circle cx="6" cy="16.5" r="3.2" />
          <circle cx="18" cy="16.5" r="3.2" />
          <path d="M6 16.5 11 10l4 1.5 3 5M14 7.5h4M4 8l3.5-4 3 3.5" />
        </svg>
      );
    case 'mtb_enduro_dh':
      return (
        <svg {...s}>
          <path d="M4 13a8 8 0 1 1 16 0v3a2 2 0 0 1-2 2h-3l-2-3H8l-2 3H5a1 1 0 0 1-1-1v-4Z" />
          <path d="M9 12h6" />
        </svg>
      );
    case 'bikepacking_touring':
      return (
        <svg {...s}>
          <circle cx="6" cy="17" r="3" />
          <circle cx="18" cy="17" r="3" />
          <path d="M6 17 10 10h5l3 7" />
          <rect x="9.5" y="10" width="5" height="3.5" rx="1" />
          <path d="M4 10.5h3.5v3H4z" />
        </svg>
      );
    case 'bike_commute':
      return (
        <svg {...s}>
          <circle cx="6" cy="17" r="3" />
          <circle cx="18" cy="17" r="3" />
          <path d="M6 17 11 11h4.5L18 17M15.5 11V7.5h2.5" />
          <path d="M12 4c2 0 3.5 1.2 3.5 3-2 0-3.5-1.2-3.5-3Z" />
        </svg>
      );
    case 'ebike_road_trek':
      return (
        <svg {...s}>
          <circle cx="5.5" cy="17" r="3" />
          <circle cx="18.5" cy="17" r="3" />
          <path d="M5.5 17 9.5 10h5l4 7" />
          <path d="M13 5.5 10.5 10h3l-1.5 4" />
        </svg>
      );
    case 'emtb':
      return (
        <svg {...s}>
          <path d="M3 19 9.5 7l4 6.5 2.5-4L21 19Z" />
          <path d="M14.5 3.5 12 8h3l-2 4.5" />
        </svg>
      );
    case 'wheelchair_handbike':
      return (
        <svg {...s}>
          <circle cx="10.5" cy="15.5" r="4.5" />
          <circle cx="12" cy="5.5" r="1.5" />
          <path d="M11 9.5h4.5l2.5 5.5h2" />
        </svg>
      );
    case 'skate_roller_longboard':
      return (
        <svg {...s}>
          <path d="M3 13c2 1.5 16 1.5 18 0" />
          <circle cx="7.5" cy="16.8" r="1.7" />
          <circle cx="16.5" cy="16.8" r="1.7" />
        </svg>
      );

    // ── 4. ALPINISME, VERTICALITÉ & VOL LIBRE (11) ─────────────────────────
    case 'mountaineering':
      return (
        <svg {...s}>
          <path d="M12 4v16" />
          <path d="M6 7c2.5-2 7.5-2.5 12-1l-2.5 3.5" />
          <path d="M10 20h4" />
        </svg>
      );
    case 'rock_climbing_outdoor':
      return (
        <svg {...s}>
          <path d="M9 5a4 4 0 0 1 7.5 1.8l-1.5 9.5a4 4 0 0 1-7.8-.6l.8-5.5" />
          <path d="M15.5 9.5 14 14" />
        </svg>
      );
    case 'bouldering':
      return (
        <svg {...s}>
          <path d="M4 19 6 9l6-4 7 4 1 10Z" />
          <circle cx="10" cy="11" r="1" />
          <circle cx="14.5" cy="13.5" r="1" />
          <circle cx="11.5" cy="15.5" r="1" />
        </svg>
      );
    case 'via_ferrata':
      return (
        <svg {...s}>
          <path d="M7 4v16M17 4v16M7 8h10M7 12h10M7 16h10" />
        </svg>
      );
    case 'ice_climbing':
      return (
        <svg {...s}>
          <path d="M6 19 13 6M18 19 11 6" />
          <path d="M9.5 6.5 15 4.5M14.5 6.5 9 4.5" />
        </svg>
      );
    case 'indoor_climbing':
      return (
        <svg {...s}>
          <rect x="4" y="4" width="16" height="16" rx="2.5" />
          <circle cx="9" cy="9" r="1.3" />
          <circle cx="15" cy="11" r="1.3" />
          <circle cx="10.5" cy="15.5" r="1.3" />
        </svg>
      );
    case 'canyoning':
      return (
        <svg {...s}>
          <path d="M6 4v15M18 4v15" />
          <path d="M10 5c1 2.5 1 4.5 0 7s-1 4.5 0 7M14 5c1 2.5 1 4.5 0 7s-1 4.5 0 7" />
        </svg>
      );
    case 'speleologie':
      return (
        <svg {...s}>
          <path d="M4 19a8 8 0 0 1 16 0" />
          <circle cx="12" cy="13" r="2.2" />
          <path d="M12 8.5V7M8.5 10l-1-1M15.5 10l1-1" />
        </svg>
      );
    case 'paragliding_hike_fly':
      return (
        <svg {...s}>
          <path d="M3 11c2.5-5 15.5-5 18 0-3-1.5-15-1.5-18 0Z" />
          <path d="M5 11 12 19M19 11 12 19M10 10.2 12 19M14 10.2 12 19" />
        </svg>
      );
    case 'hang_gliding_sailplane':
      return (
        <svg {...s}>
          <path d="M2 14 12 5l10 9-10-3-10 3Z" />
          <path d="M12 11v7" />
        </svg>
      );
    case 'skydiving_wingsuit':
      return (
        <svg {...s}>
          <circle cx="12" cy="5.5" r="1.6" />
          <path d="M4 10 12 8l8 2-4 5 2 5-6-3-6 3 2-5-4-5Z" />
        </svg>
      );

    // ── 5. NEIGE & GRAND FROID (8) ─────────────────────────────────────────
    case 'ski_touring':
      return (
        <svg {...s}>
          <path d="M4 19 20 8" />
          <path d="M4 14 16 6" />
          <path d="M16 6c1.5-1 3-.5 3.5.5" />
          <path d="M6 19.5h12" />
        </svg>
      );
    case 'splitboard':
      return (
        <svg {...s}>
          <rect x="6.5" y="3.5" width="4.5" height="17" rx="2.2" />
          <rect x="13" y="3.5" width="4.5" height="17" rx="2.2" />
        </svg>
      );
    case 'alpine_ski':
      return (
        <svg {...s}>
          <path d="M5 5 17 19M9 5l10 12" />
          <path d="M17 19c1 .8 2 .5 2.5-.5" />
          <path d="M4 19h7" />
        </svg>
      );
    case 'snowboard':
      return (
        <svg {...s}>
          <rect x="8.5" y="3" width="7" height="18" rx="3.5" transform="rotate(28 12 12)" />
          <path d="M10 10l4 2M9 14l4 2" />
        </svg>
      );
    case 'nordic_ski':
      return (
        <svg {...s}>
          <path d="M3 16h15c1.5 0 2.5-.8 3-2" />
          <path d="M3 19.5h15c1.5 0 2.5-.8 3-2" />
          <path d="M9 13 13 5" />
        </svg>
      );
    case 'snowshoeing':
      return (
        <svg {...s}>
          <ellipse cx="9" cy="11.5" rx="3.5" ry="6.5" />
          <path d="M9 18v3M6 11.5h6M16.5 7.5v13M14.5 17.5h4" />
        </svg>
      );
    case 'snowkite_speedriding':
      return (
        <svg {...s}>
          <path d="M5 9c2.5-4 11.5-4 14 0-3-1-11-1-14 0Z" />
          <path d="M7 9 11 17M17 9 11 17" />
          <path d="M5 20 19 16" />
        </svg>
      );
    case 'polar_pulka_mushing':
      return (
        <svg {...s}>
          <path d="M4 16h13c2 0 3.5-1.2 4-3" />
          <path d="M6 16v-5h9l2 5" />
          <path d="M4 19h16" />
        </svg>
      );

    // ── 6. NATATION, PLONGÉE & AQUATIQUE (6) ───────────────────────────────
    case 'swim_pool':
      return (
        <svg {...s}>
          <circle cx="15.5" cy="7.5" r="1.7" />
          <path d="M5 13c2-2 4-2 6 0s4 2 6 0 2-1 2-1" />
          <path d="M3 17.5c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" />
          <path d="M8.5 11.5 12 9l2.5 2" />
        </svg>
      );
    case 'swim_open_water':
      return (
        <svg {...s}>
          <circle cx="17.5" cy="8" r="2.5" />
          <path d="M15 9.5 11 13" />
          <path d="M3 16c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0" />
          <path d="M3 19.5c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" />
        </svg>
      );
    case 'ice_cold_swimming':
      return (
        <svg {...s}>
          <path d="M12 4v8M8.5 6l7 4M15.5 6l-7 4" />
          <path d="M3 17c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0" />
        </svg>
      );
    case 'wild_swimming_hot_springs':
      return (
        <svg {...s}>
          <path d="M8 10c0-1.8 1.5-2.2 1.5-4M12 10c0-1.8 1.5-2.2 1.5-4M16 10c0-1.8 1.5-2.2 1.5-4" />
          <path d="M3 15.5c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0" />
          <path d="M4 19c2-1.2 4-1.2 6 0s4 1.2 6 0 3.5-1.2 4 0" />
        </svg>
      );
    case 'scuba_diving':
      return (
        <svg {...s}>
          <rect x="4" y="8" width="16" height="7" rx="3.5" />
          <path d="M10 15l2-2.5L14 15" />
          <circle cx="8.5" cy="11.5" r="1" />
          <circle cx="15.5" cy="11.5" r="1" />
          <path d="M12 18.5v2" />
        </svg>
      );
    case 'freediving_snorkeling_spear':
      return (
        <svg {...s}>
          <rect x="4" y="10" width="12" height="5.5" rx="2.7" />
          <path d="M16 13h2.5a1.5 1.5 0 0 0 1.5-1.5V5" />
          <path d="M8 18.5c2-1 4 1 6 0" />
        </svg>
      );

    // ── 7. NAUTIQUE, VENT, SURF & GLISSE (14) ──────────────────────────────
    case 'surf_shortboard_longboard':
      return (
        <svg {...s}>
          <path d="M18 4c-5 1-10 6-12 14 5-1 10-6 12-14Z" />
          <path d="M6 18 18 4" />
        </svg>
      );
    case 'bodyboard_bodysurf':
      return (
        <svg {...s}>
          <path d="M4 17c1-7 6-11 11-11 2.5 0 4 1.5 4 3.5 0 2-1.5 3-3 3-2 0-3-1.5-2-3.5" />
          <path d="M3 19.5c3-1.5 6-1.5 9 0s6 1.5 9 0" />
        </svg>
      );
    case 'surf_foil_downwind':
      return (
        <svg {...s}>
          <path d="M4 10h16" />
          <path d="M12 10v8M8 18h8" />
          <path d="M3 14.5c2-1 4 1 6 0s4 1 6 0 4 1 6 0" />
        </svg>
      );
    case 'kitesurf':
      return (
        <svg {...s}>
          <path d="M6 8c3-4 9-4 12 0-2.5-1.2-9.5-1.2-12 0Z" />
          <path d="M7.5 8 11 17M16.5 8 11 17" />
          <path d="M6 19.5h12" />
        </svg>
      );
    case 'wingfoil':
      return (
        <svg {...s}>
          <path d="M5 10 12 4l7 6-7 2-7-2Z" />
          <path d="M12 12v6M9 18h6" />
        </svg>
      );
    case 'windsurf':
      return (
        <svg {...s}>
          <path d="M9 4c5 2 8 7 8 12H9V4Z" />
          <path d="M4 18.5h16" />
        </svg>
      );
    case 'sailing':
      return (
        <svg {...s}>
          <path d="M12 4v11M12 4l6 11h-6M12 6l-5 9h5" />
          <path d="M4 17h16l-2 3H6l-2-3Z" />
        </svg>
      );
    case 'land_sand_yachting':
      return (
        <svg {...s}>
          <path d="M11 4 17 14h-6V4Z" />
          <path d="M6 16h12" />
          <circle cx="7" cy="18" r="2" />
          <circle cx="17" cy="18" r="2" />
        </svg>
      );
    case 'kayak_sea_lake':
      return (
        <svg {...s}>
          <path d="M3 14c4-3 14-3 18 0-4 3-14 3-18 0Z" />
          <path d="M7 7 17 19" />
        </svg>
      );
    case 'kayak_whitewater':
      return (
        <svg {...s}>
          <path d="M4 12c4-2.5 12-2.5 16 0-4 2.5-12 2.5-16 0Z" />
          <path d="M3 17.5c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" />
          <path d="M9 6 15 16" />
        </svg>
      );
    case 'stand_up_paddle':
      return (
        <svg {...s}>
          <path d="M4 17h16c-1.5 2-14.5 2-16 0Z" />
          <circle cx="11.5" cy="6.5" r="1.5" />
          <path d="M11.5 8.5v7M15.5 7v11.5" />
        </svg>
      );
    case 'packraft':
      return (
        <svg {...s}>
          <rect x="4" y="9" width="16" height="8" rx="4" />
          <rect x="7.5" y="11.5" width="9" height="3" rx="1.5" />
          <path d="M8 6 16 19" />
        </svg>
      );
    case 'canoe_bivouac':
      return (
        <svg {...s}>
          <path d="M3 13c2 5 16 5 18 0-3 1.5-15 1.5-18 0Z" />
          <path d="M12 6v10M10.5 16h3" />
        </svg>
      );
    case 'rowing_outdoor':
      return (
        <svg {...s}>
          <path d="M3 13h18" />
          <path d="M9 7 15 19M15 7 9 19" />
        </svg>
      );

    // ── 8. OVERLAND, VANLIFE, MOTO & ÉQUESTRE (5) ──────────────────────────
    case 'vanlife_camper':
      return (
        <svg {...s}>
          <path d="M3 15V9a2 2 0 0 1 2-2h10l4 4v4h-2" />
          <path d="M7 15h8M11 7v4h6" />
          <circle cx="6.5" cy="16.5" r="2" />
          <circle cx="16.5" cy="16.5" r="2" />
        </svg>
      );
    case 'overlanding_4x4':
      return (
        <svg {...s}>
          <path d="M3 14v-3l2-4h10l3 4h3v3h-2" />
          <path d="M6 5h8M8 14h8" />
          <circle cx="6.5" cy="16.5" r="2.3" />
          <circle cx="17.5" cy="16.5" r="2.3" />
        </svg>
      );
    case 'moto_trail_adv':
      return (
        <svg {...s}>
          <circle cx="6" cy="16.5" r="3" />
          <circle cx="18" cy="16.5" r="3" />
          <path d="M6 16.5 10 11h4l4 5.5M14 11l1.5-3.5H18" />
        </svg>
      );
    case 'roadtrip_scenic':
      return (
        <svg {...s}>
          <path d="M6 20 10 4M18 20 14 4" />
          <path d="M12 6v3M12 12v3M12 18v2" />
        </svg>
      );
    case 'equestrian_trail':
      return (
        <svg {...s}>
          <path d="M7 18a7 7 0 1 1 10 0" />
          <path d="M9.5 18a4.5 4.5 0 1 1 5 0" />
          <path d="M7 18h2.5M14.5 18H17" />
        </svg>
      );

    // ── 9. NATURE, SCIENCE, PHOTO & DRONE (7) ──────────────────────────────
    case 'astrophotography_stargazing':
      return (
        <svg {...s}>
          <path d="M15.5 4.5A6.5 6.5 0 1 0 19.5 15a5.5 5.5 0 0 1-4-10.5Z" />
          <path d="M17 5v3M15.5 6.5h3" />
        </svg>
      );
    case 'landscape_golden_photo':
      return (
        <svg {...s}>
          <rect x="3.5" y="7" width="17" height="12" rx="2.5" />
          <path d="M8.5 7 10 4.5h4L15.5 7" />
          <circle cx="12" cy="13" r="3" />
        </svg>
      );
    case 'wildlife_birdwatching':
      return (
        <svg {...s}>
          <circle cx="7.5" cy="15.5" r="3.2" />
          <circle cx="16.5" cy="15.5" r="3.2" />
          <path d="M6 12.5 8 6h2.5v6.5M18 12.5 16 6h-2.5v6.5M10.5 11h3" />
        </svg>
      );
    case 'foraging_mycology':
      return (
        <svg {...s}>
          <path d="M4.5 13a7.5 7.5 0 0 1 15 0H4.5Z" />
          <path d="M9.5 13v5a2.5 2.5 0 0 0 5 0v-5" />
        </svg>
      );
    case 'angling_fishing':
      return (
        <svg {...s}>
          <path d="M14 4v11a4 4 0 0 1-8 0v-1.5l2 2" />
          <circle cx="14" cy="5.5" r="1.5" />
        </svg>
      );
    case 'bushcraft_survival':
      return (
        <svg {...s}>
          <path d="M12 4c3 3 5 6 5 9a5 5 0 1 1-10 0c0-1.8.8-3.5 2-5 .5 1.8 1.8 2 2.5 1.2.8-.9.5-3.2.5-5.2Z" />
          <path d="M6 20h12" />
        </svg>
      );
    case 'fpv_drone_outdoor':
      return (
        <svg {...s}>
          <circle cx="6" cy="7" r="2.2" />
          <circle cx="18" cy="7" r="2.2" />
          <circle cx="6" cy="17" r="2.2" />
          <circle cx="18" cy="17" r="2.2" />
          <path d="M7.5 8.5 16.5 15.5M16.5 8.5 7.5 15.5" />
          <rect x="10" y="10" width="4" height="4" rx="1" />
        </svg>
      );

    // ── 10. SALLE, FORCE & CARDIO INTÉRIEUR (5) ────────────────────────────
    case 'treadmill_running':
      return (
        <svg {...s}>
          <path d="M4 18h14l2-4H7l-3 4Z" />
          <path d="M17 14 19 6h-3" />
        </svg>
      );
    case 'indoor_cycling':
      return (
        <svg {...s}>
          <circle cx="8" cy="15.5" r="3.5" />
          <path d="M8 15.5 13 9h4M15 9l1 6.5M5 19.5h14" />
        </svg>
      );
    case 'indoor_rowing':
      return (
        <svg {...s}>
          <circle cx="6.5" cy="15" r="2.5" />
          <path d="M9 15h11M14 15v-3.5M19 15v3.5" />
        </svg>
      );
    case 'strength_weights':
      return (
        <svg {...s}>
          <path d="M6.5 8v8M17.5 8v8M4 9.5v5M20 9.5v5M6.5 12h11" />
        </svg>
      );
    case 'hiit_cardio':
      return (
        <svg {...s}>
          <circle cx="12" cy="13" r="7" />
          <path d="M9.5 3.5h5M12 6v-2.5M12.5 9.5 10.5 13h3l-1.5 3.5" />
        </svg>
      );

    // ── 11. SANTÉ, RÉÉDUCATION & BIEN-ÊTRE (5) ─────────────────────────────
    case 'yoga_pilates':
      return (
        <svg {...s}>
          <circle cx="12" cy="6" r="1.8" />
          <path d="M12 9.5v5M7 12l5 1 5-1M6 18.5c2-1.5 4-2 6-2s4 .5 6 2" />
        </svg>
      );
    case 'rehab_physio_mobility':
      return (
        <svg {...s}>
          <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z" />
          <path d="M9.5 11.5h5M12 9v5" />
        </svg>
      );
    case 'rehab_physio_walk':
      return (
        <svg {...s}>
          <path d="M4 12h3.5l2-4 3 8 2-4H20" />
        </svg>
      );
    case 'visually_impaired_guiding':
      return (
        <svg {...s}>
          <circle cx="10" cy="12" r="2.2" />
          <path d="M14.5 8.5a5 5 0 0 1 0 7M17.5 6a8.5 8.5 0 0 1 0 12" />
        </svg>
      );
    case 'senior_gentle_longevity':
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4" />
        </svg>
      );

    // ── 12. MULTISPORT & IMPORT (2) ────────────────────────────────────────
    case 'multisport_enchainement':
      return (
        <svg {...s}>
          <path d="M17 6H9a4 4 0 0 0 0 8h6a4 4 0 0 1 0 8H7" />
          <path d="M14.5 3.5 17 6l-2.5 2.5M9.5 19.5 7 22l2.5-2.5" />
        </svg>
      );
    case 'manual_generic_import':
      return (
        <svg {...s}>
          <path d="M12 15V4M8.5 7.5 12 4l3.5 3.5" />
          <path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" />
        </svg>
      );

    default:
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="8" />
          <polygon points="15 9 13 13 9 15 11 11 15 9" />
        </svg>
      );
  }
}
