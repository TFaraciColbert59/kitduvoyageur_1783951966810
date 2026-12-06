/**
 * design-lab/scripts/build-profiles.ts — npx tsx design-lab/scripts/build-profiles.ts [--check]
 *
 * Génère un profil déclaratif VERSIONNÉ par activité canonique, à partir des RÉSOLVEURS RÉELS du dépôt :
 *   - listActivityProfiles()            src/features/explorer-v2/specs/resolveActivityProfile.ts (88 profils Zod)
 *   - resolveActivityMapProfile()       src/features/explorer-v2/redesign/activityMapSync.ts (fond, calques, filtres)
 *   - resolvePolymorphicActivitySlots() src/lib/activity-intelligence/polymorphicSlots.ts (capture, cadran, sécurité, matériel)
 * et y ajoute la couche « maquette » (lieu de démo, mode de rendu carte, applicabilité des étapes du parcours, scénario, cas tests).
 * Tout champ cible (non présent dans le dépôt) est marqué `origin: "lab"`. Aucun seuil n'est inventé : seuils = textes sourcés du dépôt, sinon `absent`.
 *
 * Sorties : design-lab/profiles/<id>.json, design-lab/src/generated/activity-index.json
 */
import { writeFileSync, readFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { listActivityProfiles, listSportFamilies } from '../../src/features/explorer-v2/specs/resolveActivityProfile';
import { resolveActivityMapProfile } from '../../src/features/explorer-v2/redesign/activityMapSync';
import { resolvePolymorphicActivitySlots } from '../../src/lib/activity-intelligence/polymorphicSlots';
import { ActivityProfileSpecSchema } from '../../src/features/explorer-v2/specs/activityProfileSpec.schema';
import { PLACES, PLACE_BY_ACTIVITY } from './places';

export const PROFILE_VERSION = '1.0.0';
const here = import.meta.dirname;
const outDir = resolve(here, '../profiles');
const check = process.argv.includes('--check');

/** Environnement météo FIXE pour des sorties déterministes (les valeurs live dépendent de l'environnement réel). */
const DEMO_ENV = { tempC: 12, windKmh: 18, windDirectionDeg: 215, humidityPct: 58, elevationM: 1250, cloudCoverPct: 24, precipLast24hMm: 1.5, precipLast72hMm: 8, waterTempC: 14, swellHeightM: 1.3, swellPeriodS: 11 } as const;

type MapMode = 'topo' | 'alpine' | 'marine' | 'winter' | 'cycle' | 'singletrack' | 'indoor';
const MAP_MODE: Record<string, MapMode> = {
  ign_topo_outdoor: 'topo', ign_scan25_alpine: 'alpine', marine_nautical: 'marine', winter_slope_30deg: 'winter',
  open_cycle_gravel: 'cycle', mtb_singletrack: 'singletrack', none_indoor: 'indoor',
};

/** Forme de la géométrie de démo selon l'archétype de capture du dépôt (captureArchetype). */
type GeometryKind = 'line' | 'loop' | 'laps' | 'spot' | 'stages' | 'none' | 'underground';
function geometryFor(capture: string, mapMode: MapMode, id: string): GeometryKind {
  if (id === 'track_athletics') return 'laps';
  if (capture === 'UNDERGROUND_NO_GPS') return 'underground';
  if (mapMode === 'indoor' && capture !== 'STATIONARY_SPOT_LOGGER') return 'none';
  switch (capture) {
    case 'UNDERGROUND_NO_GPS': return 'underground';
    case 'STATIONARY_SPOT_LOGGER': return mapMode === 'indoor' ? 'none' : 'spot';
    case 'ITINERANT_BASECAMP': return 'stages';
    case 'WATCH_FIRST_NO_PHONE': return mapMode === 'indoor' ? 'none' : 'loop';
    default: return ['running', 'walking', 'bike_commute', 'kayak_sea_lake', 'stand_up_paddle', 'rowing_outdoor'].includes(id) ? 'loop' : 'line';
  }
}

const STEP_IDS = ['discover', 'filter', 'compare', 'plan', 'prepare', 'track', 'finish', 'share'] as const;
type StepId = (typeof STEP_IDS)[number];

/** Applicabilité des étapes du parcours commun (aucune n'est supprimée en silence : remplacée ou N/A avec raison). */
function stepsFor(geom: GeometryKind, capture: string, mapMode: MapMode): Record<StepId, { mode: string; reason?: string }> {
  const s: Record<StepId, { mode: string; reason?: string }> = {
    discover: { mode: 'map+list' }, filter: { mode: 'activity-filters' }, compare: { mode: 'side-by-side' },
    plan: { mode: 'compas-route' }, prepare: { mode: 'kit+preflight' }, track: { mode: 'live-map-hud' },
    finish: { mode: 'summary' }, share: { mode: 'post+card' },
  };
  if (geom === 'none') {
    s.discover = { mode: 'list-venues', reason: 'Activité en intérieur : on découvre des lieux (salles, bassins), pas des tracés.' };
    s.compare = { mode: 'session-templates', reason: 'Comparaison de séances, pas d’itinéraires.' };
    s.plan = { mode: 'session-builder', reason: 'Pas de routage : construction de séance (blocs, séries, intervalles).' };
    s.track = { mode: 'session-timer', reason: 'Pas de carte pendant la séance : minuteur, blocs et capteurs.' };
  }
  if (geom === 'laps') {
    s.plan = { mode: 'interval-builder', reason: 'Piste : séance fractionnée, pas d’itinéraire.' };
    s.track = { mode: 'interval-dial', reason: 'Cadran de répétitions ; carte inutile en séance.' };
  }
  if (geom === 'spot') {
    s.plan = { mode: 'spot-window', reason: 'Activité sur spot : on planifie une fenêtre (heure, conditions), pas un tracé.' };
    s.track = { mode: 'spot-logger', reason: 'Session stationnaire : journal d’observations / prises, pas de guidage.' };
    s.compare = { mode: 'spot-conditions', reason: 'On compare des spots et des créneaux.' };
  }
  if (geom === 'stages') {
    s.plan = { mode: 'multi-day-stages', reason: 'Itinérance : étapes, nuits, ravitaillements.' };
    s.track = { mode: 'stage-progress', reason: 'Suivi par étape et point de nuit, batterie économisée.' };
  }
  if (geom === 'underground') {
    s.track = { mode: 'manual-log', reason: 'Sous terre : aucun GPS, journal manuel horodaté + topographie.' };
    s.discover = { mode: 'list-sites', reason: 'Cavités : accès et topographies, la carte ne montre que l’entrée.' };
  }
  if (capture === 'WATCH_FIRST_NO_PHONE') s.track = { mode: 'watch-import', reason: 'Téléphone rangé : enregistrement montre puis import.' };
  if (capture === 'POCKET_VOICE_LOCKSCREEN' && s.track.mode === 'live-map-hud') s.track = { mode: 'lockscreen-voice', reason: 'Téléphone en poche : annonces vocales + écran verrouillé, carte en secours.' };
  if (mapMode === 'marine' && s.compare.mode === 'side-by-side') s.compare = { mode: 'tide-wind-windows', reason: 'Sur l’eau, on compare des créneaux marée/vent autant que des parcours.' };
  return s;
}

/** Extrait les seuils numériques déjà écrits dans le dépôt (aucun n'est inventé). */
function sourcedThresholds(texts: { text: string; source: string }[]) {
  const out: { textFr: string; source: string; status: 'sourced' }[] = [];
  for (const { text, source } of texts) {
    if (/\d/.test(text) && /(°C|km|m\b|%|h\b|min|nds|L\b|mL|N\b|m\/h|milles|bar|kg|W\b|tr\/min)/.test(text)) out.push({ textFr: text, source, status: 'sourced' });
  }
  return out;
}

/** Catégories de POI de démo par calque du dépôt (UnifiedLayerKey). */
const POI_BY_LAYER: Record<string, { kind: string; labelFr: string; icon: string }> = {
  water: { kind: 'water', labelFr: 'Point d’eau', icon: 'droplet' },
  refuges: { kind: 'refuge', labelFr: 'Refuge / abri', icon: 'house' },
  summits: { kind: 'summit', labelFr: 'Sommet / belvédère', icon: 'mountain' },
  rescue: { kind: 'rescue', labelFr: 'Secours / DAE', icon: 'cross' },
  dangers: { kind: 'danger', labelFr: 'Vigilance', icon: 'triangle-alert' },
  openseamap: { kind: 'seamark', labelFr: 'Balise / mise à l’eau', icon: 'anchor' },
  waterwaysNav: { kind: 'launch', labelFr: 'Mise à l’eau', icon: 'ship' },
  wmtSlopes: { kind: 'lift', labelFr: 'Remontée', icon: 'cable-car' },
  avalancheSlope: { kind: 'slope30', labelFr: 'Pente > 30°', icon: 'triangle' },
  snow: { kind: 'snow', labelFr: 'Enneigement', icon: 'snowflake' },
  bikePois: { kind: 'bike', labelFr: 'Atelier / fontaine vélo', icon: 'wrench' },
  bivouac: { kind: 'bivouac', labelFr: 'Bivouac (règles à vérifier)', icon: 'tent' },
  lightPollution: { kind: 'darksky', labelFr: 'Ciel noir', icon: 'moon-star' },
  airspace: { kind: 'airspace', labelFr: 'Espace aérien', icon: 'plane' },
  pokedexGbif: { kind: 'species', labelFr: 'Observation naturaliste', icon: 'leaf' },
  walkRoutes: { kind: 'path', labelFr: 'Voie douce', icon: 'footprints' },
  surfaceLayer: { kind: 'surface', labelFr: 'Revêtement', icon: 'layers' },
};

/** Composants spécifiques (clés de composants de la maquette) déduits du cadran du dépôt + archétype. */
function componentKeys(instrumentKind: string, geom: GeometryKind, mapMode: MapMode, id: string): string[] {
  const keys = new Set<string>(['ActivityHeader', 'FilterChips', 'EvidenceBadge', 'SafetyChecklist', 'KpiTriplet']);
  if (geom !== 'none' && geom !== 'underground') keys.add('LabMap');
  if ((geom === 'line' || geom === 'loop' || geom === 'stages') && mapMode !== 'marine') keys.add('ElevationProfile');
  if (geom === 'laps' || geom === 'none') keys.add('IntervalDial');
  if (geom === 'spot') keys.add('SpotWindow');
  if (geom === 'stages') keys.add('StageTimeline');
  if (geom === 'underground') keys.add('ManualLog');
  if (mapMode === 'marine') keys.add('TideWindPanel');
  if (mapMode === 'winter') keys.add('SlopeLegend');
  if (mapMode === 'alpine' || /vertical|altitude/.test(instrumentKind)) keys.add('VerticalProfile');
  if (id === 'course_orientation') keys.add('ControlPointsCard');
  if (/cani/.test(id)) keys.add('DogProfileCard');
  if (/cycl|bike|ebike|emtb|mtb|handbike|gravel/.test(id)) keys.add('CadencePowerPanel');
  if (/air|paraglid|hang|skydiv|drone/.test(id) || instrumentKind.includes('aero_wind')) keys.add('AirspacePanel');
  keys.add(`Instrument:${instrumentKind}`);
  return [...keys];
}

function main() {
  const profiles = listActivityProfiles() as any[];
  const families = listSportFamilies() as any[];
  if (profiles.length !== 88) console.warn(`[profiles] ATTENTION : ${profiles.length} profils canoniques (objectif 88).`);
  mkdirSync(outDir, { recursive: true });
  const index: any[] = [];
  const written = new Set<string>();
  let drift = 0;

  for (const p of profiles) {
    const valid = ActivityProfileSpecSchema.safeParse(p).success;
    const id: string = p.identity.slugId;
    const map: any = resolveActivityMapProfile(id);
    const slots: any = resolvePolymorphicActivitySlots(id, DEMO_ENV as any);
    const mapMode = MAP_MODE[p.environment.defaultMapStyle] ?? 'topo';
    const capture: string = slots.captureArchetype;
    const geom = geometryFor(capture, mapMode, id);
    const placeId = PLACE_BY_ACTIVITY[id];
    if (!placeId || !PLACES[placeId]) throw new Error(`Lieu de démo manquant pour ${id}`);
    const place = PLACES[placeId];
    const fam = families.find((f) => f.id === p.identity.familyId);
    const steps = stepsFor(geom, capture, mapMode);
    const ctx = slots.specialtyContext ?? {};
    const safety: string[] = ctx.safetyChecklistFr ?? [];
    const filters = (map.quickFilterChips as any[]).map((c, i) => ({
      key: c.layerKey, labelFr: c.labelFr, hintFr: c.shortHintFr, tone: c.accentTone ?? 'forest',
      defaultOn: Boolean(map.defaultLayers?.[c.layerKey]) || i === 0,
    }));
    const poiKinds = [...new Set(filters.map((f) => f.key).concat(Object.keys(map.defaultLayers ?? {}).filter((k) => map.defaultLayers[k])))]
      .map((k) => (POI_BY_LAYER[k] ? { layerKey: k, ...POI_BY_LAYER[k] } : null)).filter(Boolean);

    const profile = {
      $schema: '../docs/handoff/activity-profile.schema.json',
      profileVersion: PROFILE_VERSION,
      id,
      source: {
        commit: '6ccf88a',
        canonical: 'src/features/explorer-v2/specs/resolveActivityProfile.ts#listActivityProfiles',
        mapSync: 'src/features/explorer-v2/redesign/activityMapSync.ts#resolveActivityMapProfile',
        slots: 'src/lib/activity-intelligence/polymorphicSlots.ts#resolvePolymorphicActivitySlots',
        specVersion: p.specVersion, rolloutWave: p.rolloutWave, zodValid: valid,
        demoEnvironment: DEMO_ENV,
      },
      labels: { fr: p.identity.labelFr, shortFr: p.identity.shortLabelFr, familyFr: fam?.labelFr ?? p.identity.familyId },
      family: p.identity.familyId,
      aliases: p.identity.legacySlugAliases ?? [],
      environment: p.identity.environment,
      accentHex: p.identity.accentHex,
      mode: { capture, captureLabelFr: slots.captureArchetypeLabelFr, captureHintFr: slots.captureArchetypeHintFr, acquisition: p.acquisition.pipeline, gpsRequired: p.acquisition.gpsRequired },
      terrain: { mapStyle: p.environment.defaultMapStyle, mapMode, recommendedBaseStyle: map.recommendedBaseStyle, legendFr: map.mapLegendFr, tipFr: map.interactiveTipFr },
      scale: { origin: 'lab', geometry: geom, spreadKm: place.spreadKm, zoom: geom === 'laps' ? 16.5 : geom === 'spot' ? 13.5 : place.spreadKm > 8 ? 10 : place.spreadKm > 2.5 ? 12 : 13.2 },
      layers: { defaultOverlays: p.environment.defaultOverlays, syncOn: Object.keys(map.defaultLayers ?? {}).filter((k) => map.defaultLayers[k]), weather: p.environment.weatherEndpoints },
      filters,
      poi: { kinds: poiKinds, communityPulseFr: slots.communitySpotPulse ?? [], pokedexPrompt: p.environment.pokedexPromptEnabled },
      track: { origin: 'lab', attributes: geom === 'none' ? [] : mapMode === 'marine' ? ['distance_nm', 'speed_kn', 'heading'] : mapMode === 'winter' ? ['run_color', 'vertical_drop', 'lift'] : ['distance', 'elevation', 'grade', 'surface'] },
      metrics: {
        primarySpeedUnit: p.algorithms.primarySpeedUnit, secondarySpeedUnit: p.algorithms.secondarySpeedUnit,
        mapCapsule3Kpis: p.ui.mapCapsule3Kpis, cockpit: p.ui.cockpitGridFields, summary: p.ui.summaryHighlights,
        sessionPrimaryKpisFr: slots.sessionPrimaryKpis ?? [], forbidden: slots.forbiddenMetrics ?? [], loadModel: p.algorithms.loadModelPrimary,
        defaultView: p.ui.defaultView, views: p.ui.availableViews,
      },
      preparation: {
        preflightChecks: p.ui.preflightChecks,
        tiles: (slots.preflightTiles ?? []).map((t: any) => ({ id: t.id, titleFr: t.titleFr, subtitleFr: t.subtitleFr, icon: t.icon, tone: t.tone })),
        gear: { categories: p.gearAndEpi.gearCategoryCodes, wearUnit: p.gearAndEpi.wearUnit, wearRuleFr: ctx.wearRuleFr ?? null, gearOfTheDay: slots.gearOfTheDayPill ?? null, epiControlMandatory: p.gearAndEpi.epiControlMandatory },
        deviceAdviceFr: ctx.deviceAdviceFr ?? null,
      },
      risks: {
        checklistFr: safety,
        redFlag: slots.safetyRedFlagBanner ?? null,
        emergency: { protocol: p.environment.emergencyProtocol, labelFr: ctx.emergencyNumber?.label ?? null },
        limitsFr: [
          'Tracé et conditions de démonstration : jamais une garantie d’accès ou de praticabilité.',
          ...(geom === 'underground' ? ['Aucune position GPS sous terre : la carte s’arrête à l’entrée.'] : []),
          ...(mapMode === 'marine' ? ['Les horaires de marée affichés sont fictifs : consulter le SHOM avant de partir.'] : []),
          ...(mapMode === 'winter' ? ['Le risque d’avalanche n’est jamais déduit par LKDV : bulletin BERA obligatoire.'] : []),
        ],
      },
      thresholds: (() => {
        const t = sourcedThresholds([
          ...safety.map((text) => ({ text, source: 'polymorphicSlots.specialtyContext.safetyChecklistFr' })),
          ...(ctx.wearRuleFr ? [{ text: ctx.wearRuleFr, source: 'polymorphicSlots.specialtyContext.wearRuleFr' }] : []),
          ...(slots.safetyRedFlagBanner?.detailFr ? [{ text: slots.safetyRedFlagBanner.detailFr, source: 'polymorphicSlots.safetyRedFlagBanner.detailFr' }] : []),
        ]);
        return t.length ? t : [{ status: 'absent', textFr: 'Aucun seuil chiffré sourcé dans le dépôt pour cette activité — à fournir et sourcer par l’équipe métier.' }];
      })(),
      offline: {
        origin: 'lab',
        availableFr: geom === 'none' ? ['Séance et minuteur', 'Historique local'] : ['Tracé et POI téléchargés', 'Profil et étapes', 'Checklist sécurité', 'Position GPS (sans réseau)'],
        unavailableFr: ['Météo actualisée', 'Signalements récents', 'Fond de carte non téléchargé', ...(p.environment.weatherEndpoints?.length ? [`Flux ${p.environment.weatherEndpoints.join(', ')}`] : [])],
      },
      compatibility: {
        origin: 'lab',
        requiresGps: Boolean(p.acquisition.gpsRequired),
        sensorsRecommended: p.acquisition.bleServices?.recommended ?? [],
        barometer: Boolean(p.acquisition.barometer?.enabled),
        sensitiveHealthArt9: Boolean(p.privacyAndCompliance.rgpdArt9SensitiveHealth),
        leaderboardEligible: Boolean(p.algorithms.antiCheat?.leaderboardEligible),
      },
      instrument: { kind: slots.instrumentKind, dataKeys: Object.keys(slots.instrumentData ?? {}), cockpitTitleFr: ctx.familyCockpitTitleFr ?? null, cockpitMetrics: ctx.familyCockpitMetrics ?? [] },
      share: { trophy: slots.shareTrophyCard ?? null },
      components: componentKeys(slots.instrumentKind, geom, mapMode, id),
      demo: { origin: 'lab', placeId, placeFr: place.nameFr, regionFr: place.regionFr, center: place.center, baseAltM: place.baseAltM, disclaimerFr: 'Démo — tracé indicatif généré, non vérifié sur le terrain.' },
      steps,
      scenario: {
        id: `scn-${id}`,
        titleFr: `${p.identity.shortLabelFr} — ${place.nameFr}`,
        flow: STEP_IDS.map((s) => ({ step: s, mode: steps[s].mode, ...(steps[s].reason ? { reasonFr: steps[s].reason } : {}), route: `#/activity/${id}/${s}` })),
      },
      variants: [{ id: 'beginner', labelFr: 'Débutant', note: 'Filtres prudents, explications développées' }, { id: 'expert', labelFr: 'Expert', note: 'Toutes les métriques, vue cockpit' }],
      tests: [
        { id: `t-${id}-resolve`, assertFr: 'Le profil résout vers un id canonique du dépôt' },
        { id: `t-${id}-filters`, assertFr: 'Les filtres par défaut correspondent aux calques actifs du dépôt' },
        { id: `t-${id}-steps`, assertFr: 'Chaque étape est rendue ou marquée N/A avec raison' },
        { id: `t-${id}-capture`, assertFr: 'Une capture de référence existe' },
      ],
    };
    const file = resolve(outDir, `${id}.json`);
    const content = JSON.stringify(profile, null, 2) + '\n';
    written.add(`${id}.json`);
    if (check) { if (!existsSync(file) || readFileSync(file, 'utf8') !== content) { console.error(`[profiles] divergence ${id}`); drift++; } }
    else writeFileSync(file, content);
    index.push({ id, labelFr: profile.labels.fr, shortFr: profile.labels.shortFr, family: profile.family, familyFr: profile.labels.familyFr, mapMode, geometry: geom, capture, placeFr: place.nameFr, accentHex: profile.accentHex, zodValid: valid });
  }
  if (!check) for (const f of readdirSync(outDir)) if (f.endsWith('.json') && !written.has(f)) console.warn(`[profiles] fichier orphelin : ${f}`);
  const idxFile = resolve(here, '../src/generated/activity-index.json');
  const idxContent = JSON.stringify({ profileVersion: PROFILE_VERSION, count: index.length, families: families.map((f) => ({ id: f.id, labelFr: f.labelFr, count: index.filter((a) => a.family === f.id).length })), activities: index }, null, 2) + '\n';
  if (check) { if (!existsSync(idxFile) || readFileSync(idxFile, 'utf8') !== idxContent) { console.error('[profiles] divergence activity-index'); drift++; } }
  else writeFileSync(idxFile, idxContent);
  if (drift) process.exit(1);
  console.log(`[profiles] ${index.length} profils ${check ? 'vérifiés' : 'générés'} (v${PROFILE_VERSION}), ${index.filter((a) => a.zodValid).length} valides Zod.`);
}
main();
