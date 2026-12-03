import type { ActivityProfileSpec } from '@/features/explorer-v2/specs/activityProfileSpec.types';
import { getGearItemById } from '@/lib/materiel/taxonomy';
import {
  computeCyclingAeroAndTirePressure,
  computeRunningThermalAndPaceReadiness,
  computeSnowpackAndWinterReadiness,
  computeTrackLaneDistanceM,
  computeWindFoilKiteSizing,
  evaluateAvalancheAndRadiativeRefreeze,
  evaluateCanineHeatSafety,
} from './formulas';
import type {
  ActivityEnvironmentSnapshot,
  CaptureArchetype,
  PolymorphicActivityBriefing,
  PreFlightCustomTileSpec,
  VisualInstrumentKind,
} from './polymorphicSlots';

function resolveGear(itemId: string, fallbackDetailFr: string): {
  taxonomyItemId: string;
  labelFr: string;
  detailFr: string;
} {
  const item = getGearItemById(itemId);
  return {
    taxonomyItemId: itemId,
    labelFr: item?.name ?? itemId,
    detailFr: fallbackDetailFr,
  };
}

function formatPaceMmSs(sec: number): string {
  const safe = Math.max(120, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}/km`;
}

export interface PilotFamilyResolverContext {
  slug: string;
  spec: ActivityProfileSpec;
  env: ActivityEnvironmentSnapshot;
  capture: { archetype: CaptureArchetype; labelFr: string; hintFr: string };
}

/**
 * Résolveur ultra-spécialisé pour les 3 familles pilotes (25 activités complètes) :
 * - Neige & Grand Froid (`snow_winter` — 8 disciplines)
 * - Course, Trail & Athlétisme (`running_trail` — 7 disciplines)
 * - Vélo, Gravel, VTT & Mobilité (`cycling_mobility` — 10 disciplines)
 *
 * Garantit zéro fallback générique, un instrument SVG dédié, 4 tuiles sur-mesure,
 * un calculateur physique interactif et un contexte de sécurité/capteurs/matériel propre.
 */
export function resolvePilotThreeFamiliesBriefing(
  ctx: PilotFamilyResolverContext,
): PolymorphicActivityBriefing | null {
  const { slug, spec, env, capture } = ctx;
  const familyId = spec.identity.familyId;

  if (
    familyId !== 'snow_winter' &&
    familyId !== 'running_trail' &&
    familyId !== 'cycling_mobility'
  ) {
    return null;
  }

  const tempC = env.tempC ?? (familyId === 'snow_winter' ? -3 : 15);
  const rh = env.humidityPct ?? 58;
  const windKmh = env.windKmh ?? 12;
  const gustKmh = env.windGustKmh ?? Math.round(windKmh * 1.35);
  const rain24 = env.precipLast24hMm ?? 0;
  const rain72 = env.precipLast72hMm ?? rain24;
  const clouds = env.cloudCoverPct ?? 30;
  const aqi = env.aqiEu ?? 22;
  const realElevationM = env.elevationM;
  const realFreezingM = env.freezingLevelM;
  const realSnowDepthCm = env.snowDepthCm;
  const realVisibilityM = env.visibilityM;
  const realSoilMoisture = env.soilMoistureM3;
  const realWindDirDeg = env.windDirectionDeg;
  const realPressureHpa = env.surfacePressureHpa;

  // =========================================================================
  // FAMILLE 1 : NEIGE & GRAND FROID (`snow_winter` — 8 disciplines)
  // =========================================================================
  if (familyId === 'snow_winter') {
    const bera = env.beraLevel ?? 2;
    const slope = env.plannedMaxSlopeDeg ?? (slug === 'snowshoeing' ? 24 : 32);
    const avy = evaluateAvalancheAndRadiativeRefreeze({
      beraLevel: bera,
      plannedMaxSlopeDeg: slope,
      nightTempC: Math.min(tempC - 4, -2),
      nightCloudCoverPct: clouds,
    });
    const maxSafeSlope = avy.maxRecommendedSlopeDeg;
    const refreezeQuality = avy.refreezeQualityFr.split('(')[0].trim();
    const winterRaw = computeSnowpackAndWinterReadiness({
      tempC,
      windKmh,
      cloudCoverPct: clouds,
      baseAltitudeM:
        realElevationM ??
        (slug === 'nordic_ski' ? 1250 : slug === 'polar_pulka_mushing' ? 600 : 1850),
      beraLevel: bera,
    });
    const winter = {
      ...winterRaw,
      isotherm0m: typeof realFreezingM === 'number' ? realFreezingM : winterRaw.isotherm0m,
      goggleCategoryFr:
        typeof realVisibilityM === 'number' && realVisibilityM < 1800
          ? `Écran Cat. 1 Jour blanc (visi ${Math.round(realVisibilityM)} m)`
          : winterRaw.goggleCategoryFr,
    };
    const snowDepthNote =
      typeof realSnowDepthCm === 'number' && realSnowDepthCm > 0
        ? ` · Neige ${realSnowDepthCm} cm`
        : '';

    const isBackcountry =
      slug === 'ski_touring' ||
      slug === 'splitboard' ||
      slug === 'snowshoeing' ||
      slug === 'polar_pulka_mushing';

    const instrumentKind: VisualInstrumentKind = isBackcountry
      ? 'snow_bera_rose'
      : 'snow_isotherm_glide';

    if (slug === 'ski_touring') {
      const tiles: [
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
      ] = [
        {
          id: 'conditions',
          titleFr: `BERA ${bera}/5 · Max ${maxSafeSlope}°`,
          subtitleFr: `Iso 0°C ${winter.isotherm0m} m · ${winter.springCornWindowFr.split(' ')[0]}`,
          icon: 'snowflake',
          tone: avy.status === 'veto_red' ? 'red' : avy.status === 'caution_amber' ? 'amber' : 'sky',
        },
        {
          id: 'devices',
          titleFr: 'DVA >30 cm du tel',
          subtitleFr: 'Alti baro · Montre & FC',
          icon: 'radio',
          tone: 'amber',
        },
        {
          id: 'gear',
          titleFr: 'DVA, Pelle & Sonde',
          subtitleFr: 'Peaux, couteaux · Piles >70%',
          icon: 'backpack',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'PGHM 112 · Tétras',
          subtitleFr: 'Auto-pause OFF · Offline MNT',
          icon: 'shield',
          tone: avy.status === 'veto_red' ? 'red' : 'green',
        },
      ];

      return {
        slugId: slug,
        labelFr: spec.identity.labelFr,
        captureArchetype: capture.archetype,
        captureArchetypeLabelFr: capture.labelFr,
        captureArchetypeHintFr: capture.hintFr,
        forbiddenMetrics: ['min_per_km'],
        instrumentKind,
        instrumentData: {
          beraLevel: bera,
          maxSlopeDeg: maxSafeSlope,
          plannedSlopeDeg: slope,
          isotherm0m: winter.isotherm0m,
          windChillC: winter.windChillC,
          dangerousAspects: bera >= 3 ? ['N', 'NE', 'NW', 'E'] : ['N', 'NE'],
        },
        preflightTiles: tiles,
        spotConditionBadge: {
          labelFr: `BERA ${bera}/5 · Plafond ${maxSafeSlope}° · Iso ${winter.isotherm0m} m`,
          status: avy.status,
          numericBadge: `Ressenti ${winter.windChillC} °C`,
        },
        liveEyePreview: {
          titleFr: 'Nivologie 3×3 & Munter',
          subtitleFr: `${winter.springCornWindowFr}${snowDepthNote}${realElevationM !== undefined ? ` · Alt. ${realElevationM} m` : ''}`,
          specialMode: 'snow_bera_munter',
          metrics: [
            { label: 'Indice BERA', value: `${bera} / 5` },
            { label: 'Plafond Munter', value: `< ${maxSafeSlope}°` },
            { label: 'Isotherme 0 °C', value: `${winter.isotherm0m} m` },
            {
              label: typeof realSnowDepthCm === 'number' ? 'Neige au sol' : 'Regel nocturne',
              value:
                typeof realSnowDepthCm === 'number'
                  ? `${realSnowDepthCm} cm`
                  : refreezeQuality,
            },
          ],
        },
        gearOfTheDayPill: resolveGear(
          'dva_3_antennes',
          `Check DVA alcalines >70 % + Pelle métal UIAA + Sonde ≥240 cm · ${winter.waxNameFr}`,
        ),
        sessionPrimaryKpis: ['VAM (m/h)', 'Altitude (m)', 'Pente (°)'],
        safetyRedFlagBanner: {
          status: avy.status === 'optimal_green' ? 'caution_amber' : avy.status,
          titleFr: avy.headlineFr,
          detailFr:
            'Éloigner téléphone / aimant MagSafe à >30 cm du DVA (50 cm en recherche). Respecter les Zones de Quiétude Tétras-lyre.',
          system0Veto: avy.status === 'veto_red',
        },
        communitySpotPulse: [
          'Poudre froide 5★',
          'Moquette revenue',
          'Couteaux requis',
          'Woum / Plaque vue',
        ],
        shareTrophyCard: {
          badgeTitleFr: 'Trace Ski de Rando',
          primaryStatLabelFr: 'D+ & VAM (m/h)',
          secondaryStatLabelFr: 'Cotation Toponeige & Neige',
        },
        specialtyContext: {
          familyCockpitTitleFr: 'Instrumentation Backcountry',
          familyCockpitMetrics: [
            { label: 'Plafond Munter', value: `< ${maxSafeSlope}°` },
            { label: 'Iso 0 °C', value: `${winter.isotherm0m} m` },
            { label: 'Ressenti', value: `${winter.windChillC} °C` },
          ],
          deviceAdviceFr:
            'Porter le téléphone dans la poche de cuisse opposée au DVA (>30 cm) pour éviter toute interférence MagSafe sur 457 kHz.',
          safetyChecklistFr: [
            'Double-check DVA émission + réception de tout le groupe au parking',
            'Piles alcalines DVA ≥ 70 % (jamais de rechargeables NiMH au froid)',
            'Distances de délestage 10 m en montée · Descente 1 par 1',
            'Contournement Zones de Quiétude Faune Sauvage (Tétras-lyre)',
          ],
          wearRuleFr: 'Piles DVA alcalines ≥ 70 % · Encollage peaux & affûtage carres chaque saison',
          emergencyNumber: { label: 'PGHM / 112', tel: 'tel://112' },
        },
      };
    }

    if (slug === 'splitboard') {
      const tiles: [
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
      ] = [
        {
          id: 'conditions',
          titleFr: `BERA ${bera}/5 · 0 piège plat`,
          subtitleFr: `Pente max ${maxSafeSlope}° · Descente >8%`,
          icon: 'snowflake',
          tone: avy.status === 'veto_red' ? 'red' : 'sky',
        },
        {
          id: 'devices',
          titleFr: 'Chrono Tour ↔ Ride',
          subtitleFr: 'DVA >30 cm · Montre & VAM',
          icon: 'timer',
          tone: 'amber',
        },
        {
          id: 'gear',
          titleFr: 'Couteaux Split & Pucks',
          subtitleFr: 'Bâtons 3 brins · Voile strap',
          icon: 'backpack',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Tree Wells & BERA',
          subtitleFr: 'Binôme à vue · Sifflet col',
          icon: 'shield',
          tone: avy.status === 'veto_red' ? 'red' : 'amber',
        },
      ];

      return {
        slugId: slug,
        labelFr: spec.identity.labelFr,
        captureArchetype: capture.archetype,
        captureArchetypeLabelFr: capture.labelFr,
        captureArchetypeHintFr: capture.hintFr,
        forbiddenMetrics: ['min_per_km'],
        instrumentKind,
        instrumentData: {
          beraLevel: bera,
          maxSlopeDeg: maxSafeSlope,
          plannedSlopeDeg: slope,
          isotherm0m: winter.isotherm0m,
          windChillC: winter.windChillC,
          dangerousAspects: bera >= 3 ? ['N', 'NE', 'NW', 'W'] : ['N', 'NW'],
        },
        preflightTiles: tiles,
        spotConditionBadge: {
          labelFr: `Split-Friendly · BERA ${bera}/5 · Retour sans plat`,
          status: avy.status,
          numericBadge: `Max ${maxSafeSlope}°`,
        },
        liveEyePreview: {
          titleFr: 'Manteau, Pentes & Pièges Plats',
          subtitleFr: 'Détecteur de faux-plats < 4 % & dévers glacés',
          specialMode: 'snow_bera_munter',
          metrics: [
            { label: 'Indice BERA', value: `${bera} / 5` },
            { label: 'Plafond Munter', value: `< ${maxSafeSlope}°` },
            { label: 'Pièges plats (<4%)', value: '0 section >300 m' },
            { label: 'Neige / Regel', value: refreezeQuality },
          ],
        },
        gearOfTheDayPill: resolveGear(
          'couteaux_larges_splitboard',
          'Couteaux larges Split + Bâtons Z-pole 3 brins + Grattoir pucks + Voile strap',
        ),
        sessionPrimaryKpis: ['VAM (m/h)', 'Altitude (m)', 'Transition (s)'],
        safetyRedFlagBanner: {
          status: avy.status === 'optimal_green' ? 'caution_amber' : avy.status,
          titleFr: 'Splitboard · BERA + Risque Tree Wells forêt',
          detailFr:
            'Rider à vue en forêt profonde (pieds liés) + DVA éloigné >30 cm du téléphone MagSafe.',
          system0Veto: avy.status === 'veto_red',
        },
        communitySpotPulse: [
          'Glisse jusqu’au parking',
          'Long plat pénible',
          'Dévers glacé (couteaux)',
          'Poudre sapins (Tree Wells)',
        ],
        shareTrophyCard: {
          badgeTitleFr: 'Session Splitboard',
          primaryStatLabelFr: 'D+ & Descente continue',
          secondaryStatLabelFr: 'Temps Transition Tour↔Ride',
        },
        specialtyContext: {
          familyCockpitTitleFr: 'Cockpit Splitboard',
          familyCockpitMetrics: [
            { label: 'BERA', value: `${bera}/5` },
            { label: 'Plafond', value: `< ${maxSafeSlope}°` },
            { label: 'Iso 0 °C', value: `${winter.isotherm0m} m` },
          ],
          deviceAdviceFr:
            'Poche cuisse opposée au DVA (>30 cm) + chrono transition au sommet (objectif < 3 min 30 s).',
          safetyChecklistFr: [
            'Vérifier serrage pucks & clips avant la descente + grattoir givre',
            'Sifflet accessible au col (Tree Wells en forêt profonde)',
            'Double-check DVA groupe + piles alcalines ≥ 70 %',
          ],
          wearRuleFr: 'Contrôler visserie fixations Spark/Karakoram & colle peaux avant sortie',
          emergencyNumber: { label: 'PGHM / 112', tel: 'tel://112' },
        },
      };
    }

    if (slug === 'alpine_ski' || slug === 'snowboard') {
      const isBoard = slug === 'snowboard';
      const tiles: [
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
      ] = [
        {
          id: 'conditions',
          titleFr: `Iso ${winter.isotherm0m} m · ${clouds >= 75 ? 'Jour blanc' : 'Bonne visi'}`,
          subtitleFr: `${winter.waxNameFr} · Ressenti ${winter.windChillC}°C`,
          icon: 'snowflake',
          tone: clouds >= 75 ? 'amber' : 'sky',
        },
        {
          id: 'devices',
          titleFr: 'Auto-Remontées ON',
          subtitleFr: 'Détecte télésièges & runs',
          icon: 'watch',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: isBoard ? 'Protections & Fart' : 'Masque & Carres',
          subtitleFr: winter.goggleCategoryFr,
          icon: 'eye',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: isBoard ? 'Tree Wells & Pistes' : 'Secours Pisteurs',
          subtitleFr: 'Balise groupe · 112 station',
          icon: 'shield',
          tone: bera >= 4 ? 'red' : 'green',
        },
      ];

      return {
        slugId: slug,
        labelFr: spec.identity.labelFr,
        captureArchetype: capture.archetype,
        captureArchetypeLabelFr: capture.labelFr,
        captureArchetypeHintFr: capture.hintFr,
        forbiddenMetrics: ['min_per_km'],
        instrumentKind,
        instrumentData: {
          isotherm0m: winter.isotherm0m,
          windChillC: winter.windChillC,
          waxNameFr: winter.waxNameFr,
          waxColorHex: winter.waxColorHex,
          cloudCoverPct: clouds,
          goggleCatFr: clouds >= 75 ? 'Cat. 1' : clouds >= 35 ? 'Cat. 2' : 'Cat. 3',
        },
        preflightTiles: tiles,
        spotConditionBadge: {
          labelFr: isBoard
            ? `Ride Station · Iso ${winter.isotherm0m} m · ${clouds >= 75 ? 'Jour blanc' : 'Visi claire'}`
            : `Pistes & Carving · Iso ${winter.isotherm0m} m · ${winter.waxNameFr}`,
          status: winter.status,
          numericBadge: `${winter.windChillC} °C ressenti`,
        },
        liveEyePreview: {
          titleFr: isBoard ? 'Glisse, Fartage & Visibilité' : 'Domaine, Neige & Fartage',
          subtitleFr: `${winter.goggleCategoryFr} · Séparation auto remontées / descentes`,
          specialMode: 'snow_wax_temp',
          metrics: [
            { label: 'Fart conseillé', value: winter.waxNameFr },
            { label: 'Écran masque', value: clouds >= 75 ? 'Cat. 1 Jaune' : clouds >= 35 ? 'Cat. 2 Photo' : 'Cat. 3 Soleil' },
            { label: 'Isotherme 0 °C', value: `${winter.isotherm0m} m` },
            { label: 'Wind Chill', value: `${winter.windChillC} °C` },
          ],
        },
        gearOfTheDayPill: resolveGear(
          isBoard ? 'pantalon_alpinisme_ski' : 'masque_ski_jour_blanc',
          isBoard
            ? `${winter.goggleCategoryFr} · ${winter.waxNameFr} · Protège-poignets & casque`
            : `${winter.goggleCategoryFr} · ${winter.waxNameFr} · Carres 88–89°`,
        ),
        sessionPrimaryKpis: ['D− Descente (m)', 'Vitesse max (km/h)', 'Runs'],
        safetyRedFlagBanner: {
          status: bera >= 4 ? 'veto_red' : clouds >= 75 ? 'caution_amber' : 'optimal_green',
          titleFr:
            clouds >= 75
              ? 'Visibilité Jour Blanc · Privilégier les pistes en forêt'
              : `Hors-piste proximité : BERA ${bera}/5`,
          detailFr: isBoard
            ? 'Ne jamais s’engager en bord de piste non balisé sans DVA/Pelle/Sonde et binôme à vue (Tree Wells).'
            : 'Règles FIS priorité aval · DVA obligatoire dès que l’on quitte les jalons de piste.',
          system0Veto: false,
        },
        communitySpotPulse: isBoard
          ? ['Poudre bords de piste', 'Neige damée grip', 'Jour blanc sommet', 'Queues télésièges OK']
          : ['Billard damé matin', 'Plaques verglas', 'Jour blanc crêtes', 'Soupe bas station'],
        shareTrophyCard: {
          badgeTitleFr: isBoard ? 'Journée Snowboard' : 'Journée Ski Alpin',
          primaryStatLabelFr: 'D− Cumulé (hors remontées)',
          secondaryStatLabelFr: 'Nombre de descentes & Vmax',
        },
        specialtyContext: {
          familyCockpitTitleFr: isBoard ? 'Compteur Runs Snowboard' : 'Compteur Runs Ski Alpin',
          familyCockpitMetrics: [
            { label: 'Fart', value: winter.waxNameFr },
            { label: 'Iso 0 °C', value: `${winter.isotherm0m} m` },
            { label: 'Masque', value: clouds >= 75 ? 'Cat. 1' : clouds >= 35 ? 'Cat. 2' : 'Cat. 3' },
          ],
          deviceAdviceFr:
            'Garder le téléphone dans une poche intérieure chaude (batterie Li-Ion protégée du gel) : détection automatique des remontées.',
          safetyChecklistFr: [
            'Numéro secours pisteurs de la station enregistré + 112',
            'Casque ajusté + écran adapté à la nébulosité du jour',
            'En cas de hors-piste : triptyque DVA/Pelle/Sonde obligatoire',
          ],
          wearRuleFr: 'Fartage semelle toutes les 4–6 sorties · Affûtage carres toutes les 8 sorties',
          emergencyNumber: { label: 'Pisteurs / 112', tel: 'tel://112' },
        },
      };
    }

    if (slug === 'nordic_ski') {
      const tiles: [
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
      ] = [
        {
          id: 'conditions',
          titleFr: winter.waxNameFr,
          subtitleFr: `Neige ${(tempC - 1.5).toFixed(0)}°C · ${winter.waxRangeFr}`,
          icon: 'snowflake',
          tone: 'sky',
        },
        {
          id: 'devices',
          titleFr: 'Cardio BLE & Montre',
          subtitleFr: 'Zones FC · Cadence poussée',
          icon: 'activity',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: 'Skating / Classic & Fart',
          subtitleFr: 'Chaussettes chaudes · Gants fins',
          icon: 'backpack',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: `Ressenti ${winter.windChillC}°C`,
          subtitleFr: 'Hydratation tiède · Boucles nordiques',
          icon: 'shield',
          tone: winter.windChillC <= -12 ? 'amber' : 'green',
        },
      ];

      return {
        slugId: slug,
        labelFr: spec.identity.labelFr,
        captureArchetype: capture.archetype,
        captureArchetypeLabelFr: capture.labelFr,
        captureArchetypeHintFr: capture.hintFr,
        forbiddenMetrics: [],
        instrumentKind,
        instrumentData: {
          isotherm0m: winter.isotherm0m,
          windChillC: winter.windChillC,
          waxNameFr: winter.waxNameFr,
          waxColorHex: winter.waxColorHex,
          cloudCoverPct: clouds,
          goggleCatFr: winter.waxRangeFr,
        },
        preflightTiles: tiles,
        spotConditionBadge: {
          labelFr: `${winter.waxNameFr} (${winter.waxRangeFr}) · Glisse ${tempC <= -2 ? 'rapide' : 'humide'}`,
          status: winter.status,
          numericBadge: `Ressenti ${winter.windChillC} °C`,
        },
        liveEyePreview: {
          titleFr: 'Fartage Glisse & Retenue Nordique',
          subtitleFr: `Neige estimée ${(tempC - 1.5).toFixed(1)} °C · Skating & Classique`,
          specialMode: 'snow_wax_temp',
          metrics: [
            { label: 'Fart glisse', value: winter.waxNameFr },
            { label: 'Plage neige', value: winter.waxRangeFr },
            { label: 'Wind Chill', value: `${winter.windChillC} °C` },
            { label: 'Vent plateau', value: `${Math.round(windKmh)} km/h` },
          ],
        },
        gearOfTheDayPill: resolveGear(
          'chaussettes_ski_grand_froid',
          `${winter.waxNameFr} (${winter.waxRangeFr}) · Ceinture thermos isotherme · Lunettes claires`,
        ),
        sessionPrimaryKpis: ['Allure (min/km)', 'Distance (km)', 'Zone FC'],
        safetyRedFlagBanner: {
          status: winter.windChillC <= -15 ? 'caution_amber' : 'optimal_green',
          titleFr:
            winter.windChillC <= -15
              ? `Grand froid plateau (${winter.windChillC} °C) · Protéger voies aériennes`
              : 'Domaine nordique prêt · Respecter les rails Classique',
          detailFr:
            'Ne jamais marcher ni patiner dans les deux traces parallèles Classique. Ceinture thermos anti-gel conseillée.',
          system0Veto: false,
        },
        communitySpotPulse: [
          'Damage frais 5★',
          'Rails glacés rapides',
          'Neige collante (Klister)',
          'Vent fort sur le plateau',
        ],
        shareTrophyCard: {
          badgeTitleFr: 'Sortie Ski de Fond',
          primaryStatLabelFr: 'Distance & Allure (/km)',
          secondaryStatLabelFr: 'Glisse & Zone Cardiaque',
        },
        specialtyContext: {
          familyCockpitTitleFr: 'Télémétrie Nordique',
          familyCockpitMetrics: [
            { label: 'Fart', value: winter.waxNameFr },
            { label: 'Neige', value: `${(tempC - 1.5).toFixed(0)} °C` },
            { label: 'Ressenti', value: `${winter.windChillC} °C` },
          ],
          deviceAdviceFr:
            'Ceinture cardio BLE Polar/Garmin recommandée : l’effort nordique sollicite 90 % de la masse musculaire.',
          safetyChecklistFr: [
            'Boisson chaude/tiède en ceinture isotherme (les tubes de poches à eau gèlent sous −4 °C)',
            'Protection vent visage & mains fines respirantes',
            'Horaire de fermeture des pistes nordiques vérifié',
          ],
          wearRuleFr: 'Brossage & fartage à chaud tous les 60–80 km pour préserver la semelle P-Tex',
          emergencyNumber: { label: 'Secours 112', tel: 'tel://112' },
        },
      };
    }

    if (slug === 'snowshoeing') {
      const tiles: [
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
      ] = [
        {
          id: 'conditions',
          titleFr: `BERA ${bera}/5 · Pentes <30°`,
          subtitleFr: `Iso ${winter.isotherm0m} m · ${winter.windChillC}°C`,
          icon: 'snowflake',
          tone: bera >= 4 ? 'red' : 'sky',
        },
        {
          id: 'devices',
          titleFr: 'GPS Hors-Ligne & Baro',
          subtitleFr: 'Trace & brouillard crêtes',
          icon: 'compass',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: 'Raquettes & Bâtons',
          subtitleFr: 'Cales montée · Guêtres & Thermos',
          icon: 'backpack',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Zones Faune & DVA',
          subtitleFr: 'Tétras-lyre · 112 montagne',
          icon: 'shield',
          tone: bera >= 3 ? 'amber' : 'green',
        },
      ];

      return {
        slugId: slug,
        labelFr: spec.identity.labelFr,
        captureArchetype: capture.archetype,
        captureArchetypeLabelFr: capture.labelFr,
        captureArchetypeHintFr: capture.hintFr,
        forbiddenMetrics: ['min_per_km'],
        instrumentKind,
        instrumentData: {
          beraLevel: bera,
          maxSlopeDeg: Math.min(30, maxSafeSlope),
          plannedSlopeDeg: Math.min(slope, 28),
          isotherm0m: winter.isotherm0m,
          windChillC: winter.windChillC,
          dangerousAspects: ['N', 'NE', 'NW'],
        },
        preflightTiles: tiles,
        spotConditionBadge: {
          labelFr: `Raquettes · BERA ${bera}/5 · Rester <30° · Iso ${winter.isotherm0m} m`,
          status: bera >= 4 ? 'veto_red' : bera === 3 ? 'caution_amber' : 'optimal_green',
          numericBadge: `${winter.windChillC} °C ressenti`,
        },
        liveEyePreview: {
          titleFr: 'Portance Neige & Sécurité Pentes',
          subtitleFr: 'Itinéraires boisés protégés · Plafond strict < 30°',
          specialMode: 'snow_bera_munter',
          metrics: [
            { label: 'BERA secteur', value: `${bera} / 5` },
            { label: 'Pente max raquettes', value: '< 30°' },
            { label: 'Isotherme 0 °C', value: `${winter.isotherm0m} m` },
            { label: 'Wind Chill', value: `${winter.windChillC} °C` },
          ],
        },
        gearOfTheDayPill: resolveGear(
          'raquettes_a_neige_pulka',
          'Raquettes à crampons + Bâtons rondelles larges neige + Guêtres + Thermos chaud',
        ),
        sessionPrimaryKpis: ['D+ (m)', 'Distance (km)', 'Altitude (m)'],
        safetyRedFlagBanner: {
          status: bera >= 3 ? 'caution_amber' : 'optimal_green',
          titleFr:
            bera >= 3
              ? 'BERA ≥ 3 · Éviter les fonds de vallon dominés par des pentes >30°'
              : 'Progression douce · Respecter les Zones de Quiétude Faune',
          detailFr:
            'En raquettes on n’échappe pas à une coulée : privilégier crêtes douces et forêts claires, DVA dès sortie hors-itinéraire balisé.',
          system0Veto: bera >= 5,
        },
        communitySpotPulse: [
          'Trace déjà faite',
          'Poudreuse profonde',
          'Croûte portante',
          'Neige dure (crampons)',
        ],
        shareTrophyCard: {
          badgeTitleFr: 'Rando Raquettes',
          primaryStatLabelFr: 'D+ & Distance Hivernale',
          secondaryStatLabelFr: 'Altitude maximale',
        },
        specialtyContext: {
          familyCockpitTitleFr: 'Boussole Raquettes Hiver',
          familyCockpitMetrics: [
            { label: 'Plafond', value: '< 30°' },
            { label: 'Iso 0 °C', value: `${winter.isotherm0m} m` },
            { label: 'Ressenti', value: `${winter.windChillC} °C` },
          ],
          deviceAdviceFr:
            'Carte topographique hors-ligne indispensable : le brouillard hivernal efface tous les repères en 5 minutes.',
          safetyChecklistFr: [
            'Rester sous 30° de pente et hors des couloirs d’écoulement amont',
            'Contourner strictement les zones Tétras-lyre / Chamois',
            'Couverture de survie + couche chaude doudoune pour les pauses',
          ],
          wearRuleFr: 'Vérifier les sangles plastique & crampons acier avant départ par grand froid',
          emergencyNumber: { label: 'PGHM / 112', tel: 'tel://112' },
        },
      };
    }

    if (slug === 'snowkite_speedriding') {
      const windKnots = Math.max(1, Math.round(windKmh / 1.852));
      const gustKnots = Math.max(windKnots, Math.round(gustKmh / 1.852));
      const sizing = computeWindFoilKiteSizing({
        windKnots,
        gustKnots,
        isOffshoreWind: false,
      });
      const kiteLabel = `${sizing.kiteSizeM2} m²`;
      const tiles: [
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
      ] = [
        {
          id: 'conditions',
          titleFr: `${windKnots}–${gustKnots} nds · Aile ${kiteLabel}`,
          subtitleFr: `BERA ${bera}/5 · Vent col`,
          icon: 'wind',
          tone: sizing.status === 'veto_red' ? 'red' : 'sky',
        },
        {
          id: 'devices',
          titleFr: 'Montre & Vitesse nds',
          subtitleFr: 'Trace vol / glisse · FC',
          icon: 'watch',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: `Aile ${kiteLabel} & DVA`,
          subtitleFr: 'Harnais, coupe-lignes, casque',
          icon: 'backpack',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Lignes HT & Crêtes',
          subtitleFr: 'Largage rapide · PGHM 112',
          icon: 'shield',
          tone: sizing.gustSpreadKnots >= 10 ? 'amber' : 'green',
        },
      ];

      return {
        slugId: slug,
        labelFr: spec.identity.labelFr,
        captureArchetype: capture.archetype,
        captureArchetypeLabelFr: capture.labelFr,
        captureArchetypeHintFr: capture.hintFr,
        forbiddenMetrics: ['min_per_km'],
        instrumentKind,
        instrumentData: {
          isotherm0m: winter.isotherm0m,
          windChillC: winter.windChillC,
          waxNameFr: `Aile ${kiteLabel}`,
          waxColorHex: '#2C4C5E',
          cloudCoverPct: clouds,
          goggleCatFr: `${windKnots}–${gustKnots} nds`,
        },
        preflightTiles: tiles,
        spotConditionBadge: {
          labelFr: `Snowkite · ${windKnots}–${gustKnots} nds · ${kiteLabel}`,
          status: sizing.status,
          numericBadge: `BERA ${bera}/5`,
        },
        liveEyePreview: {
          titleFr: 'Aérologie Col & Dimensionnement Aile',
          subtitleFr: sizing.warningFr ?? `Aile conseillée ${kiteLabel} · Vent stable`,
          specialMode: 'snow_bera_munter',
          metrics: [
            { label: 'Vent / Rafales', value: `${windKnots} / ${gustKnots} nds` },
            { label: 'Surface aile', value: kiteLabel },
            { label: 'BERA massif', value: `${bera} / 5` },
            { label: 'Wind Chill', value: `${winter.windChillC} °C` },
          ],
        },
        gearOfTheDayPill: resolveGear(
          'aile_kitesurf_gonflable',
          `Aile ${kiteLabel} (caissons/boudins) + Coupe-lignes + DVA + Casque`,
        ),
        sessionPrimaryKpis: ['Vitesse (km/h)', 'D+ Tracté (m)', 'Vent (nds)'],
        safetyRedFlagBanner: {
          status: sizing.status,
          titleFr: 'Repérage lignes haute tension & rotors sous le vent obligatoire',
          detailFr:
            'Tester le système de largage rapide gelé avant décollage. Ne jamais décoller sous un rotor de crête.',
          system0Veto: sizing.status === 'veto_red',
        },
        communitySpotPulse: [
          'Vent laminaire col',
          'Rafales / Rotor crête',
          'Poudreuse portante',
          'Neige glacée / Cailloux',
        ],
        shareTrophyCard: {
          badgeTitleFr: 'Session Snowkite',
          primaryStatLabelFr: 'Distance & Vmax Glisse',
          secondaryStatLabelFr: 'D+ Tracté & Vent',
        },
        specialtyContext: {
          familyCockpitTitleFr: 'Aérologie Snowkite',
          familyCockpitMetrics: [
            { label: 'Vent', value: `${windKnots} nds` },
            { label: 'Aile', value: kiteLabel },
            { label: 'BERA', value: `${bera}/5` },
          ],
          deviceAdviceFr:
            'Garder le téléphone loin du DVA (>30 cm) et à l’abri du vent glacial dans une poche zippée.',
          safetyChecklistFr: [
            'Distance de sécurité > 3× longueur de lignes de toute route ou ligne électrique',
            'Test largage rapide + coupe-lignes accessible avec gants',
            'DVA activé si évolution sur reliefs avalancheux',
          ],
          wearRuleFr: 'Contrôler bridages, poulies et coutures bord d’attaque avant chaque session',
          emergencyNumber: { label: 'PGHM / 112', tel: 'tel://112' },
        },
      };
    }

    // polar_pulka_mushing
    const polarChill = Math.min(winter.windChillC, -12);
    const tiles: [
      PreFlightCustomTileSpec,
      PreFlightCustomTileSpec,
      PreFlightCustomTileSpec,
      PreFlightCustomTileSpec,
    ] = [
      {
        id: 'conditions',
        titleFr: `Wind Chill ${polarChill}°C`,
        subtitleFr: polarChill <= -22 ? 'Vigilance gelures <10 min' : 'Froid sec polaire',
        icon: 'snowflake',
        tone: polarChill <= -22 ? 'red' : 'amber',
      },
      {
        id: 'devices',
        titleFr: 'Batteries au chaud',
        subtitleFr: 'Mode avion · Balise sat.',
        icon: 'battery',
        tone: 'amber',
      },
      {
        id: 'gear',
        titleFr: 'Pulka, Harnais & Réchaud',
        subtitleFr: 'Essence C · Duvet -25°C',
        icon: 'backpack',
        tone: 'green',
      },
      {
        id: 'safety',
        titleFr: 'Abri & Secours Polaire',
        subtitleFr: 'Boussole · Balise SOS 112',
        icon: 'shield',
        tone: polarChill <= -22 ? 'red' : 'green',
      },
    ];

    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['min_per_km'],
      instrumentKind,
      instrumentData: {
        beraLevel: bera,
        maxSlopeDeg: 25,
        plannedSlopeDeg: 14,
        isotherm0m: 0,
        windChillC: polarChill,
        dangerousAspects: ['N', 'NE', 'E', 'NW'],
      },
      preflightTiles: tiles,
      spotConditionBadge: {
        labelFr: `Expédition Pulka · Ressenti ${polarChill} °C · Vent ${Math.round(windKmh)} km/h`,
        status: polarChill <= -25 ? 'veto_red' : 'caution_amber',
        numericBadge: polarChill <= -22 ? 'Risque gelure' : 'Grand froid',
      },
      liveEyePreview: {
        titleFr: 'Indice Gelures & Autonomie Polaire',
        subtitleFr: 'Bilan thermique · Batteries & carburant liquide (Essence C)',
        specialMode: 'snow_wax_temp',
        metrics: [
          { label: 'Wind Chill', value: `${polarChill} °C` },
          { label: 'Fart glisse pulka', value: winter.waxNameFr },
          { label: 'Vent plateau', value: `${Math.round(windKmh)} km/h` },
          { label: 'Iso 0 °C', value: '0 m (gel permanent)' },
        ],
      },
      gearOfTheDayPill: resolveGear(
        'pulka_expedition_brancards',
        'Pulka + Brancards rigides + Réchaud multi-carburant + Moufles duvet + Thermos',
      ),
      sessionPrimaryKpis: ['Distance (km)', 'Cap (°)', 'Autonomie (j)'],
      safetyRedFlagBanner: {
        status: polarChill <= -22 ? 'veto_red' : 'caution_amber',
        titleFr:
          polarChill <= -22
            ? 'Alerte Gelures Faciales & Extrémités (< 10 min exposé)'
            : 'Gestion transpiration stricte : ne jamais transpirer sous −15 °C',
        detailFr:
          'Conserver téléphone, batteries et cartouche GPS contre la peau. Vérifier la peau du binôme (nez, joues) toutes les 30 min.',
        system0Veto: polarChill <= -38,
      },
      communitySpotPulse: [
        'Trace pulka portante',
        'Sastrugis durs',
        'Whiteout / Jour blanc',
        'Refuge hiver ouvert',
      ],
      shareTrophyCard: {
        badgeTitleFr: 'Raid Nordique Pulka',
        primaryStatLabelFr: 'Kilomètres tractés',
        secondaryStatLabelFr: 'Température minimale subie',
      },
      specialtyContext: {
        familyCockpitTitleFr: 'Navigation Expédition Polaire',
        familyCockpitMetrics: [
          { label: 'Wind Chill', value: `${polarChill} °C` },
          { label: 'Vent', value: `${Math.round(windKmh)} km/h` },
          { label: 'Carburant', value: 'Essence C' },
        ],
        deviceAdviceFr:
          'Mode avion actif + téléphone contre le torse : le froid divisera par 3 l’autonomie Li-Ion en poche externe.',
        safetyChecklistFr: [
          'Check visage binôme (taches blanches gelures) toutes les 30 minutes',
          'Brancards rigides vérifiés + sangle de rechange pulka',
          'Balise satellite bidirectionnelle testée avant départ',
        ],
        wearRuleFr: 'Vérifier rivets brancards, goupilles harnais et joints pompe réchaud avant raid',
        emergencyNumber: { label: 'SOS / 112', tel: 'tel://112' },
      },
    };
  }

  // =========================================================================
  // FAMILLE 2 : COURSE, TRAIL & ATHLÉTISME (`running_trail` — 7 disciplines)
  // =========================================================================
  if (familyId === 'running_trail') {
    if (slug === 'track_athletics') {
      const lane = Math.max(1, Math.min(8, Math.round(env.trackLane ?? 1)));
      const lapDistanceM = computeTrackLaneDistanceM(lane);
      const deltaVsLane1M = Number((lapDistanceM - 400).toFixed(1));
      const windMs = Number((windKmh / 3.6).toFixed(1));
      const tiles: [
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
      ] = [
        {
          id: 'conditions',
          titleFr: `Couloir ${lane} · ${lapDistanceM} m`,
          subtitleFr: `Vent ligne droite ${windMs} m/s`,
          icon: 'timer',
          tone: windMs > 5 ? 'amber' : 'sky',
        },
        {
          id: 'devices',
          titleFr: 'LAP Manuel · Sans pause',
          subtitleFr: 'Chrono dixièmes · Cardio BLE',
          icon: 'watch',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: 'Pointes 6 mm Tartan',
          subtitleFr: 'Ou Racing Flat · Usure 300 km',
          icon: 'backpack',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Éthique Couloir 1 & DAE',
          subtitleFr: 'Récup couloirs 4–8 · 112',
          icon: 'shield',
          tone: 'green',
        },
      ];

      return {
        slugId: slug,
        labelFr: spec.identity.labelFr,
        captureArchetype: capture.archetype,
        captureArchetypeLabelFr: capture.labelFr,
        captureArchetypeHintFr: capture.hintFr,
        forbiddenMetrics: ['elev_gain_dplus', 'km_per_h_primary'],
        instrumentKind: 'running_track_oval',
        instrumentData: {
          trackLane: lane,
          lapDistanceM,
          windMs,
          windKmh,
        },
        preflightTiles: tiles,
        spotConditionBadge: {
          labelFr: `Couloir ${lane} (${lapDistanceM} m) · Vent ${windMs} m/s`,
          status: windMs > 6.5 ? 'caution_amber' : 'optimal_green',
          numericBadge: `+${deltaVsLane1M} m/tour`,
        },
        liveEyePreview: {
          titleFr: 'Ovale World Athletics 400 m',
          subtitleFr: 'Calibration géométrique couloir 1..8 (bat le GPS en virage)',
          specialMode: 'track_lane_400m',
          metrics: [
            { label: `Couloir ${lane}`, value: `${lapDistanceM} m` },
            { label: 'Écart vs L1', value: `+${deltaVsLane1M} m` },
            { label: 'Vent ligne droite', value: `${windMs} m/s` },
            { label: 'Auto-Pause', value: 'Verrouillé OFF' },
          ],
        },
        gearOfTheDayPill: resolveGear(
          'chaussures_pointes_piste',
          `Pointes pyramide 6 mm tartan (jamais 9–12 mm cross) · Couloir ${lane}`,
        ),
        sessionPrimaryKpis: ['Temps tour (s.d)', 'Répétition (k/N)', 'Récup (s)'],
        safetyRedFlagBanner: {
          status: 'optimal_green',
          titleFr: 'Couloir 1 réservé aux séries rapides · Auto-Pause OFF',
          detailFr:
            'Effectuer l’échauffement et les récupérations trot sur les couloirs 4 à 8. Défibrillateur du stade localisé.',
          system0Veto: false,
        },
        communitySpotPulse: [
          'Stade libre ouvert',
          'Créneau club bondé',
          'Projecteurs allumés',
          'Tartan humide',
        ],
        shareTrophyCard: {
          badgeTitleFr: 'Séance Piste 400 m',
          primaryStatLabelFr: 'Moyenne au tour & σ régularité',
          secondaryStatLabelFr: 'HRR60 (récup cardiaque 1 min)',
        },
        specialtyContext: {
          familyCockpitTitleFr: 'Chrono Piste World Athletics',
          familyCockpitMetrics: [
            { label: 'Couloir', value: `n°${lane}` },
            { label: 'Tour exact', value: `${lapDistanceM} m` },
            { label: 'Vent', value: `${windMs} m/s` },
          ],
          deviceAdviceFr:
            'Utiliser le bouton LAP manuel sur chaque ligne blanche : la géométrie du stade bat toujours le GPS en virage.',
          safetyChecklistFr: [
            'Auto-pause verrouillée sur OFF pour conserver les temps de récupération',
            'Échauffement progressif mollets/Achille avant de chausser les pointes 6 mm',
            'Récupérations exclusivement sur les couloirs extérieurs 4 à 8',
          ],
          wearRuleFr: 'Pointes plaque carbone : rendement optimal 200–350 km · Vérifier serrage aiguilles 6 mm',
          emergencyNumber: { label: 'Secours 112', tel: 'tel://112' },
        },
      };
    }

    if (slug === 'cani_trail_run') {
      const canine = evaluateCanineHeatSafety({
        tempC,
        humidityPct: rh,
        directSunOnAsphalt: clouds < 40,
      });
      const canineThermalIdx = Math.round(tempC + rh * 0.5);
      const tiles: [
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
        PreFlightCustomTileSpec,
      ] = [
        {
          id: 'conditions',
          titleFr: `Chien IFSS · ${tempC.toFixed(0)}°C / ${Math.round(rh)}%`,
          subtitleFr: canine.status === 'veto_red' ? 'VETO CHALEUR CHIEN' : 'Seuil IFSS < 22 °C OK',
          icon: 'dog',
          tone: canine.status === 'veto_red' ? 'red' : canine.status === 'caution_amber' ? 'amber' : 'green',
        },
        {
          id: 'devices',
          titleFr: 'Mains Libres & Audio',
          subtitleFr: 'Annonces allure · Montre',
          icon: 'watch',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: 'Harnais Traction & Eau',
          subtitleFr: 'Ligne amortie 2 m · Gamelle',
          icon: 'backpack',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Coussinets & Véto',
          subtitleFr: 'Test paume 5 s · Points d’eau',
          icon: 'shield',
          tone: canine.status === 'veto_red' ? 'red' : 'amber',
        },
      ];

      return {
        slugId: slug,
        labelFr: spec.identity.labelFr,
        captureArchetype: capture.archetype,
        captureArchetypeLabelFr: capture.labelFr,
        captureArchetypeHintFr: capture.hintFr,
        forbiddenMetrics: ['km_per_h_primary'],
        instrumentKind: 'running_canine_heat',
        instrumentData: {
          tempC,
          humidityPct: rh,
          thermalIndex: canineThermalIdx,
          maxSafeTempC: 22,
        },
        preflightTiles: tiles,
        spotConditionBadge: {
          labelFr: `Binôme Chien · ${tempC.toFixed(0)} °C · Indice IFSS ${canineThermalIdx}`,
          status: canine.status,
          numericBadge: canine.status === 'veto_red' ? 'VETO > 22°C' : `${Math.round(rh)}% HR`,
        },
        liveEyePreview: {
          titleFr: 'Sécurité Thermique Canine (IFSS)',
          subtitleFr: canine.headlineFr,
          specialMode: 'running_pace_wbgt',
          metrics: [
            { label: 'Temp. air', value: `${tempC.toFixed(1)} °C` },
            { label: 'Humidité', value: `${Math.round(rh)} %` },
            { label: 'Indice T+HR', value: `${canineThermalIdx}` },
            { label: 'Seuil veto IFSS', value: '≥ 22 °C / Indice 75' },
          ],
        },
        gearOfTheDayPill: resolveGear(
          'kit_chien_aventure_canirando',
          'Harnais X-Back + Ligne amortie 2 m + Baudrier + Gamelle souple & eau fraîche',
        ),
        sessionPrimaryKpis: ['Allure (min/km)', 'Distance (km)', 'Temp. chien (°C)'],
        safetyRedFlagBanner: {
          status: canine.status,
          titleFr: canine.headlineFr,
          detailFr: canine.detailFr,
          system0Veto: canine.status === 'veto_red',
        },
        communitySpotPulse: [
          'Ruisseau / Eau fraîche',
          'Sous-bois ombragé',
          'Troupeaux / Patous',
          'Sol chaud brûlant',
        ],
        shareTrophyCard: {
          badgeTitleFr: 'Sortie Cani-Trail',
          primaryStatLabelFr: 'Allure binôme & Distance',
          secondaryStatLabelFr: 'Température fraîcheur',
        },
        specialtyContext: {
          familyCockpitTitleFr: 'Veille Thermique Binôme Chien',
          familyCockpitMetrics: [
            { label: 'Air', value: `${tempC.toFixed(0)} °C` },
            { label: 'Indice IFSS', value: `${canineThermalIdx}` },
            { label: 'Eau chien', value: '500 mL+' },
          ],
          deviceAdviceFr:
            'Téléphone rangé au baudrier : guidage vocal uniquement pour garder 100 % d’attention sur la ligne et le chien.',
          safetyChecklistFr: [
            'Test paume 5 secondes sur le sol avant départ (prévention brûlure coussinets)',
            'Jamais de traction intense au-delà de 22 °C ou par forte humidité',
            'Repérage ruisseaux & points d’eau pour refroidir poitrail et pattes',
          ],
          wearRuleFr: 'Contrôler coutures harnais X-Back, mousqueton et élasticité de la ligne amortie',
          emergencyNumber: { label: 'Urgences 112', tel: 'tel://112' },
        },
      };
    }

    const runDisciplineMap: Record<string, 'road' | 'trail' | 'ultra' | 'skyrunning' | 'orientation'> = {
      running: 'road',
      trail_running: 'trail',
      ultra_trail: 'ultra',
      skyrunning_kv: 'skyrunning',
      course_orientation: 'orientation',
    };
    const runDisc = runDisciplineMap[slug] ?? 'trail';
    const basePaceSec =
      runDisc === 'road' ? 285 : runDisc === 'trail' ? 355 : runDisc === 'ultra' ? 420 : runDisc === 'skyrunning' ? 480 : 390;

    const thermal = computeRunningThermalAndPaceReadiness({
      tempC,
      humidityPct: rh,
      windKmh,
      aqiEu: aqi,
      precipLast24hMm: rain24,
      precipLast72hMm: rain72,
      targetPaceSecPerKm: basePaceSec,
      discipline: runDisc,
    });

    const configByRunSlug: Record<
      string,
      {
        badgeLabel: string;
        gearId: string;
        gearDetail: string;
        kpis: [string, string, string];
        pulse: [string, string, string, string];
        tiles: [PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec];
        cockpitTitle: string;
        deviceAdvice: string;
        safetyTitle: string;
        safetyDetail: string;
        checklist: string[];
        wearRule: string;
        trophyTitle: string;
      }
    > = {
      running: {
        badgeLabel: `${thermal.solidStars}★ Route · WBGT ${thermal.wbgtC}°C`,
        gearId: 'chaussures_route_carbone',
        gearDetail: `Allure ajustée ${formatPaceMmSs(thermal.adjustedPaceSecPerKm)} · ${thermal.hydrationMlPerHour} mL/h · Rotation mousse PEBA/EVA`,
        kpis: ['Allure (min/km)', 'Distance (km)', 'Zone FC'],
        pulse: ['Fontaines ouvertes', 'Quais secs', 'Éclairage OK', 'Verglas / Flaques'],
        tiles: [
          {
            id: 'conditions',
            titleFr: `WBGT ${thermal.wbgtC}°C · ${thermal.solidStars}★ RP`,
            subtitleFr: `Rosée ${thermal.dewPointC}°C · +${thermal.pacePenaltyPct}% sec/km`,
            icon: 'flame',
            tone: thermal.status === 'veto_red' ? 'red' : thermal.status === 'caution_amber' ? 'amber' : 'green',
          },
          {
            id: 'devices',
            titleFr: 'Annonces km & Cardio',
            subtitleFr: 'Montre · Pod Stryd BLE',
            icon: 'watch',
            tone: 'green',
          },
          {
            id: 'gear',
            titleFr: 'Rotation Chaussures',
            subtitleFr: `${thermal.hydrationMlPerHour} mL/h · Plaque carbone`,
            icon: 'backpack',
            tone: 'green',
          },
          {
            id: 'safety',
            titleFr: 'EPZ 400 m & Air AQI',
            subtitleFr: `AQI ${aqi} · Masque domicile`,
            icon: 'shield',
            tone: aqi > 65 ? 'amber' : 'green',
          },
        ],
        cockpitTitle: 'Moteur Allure & Dérive Route',
        deviceAdvice:
          'Téléphone en ceinture (mode poche) : annonces vocales au kilomètre + ceinture FC 0x180D pour surveiller le découplage Pa:Hr.',
        safetyTitle:
          thermal.status !== 'optimal_green'
            ? thermal.headlineFr
            : 'EPZ Domicile 400 m active · Hydratation calibrée',
        safetyDetail: `Ajuster la cible de +${thermal.pacePenaltyPct} % sous WBGT ${thermal.wbgtC} °C. Qualité air AQI ${aqi}.`,
        checklist: [
          'Zone d’exclusion privée (EPZ 400 m) active autour du domicile',
          `Hydratation cible ${thermal.hydrationMlPerHour} mL/h selon point de rosée ${thermal.dewPointC} °C`,
          'Gilet / lampe thoracique dès la tombée du jour sur axes non éclairés',
        ],
        wearRule: 'Daily Trainer 550–750 km · Plaque carbone PEBA : pic de rebond 250–350 km',
        trophyTitle: 'Course sur Route · Negative Split',
      },
      trail_running: {
        badgeLabel: `Trail · ${thermal.gripLabelFr} · ${thermal.hydrationMlPerHour} mL/h`,
        gearId: 'chaussures_trail_running',
        gearDetail: `${thermal.gripLabelFr} · ${thermal.hydrationMlPerHour} mL/h · ${thermal.carbsGPerHour} g glucides/h`,
        kpis: ['Allure GAP', 'D+ (m)', 'Distance (km)'],
        pulse: ['Sentier sec rapide', 'Boue / Crampons', 'Source active', 'Troupeaux / Patous'],
        tiles: [
          {
            id: 'conditions',
            titleFr: thermal.gripLabelFr,
            subtitleFr: `${thermal.hydrationMlPerHour} mL/h · ${thermal.carbsGPerHour} g/h`,
            icon: 'droplets',
            tone: rain72 >= 18 ? 'amber' : 'green',
          },
          {
            id: 'devices',
            titleFr: 'Baro DEM & GAP',
            subtitleFr: 'Montre · Cardio BLE 0x180D',
            icon: 'activity',
            tone: 'green',
          },
          {
            id: 'gear',
            titleFr: 'Gilet, Flasques & Grip',
            subtitleFr: rain72 >= 18 ? 'Crampons 5 mm requis' : 'Crampons 3–4 mm OK',
            icon: 'backpack',
            tone: 'green',
          },
          {
            id: 'safety',
            titleFr: 'Balise Live & Offline',
            subtitleFr: 'Sifflet · Couverture survie',
            icon: 'shield',
            tone: thermal.status === 'veto_red' ? 'red' : 'green',
          },
        ],
        cockpitTitle: 'Moteur GAP Minetti & Hydratation Trail',
        deviceAdvice:
          'Altimètre barométrique recalibré DEM pour un D+ exact + annonces vocales hors-trace en mode poche.',
        safetyTitle:
          thermal.status !== 'optimal_green'
            ? thermal.headlineFr
            : 'Sentiers & sources vérifiés · Fond de sac prêt',
        safetyDetail: `Apport recommandé : ${thermal.hydrationMlPerHour} mL/h + ${thermal.carbsGPerHour} g glucides/h. Couverture de survie + sifflet au gilet.`,
        checklist: [
          `Emporter ${thermal.hydrationMlPerHour} mL/h d’eau + filtre si sources rares`,
          'Couverture de survie + sifflet + coupe-vent déperlant dans le gilet',
          'Carte topo hors-ligne téléchargée avant perte de réseau en vallée',
        ],
        wearRule: 'Chaussures trail : vérifier hauteur de crampons & mousse intermédiaire à 500–650 km',
        trophyTitle: 'Sortie Trail · Effort GAP',
      },
      ultra_trail: {
        badgeLabel: `Ultra · ${thermal.carbsGPerHour} g/h · ${thermal.hydrationMlPerHour} mL/h · Nuit`,
        gearId: 'lampe_frontale_rechargeable',
        gearDetail: `Nutrition ${thermal.carbsGPerHour} g/h + Frontale 300 lm + Batterie secours + Veste 20 000 Schmerber`,
        kpis: ['Allure GAP', 'D+ (m)', 'Autonomie (h)'],
        pulse: ['Ravito / Eau OK', 'Crête ventée', 'Boue technique', 'Brouillard nocturne'],
        tiles: [
          {
            id: 'conditions',
            titleFr: `${thermal.carbsGPerHour} g/h · ${thermal.hydrationMlPerHour} mL/h`,
            subtitleFr: `WBGT ${thermal.wbgtC}°C · ${thermal.gripLabelFr}`,
            icon: 'flame',
            tone: 'amber',
          },
          {
            id: 'devices',
            titleFr: 'Mode UltraTrac Éco',
            subtitleFr: 'Autonomie 24h+ · Powerbank',
            icon: 'battery',
            tone: 'sky',
          },
          {
            id: 'gear',
            titleFr: 'Kit Obligatoire Ultra',
            subtitleFr: 'Frontale + Veste 20k + Survie',
            icon: 'backpack',
            tone: 'green',
          },
          {
            id: 'safety',
            titleFr: 'Balise Proches & 112',
            subtitleFr: 'Barrières horaires · Offline',
            icon: 'shield',
            tone: 'amber',
          },
        ],
        cockpitTitle: 'Gestion Ultra · Nutrition & Autonomie',
        deviceAdvice:
          'Activer le mode éco GPS + batterie externe 10 000 mAh : l’autonomie téléphone chute vite de nuit en montagne.',
        safetyTitle: 'Vigilance hypothermie nocturne & dette de sommeil',
        safetyDetail: `Plan nutrition continu : ${thermal.carbsGPerHour} g glucides/h + ${thermal.hydrationMlPerHour} mL/h dès la 1re heure.`,
        checklist: [
          'Frontale principale + lampe rouge arrière + batterie de secours chargée',
          'Veste imperméable coutures soudées (≥ 10 000 / 20 000 Schmerber) + couche chaude',
          'Balise Live partagée avec l’assistance ou un proche',
        ],
        wearRule: 'Contrôler piles/accu frontale, étanchéité membrane hardshell et usure bâtons carbone',
        trophyTitle: 'Épopée Ultra-Trail',
      },
      skyrunning_kv: {
        badgeLabel: `Skyrunning KV · Vent crête ${Math.round(gustKmh)} km/h · VAM`,
        gearId: 'batons_marche_trekking',
        gearDetail: 'Bâtons carbone pliables + Crampons 5 mm + Coupe-vent crête (objectif VAM > 900 m/h)',
        kpis: ['VAM (m/h)', 'Pente (%)', 'Altitude (m)'],
        pulse: ['Crête sèche & rapide', 'Névé résiduel', 'Vent violent arête', 'Orage bourgeonnant'],
        tiles: [
          {
            id: 'conditions',
            titleFr: `Crêtes · Rafales ${Math.round(gustKmh)} km/h`,
            subtitleFr: `WBGT ${thermal.wbgtC}°C · ${thermal.gripLabelFr}`,
            icon: 'mountain',
            tone: gustKmh >= 40 ? 'amber' : 'sky',
          },
          {
            id: 'devices',
            titleFr: 'Alti Baro & VAM Live',
            subtitleFr: 'Vitesse ascensionnelle m/h',
            icon: 'gauge',
            tone: 'green',
          },
          {
            id: 'gear',
            titleFr: 'Bâtons & Coupe-Vent',
            subtitleFr: 'Accroche roche/pierrier',
            icon: 'backpack',
            tone: 'green',
          },
          {
            id: 'safety',
            titleFr: 'Orages & PGHM 112',
            subtitleFr: 'Redescendre avant cumulonimbus',
            icon: 'shield',
            tone: gustKmh >= 45 ? 'red' : 'amber',
          },
        ],
        cockpitTitle: 'Moteur Ascensionnel KV (VAM)',
        deviceAdvice:
          'Priorité absolue au baromètre recalibré DEM : la VAM (m/h) et la pente instantanée pilotent l’effort sur >25 %.',
        safetyTitle:
          gustKmh >= 45
            ? `Rafales crête ${Math.round(gustKmh)} km/h · Exposition arête`
            : 'Fenêtre crête saine · Surveiller bourgeonnements orageux',
        safetyDetail:
          'Sur terrain alpin > 2 000 m, la température chute de −6,5 °C / 1 000 m : coupe-vent obligatoire même en short.',
        checklist: [
          'Vérifier horaire limite crête avant convection orageuse d’après-midi',
          'Bâtons verrouillés / pointes carbure contrôlées pour pierriers raides',
          'Coupe-vent + gants fins + couverture survie dans la ceinture',
        ],
        wearRule: 'Inspecter brins carbone et pointes carbure des bâtons avant chaque KV',
        trophyTitle: 'Ascension Skyrunning / KV',
      },
      course_orientation: {
        badgeLabel: `Orientation · ${thermal.gripLabelFr} · Boussole & Picots`,
        gearId: 'chaussures_co_picots',
        gearDetail: 'Chaussures à picots métal/dobs + Boussole pouce + Protège-tibias ronces',
        kpis: ['Allure (min/km)', 'Cap (°)', 'Balises'],
        pulse: ['Sous-bois propre', 'Ronces / Fougères', 'Sol glissant picots', 'Zone chasse active'],
        tiles: [
          {
            id: 'conditions',
            titleFr: `Sous-Bois · ${thermal.gripLabelFr}`,
            subtitleFr: `Humidité ${Math.round(rh)}% · Visi forêt`,
            icon: 'compass',
            tone: 'green',
          },
          {
            id: 'devices',
            titleFr: 'Enregistrement Poche',
            subtitleFr: 'Trace cachée (analyse Livelox)',
            icon: 'watch',
            tone: 'sky',
          },
          {
            id: 'gear',
            titleFr: 'Picots, Boussole & Guêtres',
            subtitleFr: 'Protection ronces & tiques',
            icon: 'backpack',
            tone: 'green',
          },
          {
            id: 'safety',
            titleFr: 'Chasse & Prévention Tiques',
            subtitleFr: 'Sifflet IOF · 112 forêt',
            icon: 'shield',
            tone: 'amber',
          },
        ],
        cockpitTitle: 'Mode Course d’Orientation (Trace Post-Course)',
        deviceAdvice:
          'Écran masqué pendant l’épreuve (éthique IOF : navigation boussole/carte papier uniquement) ; trace analysée à l’arrivée.',
        safetyTitle: 'Vigilance périodes de chasse & tiques en sous-bois',
        safetyDetail:
          'Sifflet obligatoire en compétition IOF. Inspection tiques systématique au retour de forêt humide.',
        checklist: [
          'Boussole pouce stable + sifflet de sécurité accessible',
          'Protège-tibias / guêtres anti-ronces et tire-tique au sac',
          'Vérifier jours de chasse communaux avant pénétration hors-sentier',
        ],
        wearRule: 'Vérifier usure des pointes tungstène/dobs caoutchouc sous les semelles CO',
        trophyTitle: 'Circuit Course d’Orientation',
      },
    };

    const cfg = configByRunSlug[slug] ?? configByRunSlug.trail_running;

    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['km_per_h_primary'],
      instrumentKind: 'running_wbgt_pace',
      instrumentData: {
        wbgtC: thermal.wbgtC,
        dewPointC: thermal.dewPointC,
        score100: thermal.score100,
        pacePenaltyPct: thermal.pacePenaltyPct,
        hydrationMlH: thermal.hydrationMlPerHour,
        carbsGH: thermal.carbsGPerHour,
        adjustedPaceFr: formatPaceMmSs(thermal.adjustedPaceSecPerKm),
        gripLabelFr: thermal.gripLabelFr,
      },
      preflightTiles: cfg.tiles,
      spotConditionBadge: {
        labelFr: cfg.badgeLabel,
        status: thermal.status,
        solidStars: thermal.solidStars,
        fadedStars: 5 - thermal.solidStars,
        numericBadge: `${thermal.hydrationMlPerHour} mL/h`,
      },
      liveEyePreview: {
        titleFr: `Thermophysiologie & Allure · ${spec.identity.shortLabelFr}`,
        subtitleFr: thermal.headlineFr,
        specialMode: 'running_pace_wbgt',
        metrics: [
          { label: 'WBGT / Rosée', value: `${thermal.wbgtC}° / ${thermal.dewPointC}°C` },
          { label: 'Allure ajustée', value: formatPaceMmSs(thermal.adjustedPaceSecPerKm) },
          { label: 'Hydratation', value: `${thermal.hydrationMlPerHour} mL/h` },
          {
            label: realPressureHpa ? 'Baro / Air' : 'Grip terrain',
            value: realPressureHpa
              ? `${realPressureHpa} hPa · AQI ${aqi}`
              : thermal.gripLabelFr,
          },
        ],
      },
      gearOfTheDayPill: resolveGear(cfg.gearId, cfg.gearDetail),
      sessionPrimaryKpis: cfg.kpis,
      safetyRedFlagBanner: {
        status: thermal.status,
        titleFr: cfg.safetyTitle,
        detailFr: cfg.safetyDetail,
        system0Veto: thermal.status === 'veto_red',
      },
      communitySpotPulse: cfg.pulse,
      shareTrophyCard: {
        badgeTitleFr: cfg.trophyTitle,
        primaryStatLabelFr: cfg.kpis[0],
        secondaryStatLabelFr: cfg.kpis[1],
      },
      specialtyContext: {
        familyCockpitTitleFr: cfg.cockpitTitle,
        familyCockpitMetrics: [
          { label: 'WBGT', value: `${thermal.wbgtC} °C` },
          { label: 'Eau', value: `${thermal.hydrationMlPerHour} mL/h` },
          { label: 'Glucides', value: `${thermal.carbsGPerHour} g/h` },
        ],
        deviceAdviceFr: cfg.deviceAdvice,
        safetyChecklistFr: cfg.checklist,
        wearRuleFr: cfg.wearRule,
        emergencyNumber: { label: 'Secours 112', tel: 'tel://112' },
      },
    };
  }

  // =========================================================================
  // FAMILLE 3 : VÉLO, GRAVEL, VTT & MOBILITÉ (`cycling_mobility` — 10 disciplines)
  // =========================================================================
  const cyclingDiscMap: Record<
    string,
    'road' | 'gravel' | 'mtb_xc' | 'mtb_enduro' | 'bikepacking' | 'commute' | 'ebike' | 'emtb' | 'handbike' | 'skate'
  > = {
    road_cycling: 'road',
    gravel_cycling: 'gravel',
    mtb_xc_trail: 'mtb_xc',
    mtb_enduro_dh: 'mtb_enduro',
    bikepacking_touring: 'bikepacking',
    bike_commute: 'commute',
    ebike_road_trek: 'ebike',
    emtb: 'emtb',
    wheelchair_handbike: 'handbike',
    skate_roller_longboard: 'skate',
  };
  const cycDisc = cyclingDiscMap[slug] ?? 'road';
  const defaultWindAngleBySlug: Record<string, number> = {
    road_cycling: 35,
    gravel_cycling: 65,
    mtb_xc_trail: 80,
    mtb_enduro_dh: 90,
    bikepacking_touring: 145,
    bike_commute: 45,
    ebike_road_trek: 50,
    emtb: 85,
    wheelchair_handbike: 30,
    skate_roller_longboard: 40,
  };
  // Direction cardinale réelle (0..359°) pour le compas 360° et angle relatif au cap (0..180°)
  const compassWindDeg =
    typeof realWindDirDeg === 'number'
      ? ((realWindDirDeg % 360) + 360) % 360
      : (defaultWindAngleBySlug[slug] ?? 45);
  const windAngleDeg =
    typeof realWindDirDeg === 'number'
      ? Math.abs(((compassWindDeg + 180) % 360) - 180)
      : (defaultWindAngleBySlug[slug] ?? 45);
  const cyc = computeCyclingAeroAndTirePressure({
    discipline: cycDisc,
    windKmh,
    windGustKmh: gustKmh,
    windAngleDeg,
    tempC,
    precipLast24hMm:
      typeof realSoilMoisture === 'number' && realSoilMoisture > 0.38
        ? Math.max(rain24, 14)
        : rain24,
  });

  const fBar = cyc.frontBar.toFixed(1);
  const rBar = cyc.rearBar.toFixed(1);

  const configByCyclingSlug: Record<
    string,
    {
      tireWidthLabel: string;
      badgeLabel: string;
      gearId: string;
      gearDetail: string;
      kpis: [string, string, string];
      pulse: [string, string, string, string];
      tiles: [PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec];
      cockpitTitle: string;
      deviceAdvice: string;
      safetyTitle: string;
      safetyDetail: string;
      checklist: string[];
      wearRule: string;
      trophyTitle: string;
      surfaceSplit: string;
    }
  > = {
    road_cycling: {
      tireWidthLabel: '28 mm',
      badgeLabel: `Route · ${fBar}/${rBar} bar · ${cyc.windRelativeLabelFr} (${cyc.aeroPenaltyWatts >= 0 ? '+' : ''}${cyc.aeroPenaltyWatts} W)`,
      gearId: 'chaussures_velo',
      gearDetail: `Pneus 28 mm (${fBar}/${rBar} bar) + Gilet coupe-vent col + Feu tunnel 65 lm`,
      kpis: ['Vitesse (km/h)', 'Puissance (W)', 'Pente (%)'],
      pulse: ['Bitume billard', 'Gravillons virage !', 'Col ouvert & sec', 'Fontaine / Café OK'],
      tiles: [
        {
          id: 'conditions',
          titleFr: `${cyc.windRelativeLabelFr} · ${Math.round(windKmh)} km/h`,
          subtitleFr: `Aéro ${cyc.aeroPenaltyWatts >= 0 ? '+' : ''}${cyc.aeroPenaltyWatts} W · Rafales ${Math.round(gustKmh)}`,
          icon: 'wind',
          tone: cyc.crosswindRimAlert ? 'amber' : 'sky',
        },
        {
          id: 'devices',
          titleFr: 'Watts 0x1818 & Radar',
          subtitleFr: 'Cadence · Support cintre',
          icon: 'zap',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: `Pneus 28mm · ${fBar}/${rBar} b`,
          subtitleFr: 'Gilet descente · TPU / CO₂',
          icon: 'wrench',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Tunnels & Chute 112',
          subtitleFr: 'Feu flash ≥65 lm · Balise',
          icon: 'shield',
          tone: cyc.crosswindRimAlert ? 'amber' : 'green',
        },
      ],
      cockpitTitle: 'Cockpit Aéro & Cols Route',
      deviceAdvice:
        'Appairer capteur de puissance GATT 0x1818 et cadence 0x1816 pour obtenir NP, IF, TSS et W/kg réels.',
      safetyTitle: cyc.crosswindRimAlert
        ? `Rafales latérales ${Math.round(gustKmh)} km/h · Prudence jantes hautes`
        : 'Feu arrière flash obligatoire dans les tunnels alpins non éclairés',
      safetyDetail:
        'Partir face au vent pour rentrer vent dans le dos. En descente de col >1 500 m, enfiler le gilet coupe-vent au sommet.',
      checklist: [
        'Feu arrière flash diurne ≥ 65 lumens (vital dans les tunnels > 150 m)',
        `Pression vérifiée : ${cyc.frontBar} bar AV / ${cyc.rearBar} bar AR (plafond Hookless 5,0 bar)`,
        '2 bidons + gilet coupe-vent pliable en poche maillot',
      ],
      wearRule: 'Chaîne 3 000–4 500 km · Pneu arrière 4 000 km · Plaquettes disque 2 500 km montagne',
      trophyTitle: 'Sortie Vélo de Route · Watts & Cols',
      surfaceSplit: '98% Bitume · 2% Pavé',
    },
    gravel_cycling: {
      tireWidthLabel: '42 mm Tubeless',
      badgeLabel: `Gravel · ${fBar}/${rBar} b · ${cyc.mudClogAlert ? 'Argile' : 'G1–G2'}`,
      gearId: 'kit_reparation_crevaison_velo',
      gearDetail: `Tubeless 42 mm (${fBar}/${rBar} bar) + Mèches + Patte UDH + Préventif <90j`,
      kpis: ['Vitesse (km/h)', 'Distance (km)', '% Piste G1–G3'],
      pulse: ['Champagne gravel', 'Boue collante !', 'Piège Hike-a-Bike', 'Fontaine OK'],
      tiles: [
        {
          id: 'conditions',
          titleFr: cyc.mudClogAlert ? 'Alerte Argile Collante' : 'Pistes G1–G2 Sèches',
          subtitleFr: `Sol ${rain24 >= 2 ? 'humide -0.25 b' : 'sec'} · Vent ${Math.round(windKmh)} km/h`,
          icon: 'compass',
          tone: cyc.mudClogAlert ? 'amber' : 'green',
        },
        {
          id: 'devices',
          titleFr: 'Support Anti-OIS & BLE',
          subtitleFr: 'Amorti washboard · Capteurs',
          icon: 'bike',
          tone: 'sky',
        },
        {
          id: 'gear',
          titleFr: `Tubeless 42 · ${fBar}/${rBar} b`,
          subtitleFr: 'Mèches · Patte dérailleur',
          icon: 'wrench',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Hors-Ligne & Isolement',
          subtitleFr: 'Zéro piège S2+ · Secours 112',
          icon: 'shield',
          tone: 'green',
        },
      ],
      cockpitTitle: 'Télémétrie Gravel & Surfaces',
      deviceAdvice:
        'Support cintre avec module anti-vibrations recommandé : la tôle ondulée (washboard) endommage la stabilisation OIS des caméras.',
      safetyTitle: cyc.mudClogAlert
        ? 'Sol argileux détrempé : risque de bourrage cadre & casse patte dérailleur'
        : 'Pression Hookless ≤ 5,0 bar respectée · Zéro Hike-a-Bike',
      safetyDetail:
        'Renouveler le liquide préventif Tubeless tous les 90–120 jours. Garder une patte de dérailleur + attache rapide en sacoche.',
      checklist: [
        `Pression Tubeless 42 mm : ${cyc.frontBar} bar AV / ${cyc.rearBar} bar AR`,
        'Kit mèches (bacon strips) + mini-pompe grand volume + attache rapide chaîne',
        'Vérifier niveau de liquide préventif Tubeless (< 90 jours)',
      ],
      wearRule: 'Liquide préventif Tubeless tous les 90–120 j · Chaîne boue/poussière 2 000–3 000 km',
      trophyTitle: 'Aventure Gravel · Unpaved',
      surfaceSplit: '28% Bitume · 62% Chemin blanc · 10% Single',
    },
    mtb_xc_trail: {
      tireWidthLabel: '58 mm (2.3")',
      badgeLabel: `VTT XC · ${fBar}/${rBar} bar · Grip ${rain24 >= 4 ? 'Racines glissantes' : 'Singletrack S1–S2'}`,
      gearId: 'gants_velo_mitaines',
      gearDetail: `Tubeless 2.3" (${fBar}/${rBar} bar) + Gants longs + Multi-outil dérive-chaîne`,
      kpis: ['Vitesse (km/h)', 'D+ (m)', 'Pente (%)'],
      pulse: ['Singletrack flow', 'Racines glissantes', 'Arbre tombé', 'Chasse en cours'],
      tiles: [
        {
          id: 'conditions',
          titleFr: rain24 >= 4 ? 'Racines & Pierres Humides' : 'Grip Singletrack Sec',
          subtitleFr: `Pluie 24h ${rain24.toFixed(0)} mm · Vent ${Math.round(windKmh)}`,
          icon: 'mountain',
          tone: rain24 >= 4 ? 'amber' : 'green',
        },
        {
          id: 'devices',
          titleFr: 'Cardio BLE & Trace',
          subtitleFr: 'Baro DEM · Auto-Pause forêt',
          icon: 'activity',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: `VTT 2.3" · ${fBar}/${rBar} b`,
          subtitleFr: 'Dérive-chaîne · Mèches XL',
          icon: 'wrench',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Détection Chute & 112',
          subtitleFr: 'Balise forêt · Offline topo',
          icon: 'shield',
          tone: 'amber',
        },
      ],
      cockpitTitle: 'Pilotage VTT XC & Trail',
      deviceAdvice:
        'Altimètre barométrique privilégié sous couvert forestier dense où la précision altitude GPS chute.',
      safetyTitle: 'Sortie solo en forêt : activer la balise Live & carte hors-ligne',
      safetyDetail:
        'Signaler tout arbre couché en sortie de virage aveugle ou secteur de chasse via le Pouls Terrain.',
      checklist: [
        `Pression Tubeless VTT : ${cyc.frontBar} bar AV / ${cyc.rearBar} bar AR`,
        'Gants longs + lunettes verres clairs anti-branches + multi-outil',
        'Vérifier serrage axes traversants et SAG suspensions',
      ],
      wearRule: 'Service bas de fourche toutes les 50 h · Plaquettes & purges freins 1 500 km',
      trophyTitle: 'Sortie VTT Singletrack',
      surfaceSplit: '12% Piste · 88% Singletrack S1–S3',
    },
    mtb_enduro_dh: {
      tireWidthLabel: '62 mm (2.45")',
      badgeLabel: `Enduro DH · ${fBar}/${rBar} bar · Spéciales & Grip`,
      gearId: 'casque_eclairage_antivol_velo',
      gearDetail: `Carcasse DH (${fBar}/${rBar} bar) + Casque intégral + Dorsale + Genouillères`,
      kpis: ['D− Spéciales (m)', 'Vmax (km/h)', 'Runs'],
      pulse: ['Terre héroïque', 'Boue / Ornières', 'Saut / Passerelle OK', 'Piste fermée'],
      tiles: [
        {
          id: 'conditions',
          titleFr: rain24 >= 4 ? 'Spéciales Grasses' : 'Terre Grip Héroïque',
          subtitleFr: `Pluie 24h ${rain24.toFixed(0)} mm · Échelle S3–S5`,
          icon: 'mountain',
          tone: rain24 >= 4 ? 'amber' : 'green',
        },
        {
          id: 'devices',
          titleFr: 'Chrono Spéciales & Navettes',
          subtitleFr: 'Séparation liaisons / DH',
          icon: 'timer',
          tone: 'sky',
        },
        {
          id: 'gear',
          titleFr: `Pneus 2.45" · ${fBar}/${rBar} b`,
          subtitleFr: 'Intégral, dorsale, inserts',
          icon: 'wrench',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Chute & Secours 112',
          subtitleFr: 'Fiche médicale · Binôme DH',
          icon: 'shield',
          tone: 'red',
        },
      ],
      cockpitTitle: 'Chrono Spéciales Enduro / DH',
      deviceAdvice:
        'Téléphone protégé dans le sac dorsal : les chocs de réception en DH brisent rapidement les fixations guidon.',
      safetyTitle: 'Reconnaissance obligatoire avant tout gap ou module inconnu',
      safetyDetail:
        'Casque intégral, dorsale EN 1621-2 et fiche d’urgence accessible sur l’écran verrouillé.',
      checklist: [
        'Serrage potence, axes roues et pression amortisseur vérifiés',
        `Pneus carcasse renforcée : ${cyc.frontBar} bar AV / ${cyc.rearBar} bar AR`,
        'Protections dorsale + genouillères + intégral + kit premiers secours',
      ],
      wearRule: 'Purge freins & contrôle rayons après chaque journée bike-park intense',
      trophyTitle: 'Session Enduro / DH',
      surfaceSplit: '5% Liaison · 95% Spéciales DH S3–S5',
    },
    bikepacking_touring: {
      tireWidthLabel: '40 mm Renforcé',
      badgeLabel: `Bikepacking · Vent ${cyc.windRelativeLabelFr} · ${fBar}/${rBar} bar chargé`,
      gearId: 'sacoches_bikepacking_completes',
      gearDetail: `Setup chargé (${fBar}/${rBar} bar) + Sacoches étanches + Antivol + Robinet cimetières`,
      kpis: ['Distance étape', 'D+ (m)', 'Autonomie eau'],
      pulse: ['Point eau 24/24', 'Bivouac calme', 'Épicerie ouverte', 'Gare TER vélo OK'],
      tiles: [
        {
          id: 'conditions',
          titleFr: `${cyc.windRelativeLabelFr} · ${Math.round(windKmh)} km/h`,
          subtitleFr: `Nuit estimée ${(tempC - 6).toFixed(0)}°C · Fenêtre étape`,
          icon: 'wind',
          tone: 'sky',
        },
        {
          id: 'devices',
          titleFr: 'Dynamo & Éco Batterie',
          subtitleFr: 'GPS 10h+ · Powerbank tampon',
          icon: 'battery',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: `Chargé · ${fBar}/${rBar} bar`,
          subtitleFr: 'Sacoches · Rayons · Antivol',
          icon: 'backpack',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Vol, Eau 24/24 & Trains',
          subtitleFr: 'Sans escaliers · Secours 112',
          icon: 'shield',
          tone: 'amber',
        },
      ],
      cockpitTitle: 'Navigation Itinérance Bikepacking',
      deviceAdvice:
        'Mode économie d’énergie GPS + recharge tampon USB sur moyeu dynamo (évite les coupures par variations de vitesse).',
      safetyTitle: 'Antivol systématique même 30 s devant une boulangerie',
      safetyDetail:
        'Astuce Europe : chaque cimetière municipal offre un point d’eau potable 24h/24. Vérifier l’ouverture des épiceries le dimanche.',
      checklist: [
        `Pression adaptée au vélo chargé (~98 kg) : ${cyc.frontBar} bar AV / ${cyc.rearBar} bar AR`,
        'Antivol + sangle cadre + 2 rayons de secours + patte dérailleur',
        'Vérifier les gares TER acceptant les vélos non démontés sur l’étape',
      ],
      wearRule: 'Vérifier tension rayons roue arrière et frottement sacoches sur cadre (film protecteur)',
      trophyTitle: 'Étape Bikepacking Long Cours',
      surfaceSplit: '55% EuroVelo / Route · 45% Pistes',
    },
    bike_commute: {
      tireWidthLabel: '35 mm Anti-crevaison',
      badgeLabel: `Vélotaf · ${rain24 >= 1 ? 'Pluie : surpantalon' : 'Trajet sec'} · 185 g CO₂/km évités`,
      gearId: 'casque_eclairage_antivol_velo',
      gearDetail: `Antivol U certifié + Feux AV/AR chargés + Pneus 35 mm (${fBar}/${rBar} bar)`,
      kpis: ['Vitesse (km/h)', 'CO₂ évité (kg)', 'Durée'],
      pulse: ['Piste dégagée', 'Travaux déviation', 'Verre / Crevaison', 'Arceaux libres'],
      tiles: [
        {
          id: 'conditions',
          titleFr: rain24 >= 1 ? 'Chaussée Mouillée' : 'Trajet Urbain Sec',
          subtitleFr: `Vent ${Math.round(windKmh)} km/h · ~1,8 kg CO₂/10km`,
          icon: 'cloud',
          tone: rain24 >= 1 ? 'amber' : 'green',
        },
        {
          id: 'devices',
          titleFr: 'Auto-Détection Trajet',
          subtitleFr: 'Enregistrement fluide poche',
          icon: 'zap',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: `Urbain · ${fBar}/${rBar} b`,
          subtitleFr: 'Feux chargés · Antivol U',
          icon: 'wrench',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'EPZ Domicile & Angles Morts',
          subtitleFr: 'Masque 400 m · Visibilité',
          icon: 'shield',
          tone: 'amber',
        },
      ],
      cockpitTitle: 'Compteur Mobilité & CO₂ Vélotaf',
      deviceAdvice:
        'EPZ Domicile et Travail actives par défaut pour ne jamais exposer tes horaires ni ton adresse.',
      safetyTitle: 'Vigilance angles morts poids lourds & ouverture portières (+1 m)',
      safetyDetail:
        'Éclairage avant blanc + arrière rouge fixe obligatoire dès le crépuscule ou sous tunnel urbain.',
      checklist: [
        'Batterie éclairages AV/AR vérifiée avant départ soir/hiver',
        'Antivol U certifié SRA/FUB 2 roues pour attacher cadre + roue avant',
        'Distance latérale 1 m des voitures stationnées (zone portière)',
      ],
      wearRule: 'Regonfler les pneus urbains toutes les 2 semaines pour éviter les pincements',
      trophyTitle: 'Trajet Vélotaf · Zéro Émission',
      surfaceSplit: '82% Piste cyclable · 18% Rue apaisée',
    },
    ebike_road_trek: {
      tireWidthLabel: '45 mm E-Ready',
      badgeLabel: `VAE · Autonomie ${cyc.ebikeRangeFactorPct}% (${tempC.toFixed(0)}°C) · ${fBar}/${rBar} bar`,
      gearId: 'cuissard_velo_peau_chamois',
      gearDetail: `Pneus E-50 (${fBar}/${rBar} bar) + Chargeur compact + Antivol haute sécurité`,
      kpis: ['Vitesse (km/h)', 'Distance (km)', 'Batterie (%)'],
      pulse: ['Borne recharge OK', 'Voie verte fluide', 'Côte soutenue', 'Stationnement sûr'],
      tiles: [
        {
          id: 'conditions',
          titleFr: `Autonomie ${cyc.ebikeRangeFactorPct}% (${tempC.toFixed(0)}°C)`,
          subtitleFr: `${cyc.windRelativeLabelFr} · Vent ${Math.round(windKmh)} km/h`,
          icon: 'battery',
          tone: cyc.ebikeRangeFactorPct < 85 ? 'amber' : 'green',
        },
        {
          id: 'devices',
          titleFr: 'Moteur & Cardio BLE',
          subtitleFr: 'Puissance assistance · GPS',
          icon: 'zap',
          tone: 'sky',
        },
        {
          id: 'gear',
          titleFr: `Pneus E-45 · ${fBar}/${rBar} b`,
          subtitleFr: 'Chargeur · Antivol SRA',
          icon: 'wrench',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Freinage Poids VAE',
          subtitleFr: 'Distances d’arrêt · 112',
          icon: 'shield',
          tone: 'green',
        },
      ],
      cockpitTitle: 'Gestion Batterie & Assistance VAE',
      deviceAdvice:
        'Sous 6 °C, le froid réduit l’autonomie Li-Ion de 15 à 25 % : conserver la batterie à température ambiante avant départ.',
      safetyTitle: 'Anticiper les distances de freinage (vélo 22–26 kg à 25 km/h)',
      safetyDetail:
        'Sur parcours vallonné, privilégier le mode Eco/Tour à l’aller pour garder une marge retour face au vent.',
      checklist: [
        `Pneus certifiés E-Bike : ${cyc.frontBar} bar AV / ${cyc.rearBar} bar AR`,
        'Chargeur compact pris si sortie > 70 km ou dénivelé > 1 000 m',
        'Antivol haute sécurité adapté à la valeur du VAE',
      ],
      wearRule: 'Chaîne & cassette VAE (couple moteur élevé) : contrôle usure dès 1 500–2 000 km',
      trophyTitle: 'Sortie Vélo Électrique',
      surfaceSplit: '75% Route & Voie verte · 25% Chemin',
    },
    emtb: {
      tireWidthLabel: '64 mm E-MTB (2.5")',
      badgeLabel: `VTTAE · Batterie ${cyc.ebikeRangeFactorPct}% · ${fBar}/${rBar} bar`,
      gearId: 'gants_velo_mitaines',
      gearDetail: `Pneus carcasse E-MTB (${fBar}/${rBar} bar) + Plaquettes métal + Kit mèches`,
      kpis: ['D+ (m)', 'Vitesse (km/h)', 'Batterie (%)'],
      pulse: ['Montée technique grip', 'Descente sèche', 'Borne refuge OK', 'Sentier boueux'],
      tiles: [
        {
          id: 'conditions',
          titleFr: `Batterie ${cyc.ebikeRangeFactorPct}% · Grip ${rain24 >= 4 ? 'Humide' : 'Sec'}`,
          subtitleFr: `Temp ${tempC.toFixed(0)}°C · Mode Eco/Trail`,
          icon: 'battery',
          tone: cyc.ebikeRangeFactorPct < 85 ? 'amber' : 'green',
        },
        {
          id: 'devices',
          titleFr: 'Cardio & Mode Moteur',
          subtitleFr: 'D+ restant · Baro DEM',
          icon: 'zap',
          tone: 'sky',
        },
        {
          id: 'gear',
          titleFr: `E-MTB 2.5" · ${fBar}/${rBar} b`,
          subtitleFr: 'Plaquettes · Maillon rapide',
          icon: 'wrench',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Poids 24 kg & Secours',
          subtitleFr: 'Portage évité · Balise 112',
          icon: 'shield',
          tone: 'amber',
        },
      ],
      cockpitTitle: 'Gestion D+ & Batterie VTTAE',
      deviceAdvice:
        'Surveiller le ratio Wh / 100 m D+ : un passage en mode Turbo divise par deux l’autonomie en montée raide.',
      safetyTitle: 'Éviter les sections portage/marches (vélo > 23 kg)',
      safetyDetail:
        'Vérifier l’épaisseur des plaquettes de frein avant toute longue descente de montagne.',
      checklist: [
        `Pression carcasse renforcée E-MTB : ${cyc.frontBar} bar AV / ${cyc.rearBar} bar AR`,
        'Maillon rapide renforcé 12v + dérive-chaîne (fort couple moteur)',
        'Marge batterie ≥ 20 % conservée pour le retour',
      ],
      wearRule: 'Plaquettes freins 800–1 200 km montagne · Chaîne E-Bike à mesurer dès 1 200 km',
      trophyTitle: 'Sortie VTTAE · D+ Électrique',
      surfaceSplit: '20% Piste forestière · 80% Singletrack',
    },
    wheelchair_handbike: {
      tireWidthLabel: '25 mm Haute Pression',
      badgeLabel: `Handbike · ${fBar}/${rBar} bar · Pente & Revêtement vérifiés`,
      gearId: 'gants_velo_mitaines',
      gearDetail: `Pneus 25 mm (${fBar}/${rBar} bar) + Gants paume renforcée + Fanion haute visibilité`,
      kpis: ['Vitesse (km/h)', 'Distance (km)', 'Pente (%)'],
      pulse: ['Bitume lisse 5★', 'Bordure / Marche !', 'Chicane étroite !', 'Toilettes PMR OK'],
      tiles: [
        {
          id: 'conditions',
          titleFr: `Bitume & Vent ${Math.round(windKmh)} km/h`,
          subtitleFr: `Aéro ${cyc.aeroPenaltyWatts >= 0 ? '+' : ''}${cyc.aeroPenaltyWatts} W · Zéro escalier`,
          icon: 'compass',
          tone: 'sky',
        },
        {
          id: 'devices',
          titleFr: 'Cardio BLE & Cadence Bras',
          subtitleFr: 'Support bas lisible',
          icon: 'activity',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: `Pneus 25 · ${fBar}/${rBar} b`,
          subtitleFr: 'Fanion fluo · Gants poussée',
          icon: 'wrench',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Visibilité Basse & 112',
          subtitleFr: 'Chicanes filtrées · Feu flash',
          icon: 'shield',
          tone: 'amber',
        },
      ],
      cockpitTitle: 'Cockpit Handbike & Accessibilité',
      deviceAdvice:
        'Routage filtré strictement sur revêtement lisse (smoothness=excellent/good) sans chicanes étroites ni marches.',
      safetyTitle: 'Position basse : fanion haute visibilité + feu arrière flash indispensables',
      safetyDetail:
        'Signaler immédiatement toute chicane infranchissable ou bordure non abaissée pour la communauté.',
      checklist: [
        'Fanion haute visibilité + éclairage flash diurne montés',
        `Pression symétrique vérifiée : ${cyc.frontBar} bar AV / ${cyc.rearBar} bar AR`,
        'Gants renforcés + chambre de secours adaptée à la dimension des roues',
      ],
      wearRule: 'Vérifier usure asymétrique des pneus et tension des rayons régulièrement',
      trophyTitle: 'Sortie Handbike / Fauteuil Sport',
      surfaceSplit: '100% Revêtement lisse vérifié',
    },
    skate_roller_longboard: {
      tireWidthLabel: 'Roues Uréthane 70–85 mm',
      badgeLabel:
        rain24 >= 1.5
          ? 'Bitume mouillé · Risque glissade & roulements'
          : `Bitume sec · Glisse fluide · Vent ${Math.round(windKmh)} km/h`,
      gearId: 'casque_eclairage_antivol_velo',
      gearDetail: 'Casque bol + Protège-poignets + Gants slide (descente) + Clé T skate',
      kpis: ['Vitesse (km/h)', 'Distance (km)', 'Pente max (%)'],
      pulse: ['Enrobé lisse neuf', 'Bitume mouillé !', 'Gravillons / Feuilles', 'Spot calme'],
      tiles: [
        {
          id: 'conditions',
          titleFr: rain24 >= 1.5 ? 'Bitume Humide (Danger)' : 'Enrobé Sec & Rapide',
          subtitleFr: `Pluie 24h ${rain24.toFixed(0)} mm · Vent ${Math.round(windKmh)} km/h`,
          icon: 'wind',
          tone: rain24 >= 1.5 ? 'red' : 'green',
        },
        {
          id: 'devices',
          titleFr: 'Enregistrement Poche',
          subtitleFr: 'Vmax & fluidité · Mains libres',
          icon: 'watch',
          tone: 'green',
        },
        {
          id: 'gear',
          titleFr: 'Protections & Clé T',
          subtitleFr: 'Roulements propres · Casque',
          icon: 'wrench',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Pentes & Freinage',
          subtitleFr: 'Alerte pente > 6% · 112',
          icon: 'shield',
          tone: rain24 >= 1.5 ? 'red' : 'amber',
        },
      ],
      cockpitTitle: 'Télémétrie Glisse Urbaine',
      deviceAdvice:
        'Téléphone rangé en poche zippée : garder les deux mains libres pour l’équilibre et le freinage.',
      safetyTitle:
        rain24 >= 1.5
          ? 'Bitume humide : perte d’adhérence brutale des roues uréthane'
          : 'Alerte pentes > 6 % : vérifier distance d’arrêt avant descente',
      safetyDetail:
        'L’eau et le sable grippent instantanément les roulements acier. Privilégier enrobés neufs lisses.',
      checklist: [
        'Casque + protège-poignets (1re blessure en roller/skate)',
        'Vérifier serrage des trucks/platines et absence de jeu roulements',
        'Repérage bas de descente (intersection ou gravillons) avant engagement',
      ],
      wearRule: 'Rotation des roues tous les 150 km · Nettoyage/lubrification roulements après humidité',
      trophyTitle: 'Session Glisse Urbaine',
      surfaceSplit: '100% Enrobé lisse & Voie verte',
    },
  };

  const cycCfg = configByCyclingSlug[slug] ?? configByCyclingSlug.road_cycling;

  return {
    slugId: slug,
    labelFr: spec.identity.labelFr,
    captureArchetype: capture.archetype,
    captureArchetypeLabelFr: capture.labelFr,
    captureArchetypeHintFr: capture.hintFr,
    forbiddenMetrics: ['min_per_km'],
    instrumentKind: 'cycling_aero_tire',
    instrumentData: {
      tireFrontBar: cyc.frontBar,
      tireRearBar: cyc.rearBar,
      tireFrontPsi: cyc.frontPsi,
      tireRearPsi: cyc.rearPsi,
      windAngleDeg: compassWindDeg,
      windKmh: Math.round(windKmh),
      aeroPenaltyWatts: cyc.aeroPenaltyWatts,
      surfaceSplitFr: cycCfg.surfaceSplit,
      ebikeRangePct: cycDisc === 'ebike' || cycDisc === 'emtb' ? cyc.ebikeRangeFactorPct : undefined,
      isSkate: cycDisc === 'skate',
    },
    preflightTiles: cycCfg.tiles,
    spotConditionBadge: {
      labelFr: cycCfg.badgeLabel,
      status: cyc.status,
      numericBadge: cycDisc === 'skate' ? (rain24 >= 1.5 ? 'Humide' : 'Sec') : `${fBar}/${rBar} bar`,
    },
    liveEyePreview: {
      titleFr: `Aéro & Pression Pneus · ${cycCfg.tireWidthLabel}`,
      subtitleFr: cycCfg.surfaceSplit,
      specialMode: 'cycling_pressure_aero',
      metrics: [
        { label: 'Pression AV / AR', value: cycDisc === 'skate' ? 'Uréthane 78–84A' : `${cyc.frontBar} / ${cyc.rearBar} bar` },
        { label: 'Vent relatif', value: `${cyc.windRelativeLabelFr} (${Math.round(windKmh)} km/h)` },
        { label: 'Impact aéro', value: `${cyc.aeroPenaltyWatts >= 0 ? '+' : ''}${cyc.aeroPenaltyWatts} W` },
        {
          label: cycDisc === 'ebike' || cycDisc === 'emtb' ? 'Autonomie froid' : 'Surfaces',
          value: cycDisc === 'ebike' || cycDisc === 'emtb' ? `${cyc.ebikeRangeFactorPct} %` : cycCfg.surfaceSplit.split('·')[0].trim(),
        },
      ],
    },
    gearOfTheDayPill: resolveGear(cycCfg.gearId, cycCfg.gearDetail),
    sessionPrimaryKpis: cycCfg.kpis,
    safetyRedFlagBanner: {
      status: cyc.status,
      titleFr: cycCfg.safetyTitle,
      detailFr: cycCfg.safetyDetail,
      system0Veto: cyc.status === 'veto_red',
    },
    communitySpotPulse: cycCfg.pulse,
    shareTrophyCard: {
      badgeTitleFr: cycCfg.trophyTitle,
      primaryStatLabelFr: cycCfg.kpis[0],
      secondaryStatLabelFr: cycCfg.kpis[1],
    },
    specialtyContext: {
      familyCockpitTitleFr: cycCfg.cockpitTitle,
      familyCockpitMetrics: [
        { label: 'Pression', value: cycDisc === 'skate' ? 'Sec' : `${fBar}/${rBar} b` },
        { label: 'Aéro', value: `${cyc.aeroPenaltyWatts >= 0 ? '+' : ''}${cyc.aeroPenaltyWatts} W` },
        { label: 'Vent', value: `${Math.round(windKmh)} km/h` },
      ],
      deviceAdviceFr: cycCfg.deviceAdvice,
      safetyChecklistFr: cycCfg.checklist,
      wearRuleFr: cycCfg.wearRule,
      emergencyNumber: { label: 'Secours 112', tel: 'tel://112' },
    },
  };
}
