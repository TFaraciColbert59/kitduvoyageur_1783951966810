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
    zoomDelta: 1.55,
    pitchBias: 9,
    durationMs: 1120,
  },
  close: {
    label: 'Rapproché',
    badge: 'Zoom · Rapproché',
    zoomDelta: 0,
    pitchBias: 0,
    durationMs: 1060,
  },
  far: {
    label: 'Vue globale',
    badge: 'Zoom · Vue globale',
    zoomDelta: -2.4,
    pitchBias: -14,
    durationMs: 1240,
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
 * Chantier 3B — Calcul adaptatif du cadrage Vue globale :
 * - Multi-continents / Tour du monde (`spanKm > 3500`) : cadrage Globe Monde (`zoom 1.1..2.35`, `pitch 0`, `bearing 0`)
 *   sans jamais imposer le plancher régional `4.6` qui zoomait sur un centroïde vide.
 * - Continental (`1200 < spanKm <= 3500`) : cadrage souple (`zoom 2.5..6.4`).
 * - Régional / Massif (`spanKm <= 1200`) : cadrage serré (`zoom 4.6..14.4`).
 */
export function computeAdaptiveOverviewCamera(params: {
  spanKm: number;
  boundsCamZoom: number | null | undefined;
  zoomTier: CompasZoomTier;
  detent: CompasSheetDetent;
  axisBearing?: number;
  tacticalTopdown?: boolean;
}): AdaptiveOverviewCameraResult {
  const { spanKm, boundsCamZoom, zoomTier, detent, axisBearing = 0, tacticalTopdown = false } = params;
  const hasCamZoom = typeof boundsCamZoom === 'number' && Number.isFinite(boundsCamZoom);

  if (spanKm > 3500) {
    const baseGlobeZoom = hasCamZoom
      ? Math.max(1.1, Math.min(2.35, boundsCamZoom - 0.1))
      : 1.45;
    const zoom =
      zoomTier === 'very_close'
        ? Math.min(4.2, baseGlobeZoom + 1.4)
        : zoomTier === 'close'
          ? Math.min(3.2, baseGlobeZoom + 0.65)
          : baseGlobeZoom;
    return {
      zoom: Number(zoom.toFixed(2)),
      pitch: 0,
      bearing: 0,
      isGlobeScale: true,
      scaleBadge: 'Globe Monde',
    };
  }

  if (spanKm > 1200) {
    const baseContinentalZoom = hasCamZoom
      ? Math.max(2.5, Math.min(6.4, boundsCamZoom + 0.25))
      : 3.6;
    const zoom =
      zoomTier === 'very_close'
        ? Math.min(8.5, baseContinentalZoom + 2.0)
        : zoomTier === 'close'
          ? Math.min(7.2, baseContinentalZoom + 1.0)
          : baseContinentalZoom;
    return {
      zoom: Number(zoom.toFixed(2)),
      pitch: tacticalTopdown ? 6 : 14,
      bearing: 0,
      isGlobeScale: false,
      scaleBadge: 'Vue continentale',
    };
  }

  const fallbackZoom =
    spanKm < 8 ? 13.4 : spanKm < 25 ? 12.0 : spanKm < 60 ? 10.8 : spanKm < 200 ? 9.2 : 7.0;
  const baseRegionalZoom = hasCamZoom
    ? Math.max(tacticalTopdown ? 4.4 : 4.6, Math.min(14.4, boundsCamZoom + (tacticalTopdown ? 0.25 : 0.72)))
    : fallbackZoom;
  const zoom =
    zoomTier === 'very_close'
      ? Math.min(16.0, baseRegionalZoom + (tacticalTopdown ? 2.2 : 2.6))
      : zoomTier === 'close'
        ? Math.min(14.8, baseRegionalZoom + (tacticalTopdown ? 1.0 : 1.3))
        : baseRegionalZoom;
  const pitch = tacticalTopdown
    ? 8
    : detent === 'full'
      ? 24
      : zoomTier === 'very_close'
        ? 58
        : zoomTier === 'close'
          ? 44
          : 26;
  const subtleBearing = tacticalTopdown
    ? 0
    : Math.max(-16, Math.min(16, axisBearing * 0.14));

  return {
    zoom: Number(zoom.toFixed(2)),
    pitch,
    bearing: subtleBearing,
    isGlobeScale: false,
    scaleBadge: 'Vue globale',
  };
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
      const bounds = new LngLatBounds();
      for (const c of validCoords) bounds.extend(c);
      const first = validCoords[0];
      const last = validCoords[validCoords.length - 1];
      const axisBearing = computeDirectionalBearing(
        { lat: first[1], lon: first[0] },
        { lat: last[1], lon: last[0] }
      );

      // Calcul exact en 2D (pitch 0) via cameraForBounds pour éviter le bug MapLibre
      // qui dézoome excessivement quand fitBounds combine pitch 3D + grand padding bas.
      const tightPadding: PaddingOptions = {
        top: Math.max(46, (padding.top ?? 68) - 14),
        bottom: Math.max(20, (padding.bottom ?? 180) - 14),
        left: 20,
        right: 20,
      };
      const cam = map.cameraForBounds(bounds, {
        padding: tightPadding,
        maxZoom: 14.5,
      });

      const sw = bounds.getSouthWest();
      const ne = bounds.getNorthEast();
      const midLat = ((sw.lat + ne.lat) / 2) * (Math.PI / 180);
      const dLatKm = Math.abs(ne.lat - sw.lat) * 111.32;
      const dLonKm = Math.abs(ne.lng - sw.lng) * 111.32 * Math.max(0.2, Math.cos(midLat));
      const spanKm = Math.hypot(dLatKm, dLonKm);

      const adaptive = computeAdaptiveOverviewCamera({
        spanKm,
        boundsCamZoom: cam?.zoom,
        zoomTier,
        detent,
        axisBearing,
      });

      // Toujours centrer sur le vrai centre géographique du voyage : `padding` dans flyTo
      // décale déjà le point optique au milieu exact entre la barre haute et le drawer !
      const center = bounds.getCenter();

      map.flyTo({
        center,
        zoom: adaptive.zoom,
        pitch: adaptive.pitch,
        bearing: adaptive.bearing,
        padding: adaptive.isGlobeScale
          ? { top: 44, bottom: Math.max(40, Math.round((padding.bottom ?? 160) * 0.65)), left: 12, right: 12 }
          : padding,
        curve: adaptive.isGlobeScale ? 1.15 : 1.36,
        duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs,
        easing: easeRealisticGimbal,
        essential: true,
      });
      return {
        kind: 'overview_sweep',
        badge: customBadge ?? (adaptive.isGlobeScale ? adaptive.scaleBadge : zoomTier === 'far' ? adaptive.scaleBadge : tierMeta.badge),
        title: adaptive.isGlobeScale ? 'Tour du monde · Vue Globe' : 'Itinéraire complet',
      };
    } else if (validCoords.length === 1) {
      map.flyTo({
        center: validCoords[0],
        zoom: zoomTier === 'far' ? 11.2 : zoomTier === 'close' ? 12.8 : 14.4,
        pitch: zoomTier === 'far' ? 26 : 44,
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
    const bearing = nextStage ? computeDirectionalBearing(stage, nextStage) * 0.35 : -12;
    const baseZoom = detent === 'full' ? 12.1 : 13.0;
    const zoom = Math.max(9.5, Math.min(16.2, baseZoom + tierMeta.zoomDelta));
    const basePitch = detent === 'full' ? 44 : 54;
    const pitch = Math.max(24, Math.min(66, basePitch + tierMeta.pitchBias));

    map.flyTo({
      center: [stage.lon, stage.lat],
      zoom,
      pitch,
      bearing,
      padding,
      curve: zoomTier === 'very_close' ? 1.52 : 1.4,
      duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs,
      easing: easeRealisticGimbal,
      essential: true,
    });

    this.startGentleOrbit(
      map,
      [stage.lon, stage.lat],
      bearing,
      pitch,
      zoom,
      padding,
      zoomTier === 'very_close' ? 6 : 8,
      13_000
    );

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
    const bearing = computeDirectionalBearing(from, to) * 0.45;
    const baseZoom = detent === 'full' ? 12.0 : 12.8;
    const zoom = Math.max(9.5, Math.min(16.0, baseZoom + tierMeta.zoomDelta));
    const basePitch = detent === 'full' ? 46 : 56;
    const pitch = Math.max(24, Math.min(66, basePitch + tierMeta.pitchBias));

    map.flyTo({
      center: [to.lon, to.lat],
      zoom,
      pitch,
      bearing,
      padding,
      curve: 1.38,
      duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs + 80,
      easing: easeRealisticGimbal,
      essential: true,
    });

    this.startGentleOrbit(map, [to.lon, to.lat], bearing, pitch, zoom, padding, 7, 12_000);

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
    // Sans tooltip flottant sur la carte, on centre la caméra directement dans la fenêtre visible
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);
    const tierMeta = COMPAS_ZOOM_TIER_META[zoomTier];
    const baseZoom = detent === 'full' ? 13.0 : 14.0;
    const zoom = Math.max(10.5, Math.min(16.6, baseZoom + tierMeta.zoomDelta * 0.85));
    const basePitch = detent === 'full' ? 48 : 60;
    const pitch = Math.max(28, Math.min(68, basePitch + tierMeta.pitchBias * 0.7));
    const bearing = 18;

    map.flyTo({
      center: [moment.lon, moment.lat],
      zoom,
      pitch,
      bearing,
      padding,
      curve: 1.48,
      duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs,
      easing: easeRealisticGimbal,
      essential: true,
    });

    this.startGentleOrbit(map, [moment.lon, moment.lat], bearing, pitch, zoom, padding, 11, 11_000);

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
    const baseZoom = detent === 'full' ? 11.4 : 12.2;
    const zoom = Math.max(9.2, Math.min(15.6, baseZoom + tierMeta.zoomDelta));
    const pitch = Math.max(24, Math.min(64, 46 + tierMeta.pitchBias));
    const bearing = -14;

    map.flyTo({
      center: [hub.lon, hub.lat],
      zoom,
      pitch,
      bearing,
      padding,
      curve: 1.4,
      duration: this.prefersReducedMotion ? 0 : tierMeta.durationMs,
      easing: easeRealisticGimbal,
      essential: true,
    });

    this.startGentleOrbit(map, [hub.lon, hub.lat], bearing, pitch, zoom, padding, 9, 14_000);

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
      const bounds = new LngLatBounds();
      for (const c of validCoords) bounds.extend(c);
      const tightPadding: PaddingOptions = {
        top: Math.max(52, (padding.top ?? 68) - 10),
        bottom: Math.max(24, (padding.bottom ?? 180) - 10),
        left: 26,
        right: 26,
      };
      const cam = map.cameraForBounds(bounds, {
        padding: tightPadding,
        maxZoom: 14.2,
      });
      const sw = bounds.getSouthWest();
      const ne = bounds.getNorthEast();
      const midLat = ((sw.lat + ne.lat) / 2) * (Math.PI / 180);
      const spanKm = Math.hypot(
        Math.abs(ne.lat - sw.lat) * 111.32,
        Math.abs(ne.lng - sw.lng) * 111.32 * Math.max(0.2, Math.cos(midLat))
      );
      const adaptive = computeAdaptiveOverviewCamera({
        spanKm,
        boundsCamZoom: cam?.zoom,
        zoomTier,
        detent,
        tacticalTopdown: true,
      });

      map.flyTo({
        center: bounds.getCenter(),
        zoom: adaptive.zoom,
        pitch: zoomTier === 'very_close' ? 30 : 18,
        bearing: 0,
        padding,
        curve: 1.32,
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
