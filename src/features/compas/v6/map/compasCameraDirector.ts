import { LngLatBounds, type Map as MapLibreMap, type PaddingOptions } from 'maplibre-gl';
import { easeCinematicOut } from '@/features/explorer-v2/map/camera';

export type CompasSheetDetent = 'closed' | 'peek' | 'half' | 'full';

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
  private prefersReducedMotion: boolean;

  constructor() {
    this.prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  public stopOrbit() {
    if (this.orbitRafId != null) {
      cancelAnimationFrame(this.orbitRafId);
      this.orbitRafId = null;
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
    this.stopOrbit();
    if (this.prefersReducedMotion) return;

    const startTime = performance.now();
    const step = (now: number) => {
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

    // Démarre l'orbite subtile juste après la fin du flyTo
    map.once('moveend', () => {
      this.orbitRafId = requestAnimationFrame(step);
    });
  }

  /** 1. Vue globale respirante (Synthèse) alignée sur l'axe du voyage. */
  public playOverviewSweep(
    map: MapLibreMap,
    routeCoords: readonly [number, number][],
    detent: CompasSheetDetent,
    sheetHeightRatio?: number
  ): CameraHudCue {
    this.stopOrbit();
    const h = map.getContainer().clientHeight || 600;
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);

    if (routeCoords.length >= 2) {
      const bounds = new LngLatBounds();
      for (const c of routeCoords) bounds.extend(c);
      const first = routeCoords[0];
      const last = routeCoords[routeCoords.length - 1];
      const axisBearing = computeDirectionalBearing(
        { lat: first[1], lon: first[0] },
        { lat: last[1], lon: last[0] }
      );
      // Légère inclinaison cinématique (-18°..18°) pour garder le Nord lisible
      const subtleBearing = Math.max(-22, Math.min(22, axisBearing * 0.16));

      map.fitBounds(bounds, {
        padding,
        maxZoom: 12.6,
        pitch: detent === 'full' ? 32 : 46,
        bearing: subtleBearing,
        duration: this.prefersReducedMotion ? 0 : 920,
        easing: easeCinematicOut,
        essential: true,
      });
    }
    return {
      kind: 'overview_sweep',
      badge: 'Vue globale',
      title: 'Itinéraire complet',
    };
  }

  /** 2. Focus cinématique sur une étape J1..Jn, orienté vers l'étape suivante + micro-orbite. */
  public playStageFocus(
    map: MapLibreMap,
    stage: CameraCoord & { day: number; title: string },
    nextStage: CameraCoord | null,
    detent: CompasSheetDetent,
    sheetHeightRatio?: number
  ): CameraHudCue {
    this.stopOrbit();
    const h = map.getContainer().clientHeight || 600;
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);
    const bearing = nextStage ? computeDirectionalBearing(stage, nextStage) * 0.35 : -12;
    const zoom = detent === 'full' ? 12.2 : 13.1;
    const pitch = detent === 'full' ? 44 : 56;

    map.flyTo({
      center: [stage.lon, stage.lat],
      zoom,
      pitch,
      bearing,
      padding,
      curve: 1.35,
      duration: this.prefersReducedMotion ? 0 : 880,
      easing: easeCinematicOut,
      essential: true,
    });

    this.startGentleOrbit(map, [stage.lon, stage.lat], bearing, pitch, zoom, padding, 8, 12_000);

    return {
      kind: 'stage_focus',
      badge: `Focus J${stage.day}`,
      title: stage.title,
    };
  }

  /** 3. Glissé directionnel le long d'un tronçon J(k) -> J(k+1). */
  public playCorridorGlide(
    map: MapLibreMap,
    from: CameraCoord,
    to: CameraCoord & { day: number; title: string },
    detent: CompasSheetDetent,
    sheetHeightRatio?: number
  ): CameraHudCue {
    this.stopOrbit();
    const h = map.getContainer().clientHeight || 600;
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);
    const bearing = computeDirectionalBearing(from, to) * 0.45;
    const zoom = detent === 'full' ? 12.1 : 12.9;
    const pitch = detent === 'full' ? 46 : 58;

    map.flyTo({
      center: [to.lon, to.lat],
      zoom,
      pitch,
      bearing,
      padding,
      curve: 1.25,
      duration: this.prefersReducedMotion ? 0 : 940,
      easing: easeCinematicOut,
      essential: true,
    });

    this.startGentleOrbit(map, [to.lon, to.lat], bearing, pitch, zoom, padding, 7, 11_000);

    return {
      kind: 'corridor_glide',
      badge: `Cap J${to.day}`,
      title: to.title,
      subtitle: 'Transition sur le tracé',
    };
  }

  /** 4. Plongée drone rapprochée sur un Moment 3D (Panorama, Ravitaillement, Club, Activité, Plan B). */
  public playMomentDive(
    map: MapLibreMap,
    moment: CameraCoord & { badge: string; title: string; impactLabel: string },
    detent: CompasSheetDetent,
    sheetHeightRatio?: number
  ): CameraHudCue {
    this.stopOrbit();
    const h = map.getContainer().clientHeight || 600;
    // Prend en compte la hauteur du tooltip Liquid Glass en haut + le drawer en bas !
    const padding = computeDrawerCameraPadding(h, detent, true, sheetHeightRatio);
    const zoom = detent === 'full' ? 13.0 : 14.1;
    const pitch = detent === 'full' ? 48 : 62;
    const bearing = 18;

    map.flyTo({
      center: [moment.lon, moment.lat],
      zoom,
      pitch,
      bearing,
      padding,
      curve: 1.42,
      duration: this.prefersReducedMotion ? 0 : 860,
      easing: easeCinematicOut,
      essential: true,
    });

    this.startGentleOrbit(map, [moment.lon, moment.lat], bearing, pitch, zoom, padding, 13, 10_000);

    return {
      kind: 'moment_dive',
      badge: moment.badge,
      title: moment.title,
      subtitle: moment.impactLabel,
    };
  }

  /** 5. Orbite douce sur le hub principal (onglets Budget / Réservations). */
  public playHubOrbit(
    map: MapLibreMap,
    hub: CameraCoord & { title: string },
    detent: CompasSheetDetent,
    sheetHeightRatio?: number
  ): CameraHudCue {
    this.stopOrbit();
    const h = map.getContainer().clientHeight || 600;
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);
    const zoom = detent === 'full' ? 11.4 : 12.2;
    const pitch = 46;
    const bearing = -14;

    map.flyTo({
      center: [hub.lon, hub.lat],
      zoom,
      pitch,
      bearing,
      padding,
      curve: 1.3,
      duration: this.prefersReducedMotion ? 0 : 820,
      easing: easeCinematicOut,
      essential: true,
    });

    this.startGentleOrbit(map, [hub.lon, hub.lat], bearing, pitch, zoom, padding, 9, 14_000);

    return {
      kind: 'hub_orbit',
      badge: 'Vue étape',
      title: hub.title,
    };
  }

  /** 6. Vue tactique quasi-verticale (onglet Sécurité & Plans B) pour lire relief & échappatoires. */
  public playTacticalTopdown(
    map: MapLibreMap,
    routeCoords: readonly [number, number][],
    detent: CompasSheetDetent,
    sheetHeightRatio?: number
  ): CameraHudCue {
    this.stopOrbit();
    const h = map.getContainer().clientHeight || 600;
    const padding = computeDrawerCameraPadding(h, detent, false, sheetHeightRatio);

    if (routeCoords.length >= 2) {
      const bounds = new LngLatBounds();
      for (const c of routeCoords) bounds.extend(c);
      map.fitBounds(bounds, {
        padding,
        maxZoom: 12.0,
        pitch: 20,
        bearing: 0,
        duration: this.prefersReducedMotion ? 0 : 840,
        easing: easeCinematicOut,
        essential: true,
      });
    }
    return {
      kind: 'tactical_topdown',
      badge: 'Vue tactique',
      title: 'Relief & Plans B',
    };
  }
}
