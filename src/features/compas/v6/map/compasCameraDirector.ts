import { LngLatBounds, type Map as MapLibreMap, type PaddingOptions } from 'maplibre-gl';

export type CompasSheetDetent = 'closed' | 'peek' | 'half' | 'full';

/** 3 niveaux de dézoom cinématiques réglables au scroll : Très rapproché, Rapproché, Éloigné (Vue globale). */
export type CompasZoomTier = 'very_close' | 'close' | 'far';

export const COMPAS_ZOOM_TIER_ORDER: readonly CompasZoomTier[] = ['very_close', 'close', 'far'] as const;

export const COMPAS_ZOOM_TIER_META: Record<
  CompasZoomTier,
  {
    readonly label: string;
    readonly badge: string;
    readonly zoomDelta: number;
    readonly pitchBias: number;
    readonly durationMs: number;
  }
> = {
  very_close: {
    label: 'Très rapproché',
    badge: 'Zoom · Très rapproché',
    zoomDelta: 2.3,
    pitchBias: 48,
    durationMs: 900,
  },
  close: {
    label: 'Rapproché',
    badge: 'Zoom · Rapproché',
    zoomDelta: 1.15,
    pitchBias: 32,
    durationMs: 860,
  },
  far: {
    label: 'Vue globale',
    badge: 'Zoom · Vue globale',
    zoomDelta: 0,
    pitchBias: 14,
    durationMs: 920,
  },
};

/**
 * Courbe physique réaliste (inertie douce au démarrage + atterrissage amorti type gimbal / drone cinéma).
 * Garantit f(0) = 0, f(1) = 1 et dérivée nulle aux bornes (aucun à-coup mécanique).
 */
export function easeRealisticGimbal(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  // S-curve asymétrique : accélération progressive (0..0.28) puis longue décélération douce (0.28..1)
  if (x < 0.28) {
    const u = x / 0.28;
    return 0.22 * u * u * (3 - 2 * u);
  }
  const u = (x - 0.28) / 0.72;
  // Amortissement exponentiel doux normalisé
  const decel = 1 - Math.pow(1 - u, 3.4);
  return 0.22 + 0.78 * decel;
}

export type CompasCameraMoveKind =
  | 'overview_sweep'
  | 'stage_focus'
  | 'corridor_glide'
  | 'moment_dive'
  | 'hub_orbit'
  | 'tactical_topdown';

export interface CameraHudCue {
  readonly kind: CompasCameraMoveKind;
  readonly badge: string;
  readonly title: string;
  readonly subtitle?: string;
}

export interface CameraCoord {
  readonly lat: number;
  readonly lon: number;
}

export interface AdaptiveOverviewCameraResult {
  zoom: number;
  pitch: number;
  bearing: number;
  isGlobeScale: boolean;
  scaleBadge: string;
}

/**
 * Calcul uniforme des 3 niveaux de zoom en mode Compas :
 * - Tous les zooms partent STRICTEMENT du `fitZoom` exact du parcours complet (`cameraForBounds`).
 * - Les 3 paliers sont TOUJOURS identiques, adaptés uniquement à la taille du parcours complet :
 *   - `far`        = `fitZoom + 0.0` (parcours complet 100 % cadré)
 *   - `close`      = `fitZoom + 1.6`
 *   - `very_close` = `fitZoom + 3.2`
 */
export function computeAdaptiveOverviewCamera(params: {
  spanKm: number;
  boundsCamZoom: number | null | undefined;
  zoomTier: CompasZoomTier;
  detent: CompasSheetDetent;
  axisBearing?: number;
  tacticalTopdown?: boolean;
}): AdaptiveOverviewCameraResult {
  const { spanKm, boundsCamZoom, zoomTier, tacticalTopdown = false } = params;
  const hasCamZoom = typeof boundsCamZoom === 'number' && Number.isFinite(boundsCamZoom);
  const isGlobeScale = spanKm > 3500;
  const isContinental = spanKm > 1200 && spanKm <= 3500;

  // Fallback pur proportionnel à `spanKm` si MapLibre n'a pas encore de taille canvas
  const fallbackFitZoom =
    isGlobeScale
      ? 1.45
      : isContinental
        ? 3.8
        : spanKm < 5
          ? 13.2
          : spanKm < 15
            ? 11.8
            : spanKm < 45
              ? 10.4
              : spanKm < 140
                ? 9.0
                : spanKm < 400
                  ? 7.5
                  : 6.0;

  // `fitZoom` exact du parcours complet (zéro plancher arbitraire 4.6, zéro dépassement +0.72)
  const rawFitZoom = hasCamZoom ? boundsCamZoom : fallbackFitZoom;
  const fitZoom = isGlobeScale
    ? Math.max(1.1, Math.min(2.35, rawFitZoom))
    : Math.max(1.4, Math.min(14.8, rawFitZoom));

  const tierDelta = COMPAS_ZOOM_TIER_META[zoomTier].zoomDelta;
  const maxZoomCap = isGlobeScale ? 6.0 : 17.0;
  const zoom = Math.max(1.1, Math.min(maxZoomCap, fitZoom + tierDelta));

  const pitch = isGlobeScale
    ? 0
    : tacticalTopdown
      ? zoomTier === 'very_close'
        ? 22
        : 8
      : isContinental
        ? zoomTier === 'far'
          ? 8
          : zoomTier === 'close'
            ? 20
            : 32
        : COMPAS_ZOOM_TIER_META[zoomTier].pitchBias;

  return {
    zoom: Number(zoom.toFixed(2)),
    pitch,
    bearing: 0,
    isGlobeScale,
    scaleBadge: isGlobeScale
      ? 'Globe Monde'
      : isContinental
        ? 'Vue continentale'
        : COMPAS_ZOOM_TIER_META[zoomTier].label,
  };
}

/**
 * Calcul Mercator pur (indépendant du pitch courant de MapLibre) du zoom idéal
 * pour que toute la boîte `[minLon..maxLon, minLat..maxLat]` remplisse proprement
 * la fenêtre carte visible au-dessus du drawer, sans dézoom excessif.
 */
export function computeMercatorFitZoom(params: {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
  viewportWidthPx: number;
  viewportHeightPx: number;
}): number {
  const { minLon, maxLon, minLat, maxLat, viewportWidthPx, viewportHeightPx } = params;
  const w = Math.max(140, viewportWidthPx);
  const h = Math.max(140, viewportHeightPx);
  const dLon = Math.max(0.002, Math.abs(maxLon - minLon));

  const mercY = (latDeg: number) => {
    const clamped = Math.max(-85, Math.min(85, latDeg));
    const sin = Math.sin((clamped * Math.PI) / 180);
    return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
  };
  const dMercY = Math.max(0.00001, Math.abs(mercY(minLat) - mercY(maxLat)));
  const dMercX = dLon / 360;

  // MapLibre utilise des tuiles 512 px à zoom 0
  const zoomX = Math.log2(w / (512 * dMercX));
  const zoomY = Math.log2(h / (512 * dMercY));
  return Math.min(zoomX, zoomY);
}

/**
 * Calcule le `fitZoom` exact du parcours complet pour une instance MapLibre + padding donnés,
 * afin que tous les mouvements (Vue globale, Focus étape, Moment POI, Orbite) partagent
 * exactement les MÊMES 3 paliers de zoom adaptés à la taille du parcours complet.
 */
function measureFullRouteFit(
  map: MapLibreMap,
  routeCoords: readonly [number, number][] | undefined,
  padding: PaddingOptions
): { fitZoom: number; spanKm: number; bounds: LngLatBounds | null } {
  const valid = (routeCoords ?? []).filter(
    (c) => Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1])
  );
  if (valid.length < 2) {
    return { fitZoom: 11.4, spanKm: 20, bounds: null };
  }
  const bounds = new LngLatBounds();
  for (const c of valid) bounds.extend(c);

  const sw = bounds.getSouthWest();
  const ne = bounds.getNorthEast();
  const midLat = ((sw.lat + ne.lat) / 2) * (Math.PI / 180);
  const spanKm = Math.hypot(
    Math.abs(ne.lat - sw.lat) * 111.32,
    Math.abs(ne.lng - sw.lng) * 111.32 * Math.max(0.2, Math.cos(midLat))
  );

  const container = map.getContainer();
  const totalW = container.clientWidth || 390;
  const totalH = container.clientHeight || 844;
  const padTop = spanKm > 3500 ? 44 : Math.max(58, padding.top ?? 68);
  const padBottom =
    spanKm > 3500
      ? Math.max(40, Math.round((padding.bottom ?? 160) * 0.65))
      : Math.max(24, padding.bottom ?? 160);
  const visibleW = Math.max(160, totalW - 64);
  const visibleH = Math.max(160, totalH - padTop - padBottom - 24);

  const mercatorZoom = computeMercatorFitZoom({
    minLon: sw.lng,
    maxLon: ne.lng,
    minLat: sw.lat,
    maxLat: ne.lat,
    viewportWidthPx: visibleW,
    viewportHeightPx: visibleH,
  });

  const base = computeAdaptiveOverviewCamera({
    spanKm,
    boundsCamZoom: mercatorZoom,
    zoomTier: 'far',
    detent: 'peek',
  });
  return { fitZoom: base.zoom, spanKm, bounds };
}

/**
 * Calcule le padding absolu exact (en px) pour que le sujet ciblé tombe
 * PILE au centre optique de la fenêtre carte visible au-dessus du drawer.
 * Empêche toute accumulation de padding MapLibre et tout dépassement canvas.
 */
export function computeDrawerCameraPadding(
  containerHeightPx: number,
  detent: CompasSheetDetent,
  hasTopTooltip = false,
  sheetHeightRatio?: number
): PaddingOptions {
  const h = Math.max(260, containerHeightPx || 600);
  // Ratio réel de hauteur occupée par le bottom sheet sur le conteneur carte (modulaire continu)
  const fallbackRatio =
    detent === 'closed'
      ? 0.04
      : detent === 'peek'
        ? 0.36
        : detent === 'half'
          ? 0.56
          : 0.72;
  const coveredRatio =
    typeof sheetHeightRatio === 'number' && Number.isFinite(sheetHeightRatio)
      ? Math.max(0.04, Math.min(0.86, sheetHeightRatio))
      : fallbackRatio;

  const topBase = hasTopTooltip ? 236 : 68;
  const rawBottom = Math.round(h * coveredRatio) + (coveredRatio <= 0.06 ? 12 : 20);
  // Garantie MapLibre : top + bottom ne doit jamais dépasser h - 110 px
  const maxBottom = Math.max(32, h - topBase - 110);
  const bottom = Math.min(rawBottom, maxBottom);

  return {
    top: topBase,
    bottom,
    left: 34,
    right: 34,
  };
}

/** Cap géodésique (en degrés -180..180) entre deux points pour orienter la caméra dans le sens du voyage. */
export function computeDirectionalBearing(from: CameraCoord, to: CameraCoord): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLon = toRad(to.lon - from.lon);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const brng = (toDeg(Math.atan2(y, x)) + 360) % 360;
  return brng > 180 ? brng - 360 : brng;
}

/**
 * Contrôleur cinématique de caméra 3D pour Compas V6 :
 * gère les 6 mouvements chorégraphiés + micro-orbite drone annulable proprement.
 */
export class CompasCameraDirector {
  private orbitRafId: number | null = null;
  private moveSeq = 0;
  private pendingMoveEnd: { map: MapLibreMap; fn: () => void } | null = null;
  private prefersReducedMotion: boolean;

  constructor() {
    this.prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  public stopOrbit(mapToStop?: MapLibreMap) {
    this.moveSeq += 1;
    if (this.orbitRafId != null) {
      cancelAnimationFrame(this.orbitRafId);
      this.orbitRafId = null;
    }
    if (this.pendingMoveEnd) {
      try {
        this.pendingMoveEnd.map.off('moveend', this.pendingMoveEnd.fn);
      } catch {
        /* ignore */
      }
      this.pendingMoveEnd = null;
    }
    if (mapToStop) {
      try {
        mapToStop.stop();
      } catch {
        /* ignore */
      }
    }
  }

  public dispose() {
    this.stopOrbit();
  }

  private startGentleOrbit(
    map: MapLibreMap,
    center: [number, number],
    baseBearing: number,
    pitch: number,
    zoom: number,
    padding: PaddingOptions,
    amplitudeDeg = 10,
    periodMs = 11_000
  ) {
    if (this.prefersReducedMotion) return;
    const seq = this.moveSeq;

    const onMoveEnd = () => {
      if (this.pendingMoveEnd?.fn === onMoveEnd) {
        this.pendingMoveEnd = null;
      }
      if (seq !== this.moveSeq) return;

      const startTime = performance.now();
      const step = (now: number) => {
        if (seq !== this.moveSeq) {
          this.orbitRafId = null;
          return;
        }
        const elapsed = now - startTime;
        if (elapsed > periodMs) {
          this.orbitRafId = null;
          return;
        }
        // Oscillation sinusoïdale douce (départ vitesse 0 -> pic -> retour doux)
        const angle = baseBearing + Math.sin((elapsed / periodMs) * Math.PI * 2) * amplitudeDeg;
        try {
          map.jumpTo({
            center,
            zoom,
            pitch,
            bearing: angle,
            padding,
          });
        } catch {
          this.orbitRafId = null;
          return;
        }
        this.orbitRafId = requestAnimationFrame(step);
      };

      this.orbitRafId = requestAnimationFrame(step);
    };

    this.pendingMoveEnd = { map, fn: onMoveEnd };
    map.once('moveend', onMoveEnd);
  }

  /** 1. Vue globale respirante (Synthèse ou niveau Éloigné) adaptée exactement à la taille du voyage. */
  public playOverviewSweep(
    map: MapLibreMap,
    routeCoords: readonly [number, number][],
    detent: CompasSheetDetent,
    sheetHeightRatio?: number,
    zoomTier: CompasZoomTier = 'far',
    customBadge?: string
  ): CameraHudCue {
    this.stopOrbit(map);
    const h = map.getContainer().clientHeight || 600;
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);
    const tierMeta = COMPAS_ZOOM_TIER_META[zoomTier];

    const validCoords = routeCoords.filter(
      (c) => Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1])
    );

    if (validCoords.length >= 2) {
      const { fitZoom, spanKm, bounds } = measureFullRouteFit(map, validCoords, padding);
      const adaptive = computeAdaptiveOverviewCamera({
        spanKm,
        boundsCamZoom: fitZoom,
        zoomTier,
        detent,
      });

      const center = bounds ? bounds.getCenter() : validCoords[0];

      map.flyTo({
        center,
        zoom: adaptive.zoom,
        pitch: adaptive.pitch,
        bearing: adaptive.bearing,
        padding: adaptive.isGlobeScale
          ? { top: 44, bottom: Math.max(40, Math.round((padding.bottom ?? 160) * 0.65)), left: 14, right: 14 }
          : padding,
        curve: adaptive.isGlobeScale ? 1.15 : 1.32,
        duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs,
        easing: easeRealisticGimbal,
        essential: true,
      });
      return {
        kind: 'overview_sweep',
        badge: customBadge ?? (zoomTier === 'far' ? adaptive.scaleBadge : tierMeta.badge),
        title: adaptive.isGlobeScale ? 'Tour du monde · Vue Globe' : 'Itinéraire complet',
      };
    } else if (validCoords.length === 1) {
      const adaptive = computeAdaptiveOverviewCamera({
        spanKm: 20,
        boundsCamZoom: 11.4,
        zoomTier,
        detent,
      });
      map.flyTo({
        center: validCoords[0],
        zoom: adaptive.zoom,
        pitch: adaptive.pitch,
        bearing: 0,
        padding,
        duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs,
        easing: easeRealisticGimbal,
        essential: true,
      });
    }
    return {
      kind: 'overview_sweep',
      badge: customBadge ?? (zoomTier === 'far' ? 'Vue globale' : tierMeta.badge),
      title: 'Itinéraire complet',
    };
  }

  /** 2. Focus cinématique sur une étape J1..Jn, orienté vers l'étape suivante + micro-orbite réaliste. */
  public playStageFocus(
    map: MapLibreMap,
    stage: CameraCoord & { day: number; title: string },
    nextStage: CameraCoord | null,
    detent: CompasSheetDetent,
    sheetHeightRatio?: number,
    zoomTier: CompasZoomTier = 'close',
    routeCoords?: readonly [number, number][]
  ): CameraHudCue {
    if (zoomTier === 'far' && routeCoords && routeCoords.length >= 2) {
      return this.playOverviewSweep(map, routeCoords, detent, sheetHeightRatio, 'far', `Vue globale · J${stage.day}`);
    }
    this.stopOrbit(map);
    const h = map.getContainer().clientHeight || 600;
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);
    const tierMeta = COMPAS_ZOOM_TIER_META[zoomTier];
    const { fitZoom, spanKm } = measureFullRouteFit(map, routeCoords, padding);
    const adaptive = computeAdaptiveOverviewCamera({
      spanKm,
      boundsCamZoom: fitZoom,
      zoomTier,
      detent,
    });
    const bearing = nextStage && !adaptive.isGlobeScale ? computeDirectionalBearing(stage, nextStage) * 0.25 : 0;

    map.flyTo({
      center: [stage.lon, stage.lat],
      zoom: adaptive.zoom,
      pitch: adaptive.pitch,
      bearing,
      padding,
      curve: 1.32,
      duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs,
      easing: easeRealisticGimbal,
      essential: true,
    });

    return {
      kind: 'stage_focus',
      badge: `Focus J${stage.day} · ${tierMeta.label}`,
      title: stage.title,
    };
  }

  /** 3. Glissé directionnel le long d'un tronçon J(k) -> J(k+1). */
  public playCorridorGlide(
    map: MapLibreMap,
    from: CameraCoord,
    to: CameraCoord & { day: number; title: string },
    detent: CompasSheetDetent,
    sheetHeightRatio?: number,
    zoomTier: CompasZoomTier = 'close',
    routeCoords?: readonly [number, number][]
  ): CameraHudCue {
    if (zoomTier === 'far' && routeCoords && routeCoords.length >= 2) {
      return this.playOverviewSweep(map, routeCoords, detent, sheetHeightRatio, 'far', `Vue globale · J${to.day}`);
    }
    this.stopOrbit(map);
    const h = map.getContainer().clientHeight || 600;
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);
    const tierMeta = COMPAS_ZOOM_TIER_META[zoomTier];
    const { fitZoom, spanKm } = measureFullRouteFit(map, routeCoords, padding);
    const adaptive = computeAdaptiveOverviewCamera({
      spanKm,
      boundsCamZoom: fitZoom,
      zoomTier,
      detent,
    });
    const bearing = adaptive.isGlobeScale ? 0 : computeDirectionalBearing(from, to) * 0.28;

    map.flyTo({
      center: [to.lon, to.lat],
      zoom: adaptive.zoom,
      pitch: adaptive.pitch,
      bearing,
      padding,
      curve: 1.32,
      duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs,
      easing: easeRealisticGimbal,
      essential: true,
    });

    return {
      kind: 'corridor_glide',
      badge: `Cap J${to.day} · ${tierMeta.label}`,
      title: to.title,
      subtitle: 'Transition sur le tracé',
    };
  }

  /** 4. Plongée drone rapprochée sur un Moment 3D (Panorama, Ravitaillement, Club, Activité, Plan B). */
  public playMomentDive(
    map: MapLibreMap,
    moment: CameraCoord & { badge: string; title: string; impactLabel: string },
    detent: CompasSheetDetent,
    sheetHeightRatio?: number,
    zoomTier: CompasZoomTier = 'close',
    routeCoords?: readonly [number, number][]
  ): CameraHudCue {
    if (zoomTier === 'far' && routeCoords && routeCoords.length >= 2) {
      return this.playOverviewSweep(map, routeCoords, detent, sheetHeightRatio, 'far', `Vue globale · ${moment.badge}`);
    }
    this.stopOrbit(map);
    const h = map.getContainer().clientHeight || 600;
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);
    const tierMeta = COMPAS_ZOOM_TIER_META[zoomTier];
    const { fitZoom, spanKm } = measureFullRouteFit(map, routeCoords, padding);
    const adaptive = computeAdaptiveOverviewCamera({
      spanKm,
      boundsCamZoom: fitZoom,
      zoomTier,
      detent,
    });

    map.flyTo({
      center: [moment.lon, moment.lat],
      zoom: adaptive.zoom,
      pitch: adaptive.pitch,
      bearing: 0,
      padding,
      curve: 1.34,
      duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs,
      easing: easeRealisticGimbal,
      essential: true,
    });

    return {
      kind: 'moment_dive',
      badge: `${moment.badge} · ${tierMeta.label}`,
      title: moment.title,
      subtitle: moment.impactLabel,
    };
  }

  /** 5. Orbite douce sur le hub principal (onglets Budget / Réservations). */
  public playHubOrbit(
    map: MapLibreMap,
    hub: CameraCoord & { title: string },
    detent: CompasSheetDetent,
    sheetHeightRatio?: number,
    zoomTier: CompasZoomTier = 'close',
    routeCoords?: readonly [number, number][]
  ): CameraHudCue {
    if (zoomTier === 'far' && routeCoords && routeCoords.length >= 2) {
      return this.playOverviewSweep(map, routeCoords, detent, sheetHeightRatio, 'far', 'Vue globale');
    }
    this.stopOrbit(map);
    const h = map.getContainer().clientHeight || 600;
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);
    const tierMeta = COMPAS_ZOOM_TIER_META[zoomTier];
    const { fitZoom, spanKm } = measureFullRouteFit(map, routeCoords, padding);
    const adaptive = computeAdaptiveOverviewCamera({
      spanKm,
      boundsCamZoom: fitZoom,
      zoomTier,
      detent,
    });

    map.flyTo({
      center: [hub.lon, hub.lat],
      zoom: adaptive.zoom,
      pitch: adaptive.pitch,
      bearing: 0,
      padding,
      curve: 1.32,
      duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs,
      easing: easeRealisticGimbal,
      essential: true,
    });

    return {
      kind: 'hub_orbit',
      badge: `Vue étape · ${tierMeta.label}`,
      title: hub.title,
    };
  }

  /** 6. Vue tactique quasi-verticale (onglet Sécurité & Plans B) pour lire relief & échappatoires. */
  public playTacticalTopdown(
    map: MapLibreMap,
    routeCoords: readonly [number, number][],
    detent: CompasSheetDetent,
    sheetHeightRatio?: number,
    zoomTier: CompasZoomTier = 'far'
  ): CameraHudCue {
    this.stopOrbit(map);
    const h = map.getContainer().clientHeight || 600;
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);
    const tierMeta = COMPAS_ZOOM_TIER_META[zoomTier];

    const validCoords = routeCoords.filter(
      (c) => Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1])
    );

    if (validCoords.length >= 2) {
      const { fitZoom, spanKm, bounds } = measureFullRouteFit(map, validCoords, padding);
      const adaptive = computeAdaptiveOverviewCamera({
        spanKm,
        boundsCamZoom: fitZoom,
        zoomTier,
        detent,
        tacticalTopdown: true,
      });

      map.flyTo({
        center: bounds ? bounds.getCenter() : validCoords[0],
        zoom: adaptive.zoom,
        pitch: adaptive.pitch,
        bearing: 0,
        padding: adaptive.isGlobeScale
          ? { top: 44, bottom: Math.max(40, Math.round((padding.bottom ?? 160) * 0.65)), left: 14, right: 14 }
          : padding,
        curve: 1.28,
        duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs,
        easing: easeRealisticGimbal,
        essential: true,
      });
    }
    return {
      kind: 'tactical_topdown',
      badge: `Vue tactique · ${tierMeta.label}`,
      title: 'Relief & Plans B',
    };
  }
}
