import { after, NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { askAI } from '@/lib/ai/askAI';
import {
  buildCompasIntentPrompt,
  buildCompasIntentSystem,
  COMPAS_INTENT_SPEC,
  extractIntentJson,
  parseCompasIntentOutput,
} from '@/lib/ai/features/compasIntent';
import {
  buildStrategicDispatcherPrompt,
  buildStrategicDispatcherSystem,
  COMPAS_STRATEGIC_DISPATCHER_SPEC,
  parseStrategicDispatcherOutput,
} from '@/lib/ai/features/compasDispatcher';
import { parseIntentRules, type CompasIntentAction } from '@/features/compas/engine/intent';
import { lookupDestination } from '@/features/compas/server/placeLookup';
import { nearestAirport } from '@/features/compas/server/airports';
import { entryRequirement } from '@/features/compas/server/entryRequirements';
import { pointsMaxAltitudeM } from '@/features/compas/server/elevation';
import { getEurRate } from '@/features/compas/server/rates';
import { getOfficialAlerts } from '@/features/compas/server/officialAlerts';
import { getCompasWeather, getClimateNormals } from '@/features/compas/server/weather';
import { referentialPoisAround } from '@/features/compas/server/geoPois';
import { routeAttempt } from '@/features/adventure-prep/routingService';
import { currencyOfCountry } from '@/features/compas/engine/currency';
import { plugFact } from '@/features/compas/engine/plugs';
import { setActiveAdventureAction } from '@/features/hub/context/activeAdventureServer';
import { resolveIntentWithDeductions } from '@/features/compas/v6/engine/deductionEngine';
import { buildFusionKit } from '@/features/compas/v6/engine/fusionGearEngine';
import {
  assembleRealWorldEconomicsAndSafety,
  estimateDestinationAltitudeM,
  isTropicalCountry,
  straightLineKm,
} from '@/features/compas/v6/engine/realPlanAssembler';
import { computeTripBiomechanicsRust } from '@/features/compas/v6/engine/rustBiomechanics';
import { resolveCuratedCircuitMeta } from '@/features/compas/v6/engine/realStagesFallback';
import { buildChaptersAndProlongation } from '@/features/compas/v6/engine/chapterEngine';
import { buildDnaParameterizedStages } from '@/features/compas/v6/engine/worldDispatchFallback';
import {
  buildHybridRouteGeometry,
  compasGenerateRequestSchema,
  mergeDispatchedMetadataIntoDays,
  sampleStageIndices,
  type DispatchedDayMeta,
} from '@/features/compas/v6/engine/hybridRouteGeometry';
import { loadUserFusionContext } from '@/features/compas/v6/server/loadUserFusionContext';
import {
  resolveActivityContract,
  resolveGroupCapacity,
} from '@/features/compas/v6/brain/coupledFatigue';
import { loadGroundTruthBundle } from '@/features/compas/v6/brain/groundTruthLoader';
import { solveMultiDayItinerary } from '@/features/compas/v6/brain/multiDaySolver';
import { createColdStartLearningState } from '@/features/compas/v6/brain/onlineLearner';
import { enrichPlanWithCopilot } from '@/features/compas/v6/brain/copilotSkills';
import {
  buildCorridorDecisionNodes,
  type AiStageActivitySeed,
} from '@/features/compas/v6/brain/corridorEnrichmentEngine';
import {
  resolveNamedTrailCorridor,
  untangleRegionalStages,
} from '@/features/compas/v6/brain/unifiedTrailAndConformal';
import { fetchTransitousPlan } from '@/features/compas/v6/server/transitousClient';
import { fetchRefugesInfoBbox } from '@/features/compas/v6/server/refugesInfoClient';
import { evaluateBivouacRegulation } from '@/features/compas/v6/engine/bivouacRegulations';
import { evaluateCortex } from '@/brains';
import {
  distillSystem0CapsuleDb,
  loadOrBuildExplorerTwinDb,
  lookupOrWriteGeoCellDb,
  lookupSystem0CapsuleDb,
  normalizeIntentScopeKey,
  persistProactiveProposalsDb,
} from '@/brains/server/cortexSupabaseStore';
import type { CompasBrainPlanMetadata, GroundTruthStage } from '@/features/compas/v6/brain/types';
import type {
  CompasHardSettings,
  CompasSseEvent,
  CompasV6Day,
  CompasV6DayWeather,
  CompasV6MapPoi,
  CompasV6Plan,
} from '@/features/compas/v6/types';

export const dynamic = 'force-dynamic';

function seasonForIsoDate(iso: string): string {
  const m = Number(iso.slice(5, 7));
  if (m === 12 || m <= 2) return 'hiver';
  if (m >= 3 && m <= 5) return 'printemps';
  if (m >= 6 && m <= 8) return 'été';
  return 'automne';
}

function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return `${base || 'voyage'}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Requête JSON invalide.' }), { status: 400 });
  }

  const parsed = compasGenerateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: 'Dis-moi au moins quelques mots sur ton envie de voyage.' }), {
      status: 400,
    });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response(
      JSON.stringify({ error: 'Un compte LKDV est requis pour utiliser Compas.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
  const userId = user.id;

  const { prompt, tripId: existingTripId } = parsed.data;
  const hardSettings = (parsed.data.hardSettings ?? {}) as CompasHardSettings;
  const todayIso = new Date().toISOString().slice(0, 10);

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let streamClosed = false;
      const send = (ev: CompasSseEvent) => {
        if (streamClosed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(ev)}\n\n`));
        } catch {
          streamClosed = true;
        }
      };

      try {
        // STAGE 1 & 2 en parallèle : Compréhension + Contexte fusionnel complet
        send({
          type: 'stage',
          stage: 1,
          label: 'Compréhension & déductions',
          detail: 'Analyse de ton envie et fusion avec tes réglages…',
        });

        const ruleActions = parseIntentRules(prompt, todayIso, 'fr');

        const intentScopeKey = normalizeIntentScopeKey(prompt, hardSettings.durationDays ?? null);
        const [fusion, system0Hit] = await Promise.all([
          loadUserFusionContext(supabase, userId),
          intentScopeKey
            ? lookupSystem0CapsuleDb<{ actions?: CompasIntentAction[] }>(intentScopeKey, 550)
            : Promise.resolve({ hit: false as const }),
        ]);

        let usedAi = false;
        let aiActions: CompasIntentAction[] = [];
        if (system0Hit.hit && Array.isArray(system0Hit.payload?.actions) && system0Hit.payload.actions.length > 0) {
          aiActions = system0Hit.payload.actions;
          usedAi = true;
        } else {
          const aiIntentRes = await askAI({
            feature: 'compas-intent',
            tier: COMPAS_INTENT_SPEC.tier,
            system: buildCompasIntentSystem(),
            prompt: buildCompasIntentPrompt({
              text: prompt,
              today: todayIso,
              startDate: hardSettings.startDate ?? null,
              days: hardSettings.durationDays ?? null,
            }),
            maxTokens: 600,
            userId,
            json: true,
            signal: AbortSignal.timeout(7_000),
          }).catch(() => null);

          if (aiIntentRes && !aiIntentRes.degraded && aiIntentRes.provider !== 'fallback') {
            aiActions = parseCompasIntentOutput(extractIntentJson(aiIntentRes.text));
            usedAi = true;
            if (intentScopeKey && aiActions.length > 0) {
              after(async () => {
                await distillSystem0CapsuleDb({
                  scopeKey: intentScopeKey,
                  agentId: 'agent-01-geographer-traces',
                  capsuleKind: 'intent_pattern',
                  compiledPayload: { actions: aiActions },
                  sourceModel: aiIntentRes.model ?? 'glm-5.3-flash',
                  ttlDays: 90,
                });
              });
            }
          }
        }

        const seenTypes = new Set(aiActions.map((a) => a.type));
        const mergedActions = [...aiActions, ...ruleActions.filter((a) => !seenTypes.has(a.type))];

        const intent = resolveIntentWithDeductions({
          prompt,
          extractedActions: mergedActions,
          hardSettings,
          fusion,
          todayIso,
        });

        send({ type: 'deductions', deductions: intent.deductions });

        send({
          type: 'stage',
          stage: 2,
          label: 'Scan profil, matériel & réseau',
          detail: `${fusion.inventory.length} objets scannés · ${fusion.socialListings.length} offres dans ton cercle`,
        });

        // STAGE 3 : Géocodage réel, Vérité Terrain PostGIS + Solveur Compas Brain V6 EN PREMIER
        send({
          type: 'stage',
          stage: 3,
          label: 'Vérité terrain PostGIS & solveur multi-jours',
          detail: `Chargement sentiers, refuges, eau & météo MET Norway (${intent.destination})…`,
        });

        const [originLookup, destLookup] = await Promise.all([
          lookupDestination(intent.origin).catch(() => null),
          lookupDestination(intent.destination).catch(() => null),
        ]);

        const curatedMeta = resolveCuratedCircuitMeta(
          intent.destination,
          destLookup?.countryCode ?? null,
          intent.durationDays
        );

        const originLat = originLookup?.lat ?? 48.8566;
        const originLon = originLookup?.lon ?? 2.3522;
        const destLat = curatedMeta?.centerLat ?? destLookup?.lat ?? 45.1885;
        const destLon = curatedMeta?.centerLon ?? destLookup?.lon ?? 5.7245;
        const countryCode = curatedMeta?.countryCode ?? destLookup?.countryCode ?? null;

        // Événement précoce pour déclencher immédiatement la plongée atmosphérique depuis le globe
        send({
          type: 'destination_locked',
          destination: intent.destination,
          countryCode,
          lat: destLat,
          lon: destLon,
        });
        const isOutdoor = ['hiking', 'trekking', 'bivouac', 'trail', 'cycling', 'mountaineering', 'ski'].includes(
          intent.activity
        );
        const stayKind: 'bivouac' | 'refuge' | 'hebergement' =
          intent.nights === 'bivouac' ? 'bivouac' : intent.nights === 'refuge' ? 'refuge' : 'hebergement';

        // 1. Vérité terrain PostGIS + MET Norway AVANT tout appel IA
        const rawGroundTruth = await loadGroundTruthBundle({
          supabase,
          intent,
          originCoord: { lat: originLat, lon: originLon, label: intent.origin },
          destCoord: { lat: destLat, lon: destLon, label: intent.destination },
        });

        const isWorldTour = /\b(tour\s+du\s+monde|world\s+tour|autour\s+du\s+monde|round\s+the\s+world)\b/i.test(
          `${intent.destination} ${prompt}`
        );
        const isLapland = /\b(laponie|lapland|rovaniemi|inari|abisko|kiruna)\b/i.test(
          `${intent.destination} ${prompt}`
        );
        const namedTrail = resolveNamedTrailCorridor(intent.destination, prompt);
        const hasImplicitDnaWishes = (fusion.dna?.implicitWishes?.length ?? 0) > 0;

        // 2. Filtrage sécurité des sentiers PostGIS (jamais de piste VTT sur du ski, ni de micro-boucle <15 km sur 3+j vélo/ski)
        const postgisKm = rawGroundTruth.candidateStages.reduce((s, st) => s + (st.distanceKm || 0), 0);
        const postgisHasMismatchedVtt =
          intent.activity === 'ski' &&
          rawGroundTruth.candidateStages.some((st) => /\b(vtt|mtb|bike|velo)\b/i.test(st.title));
        const postgisTooShortForMultiDay =
          ['cycling', 'ski', 'roadtrip', 'vanlife', 'citytrip', 'cultural'].includes(intent.activity) &&
          intent.durationDays >= 3 &&
          postgisKm < 15;
        const preferDnaDispatcherOverPostgis =
          isWorldTour ||
          isLapland ||
          intent.durationDays > 14 ||
          hasImplicitDnaWishes ||
          (Boolean(curatedMeta) &&
            (['roadtrip', 'vanlife', 'citytrip', 'cultural', 'beach', 'mixed'].includes(intent.activity) ||
              postgisHasMismatchedVtt ||
              postgisTooShortForMultiDay));

        let candidateStages: GroundTruthStage[] =
          preferDnaDispatcherOverPostgis || Boolean(namedTrail)
            ? []
            : rawGroundTruth.candidateStages;

        const dispatchedMeta: DispatchedDayMeta[] = [];
        const aiStageActivities: AiStageActivitySeed[] = [];
        let dnaAlignmentSummary: string | null = null;

        // Si un grand sentier linéaire nommé (GR20, TMB, GR10, Kungsleden, Laugavegur) est demandé, ancrer sur ses vraies étapes linéaires
        if (namedTrail) {
          const wps = namedTrail.waypoints;
          const totalTarget = intent.durationDays;
          candidateStages = Array.from({ length: totalTarget }, (_, idx) => {
            const wpIdx =
              totalTarget <= 1
                ? 0
                : Math.min(wps.length - 1, Math.round((idx * (wps.length - 1)) / (totalTarget - 1)));
            const wp = wps[wpIdx];
            const prevWp = idx > 0 ? wps[Math.max(0, wpIdx - 1)] : wp;
            const legKm = Math.max(8, Math.round(straightLineKm(prevWp.lat, prevWp.lon, wp.lat, wp.lon) * 1.35));
            dispatchedMeta.push({
              day: idx + 1,
              countryCode: namedTrail.countryCode,
              dnaReason: `${namedTrail.label} · ${wp.note}`,
              dnaSourceTag: `Sentier linéaire ${namedTrail.canonicalRef}`,
              petitPlaisir: null,
              move: 'marche',
            });
            return {
              id: `trail-${namedTrail.canonicalRef.toLowerCase()}-${idx + 1}`,
              name: wp.place,
              startLat: prevWp.lat,
              startLon: prevWp.lon,
              lat: wp.lat,
              lon: wp.lon,
              distanceKm: legKm,
              elevationGainM: Math.max(350, Math.round(wp.elevationM * 0.42)),
              elevationLossM: Math.max(300, Math.round(wp.elevationM * 0.38)),
              maxAltitudeM: wp.elevationM,
              sacGrade: namedTrail.canonicalRef === 'GR20' ? 3 : 2,
              surface: 'trail',
              waterPointsCount: 2,
              maxDryStretchKm: 8,
              shelterAvailable: true,
              bivouacAllowed: intent.nights === 'bivouac' || wp.stayKind === 'bivouac',
              resupplyAvailable: idx % 2 === 1,
              stayName: wp.place,
              stayKind: intent.nights === 'bivouac' ? 'bivouac' : wp.stayKind,
              stayPriceEur: null,
              description: wp.note,
              source: 'seed_verified',
            };
          });
        }

        if (candidateStages.length === 0) {
          // Base paramétrique pilotée par l'ADN Voyageur (0 "Secteur 2", 100 % divergent entre 2 profils)
          const dnaFallbackStages = buildDnaParameterizedStages({
            intent,
            fusion,
            destLat,
            destLon,
            countryCode,
          });

          const contract = resolveActivityContract(intent.activity, intent.nights);
          const defaultKm = contract.maxDailyKmByLevel[intent.level] * 0.72;
          const defaultDplus = Math.round(contract.maxDailyDplusByLevel[intent.level] * 0.6);

          // Appel au Dispatcheur Stratégique IA (OpenCode Go ZDR `glm-5.3-flash`, dataClass: 'personal')
          const aiDispatchRes = await askAI({
            feature: COMPAS_STRATEGIC_DISPATCHER_SPEC.feature,
            tier: COMPAS_STRATEGIC_DISPATCHER_SPEC.tier,
            dataClass: 'personal',
            system: buildStrategicDispatcherSystem('fr'),
            prompt: buildStrategicDispatcherPrompt({
              destination: intent.destination,
              countryCode,
              originLabel: intent.origin,
              durationDays: intent.durationDays,
              season: seasonForIsoDate(intent.startDate),
              startDate: intent.startDate,
              activity: intent.activity,
              budgetEur: intent.budgetEur,
              partySize: intent.partySize,
              locale: 'fr',
              travelerDna: {
                archetype: fusion.dna?.archetype ?? fusion.inferredProfile,
                summary: fusion.dna?.summaryLine ?? null,
                practicedSports: (fusion.dna?.practicedSports ?? fusion.favoriteActivities).slice(0, 6),
                implicitWishes: (fusion.dna?.implicitWishes ?? []).slice(0, 6).map((w) => ({
                  keyword: w.keyword,
                  label: w.label,
                  source: w.source,
                  excerpt: w.excerpt,
                })),
                pokedexAffinities: [
                  ...(fusion.dna?.pokedexAffinities.kingdoms ?? []),
                  ...(fusion.dna?.pokedexAffinities.recentSpecies ?? []).slice(0, 5),
                ],
                gearHighlights: fusion.inventory.slice(0, 6).map((g) => g.name),
              },
              physicalCapacity: {
                level: intent.level,
                maxDailyKm: contract.maxDailyKmByLevel[intent.level],
                maxDailyElevationM: contract.maxDailyDplusByLevel[intent.level],
                kalmanFlatKmh: fusion.dna?.kalmanPace?.flatKmh ?? null,
                kalmanClimbMPerHour: fusion.dna?.kalmanPace?.climbMPerHour ?? null,
                enduranceIndex: fusion.dna?.kalmanPace?.enduranceIndex ?? null,
              },
              groundTruthAnchors: dnaFallbackStages.slice(0, 10).map((s) => ({
                name: s.place,
                lat: s.lat,
                lon: s.lon,
                kind: s.stayKind,
                note: s.note,
              })),
              wishes: intent.wishes,
              avoid: intent.avoid,
            }),
            maxTokens: intent.durationDays > 21 ? 3600 : 2200,
            userId,
            json: true,
            signal: AbortSignal.timeout(16_000),
          }).catch(() => null);

          const blueprint =
            aiDispatchRes && !aiDispatchRes.degraded && aiDispatchRes.provider !== 'fallback'
              ? parseStrategicDispatcherOutput(aiDispatchRes.text)
              : null;

          if (blueprint && blueprint.stages.length > 0) {
            usedAi = true;
            dnaAlignmentSummary = blueprint.dnaAlignmentSummary || null;
          }

          const aiStageByDay = new Map<number, NonNullable<typeof blueprint>['stages'][number]>();
          if (blueprint) {
            for (const st of blueprint.stages) {
              aiStageByDay.set(st.day, st);
            }
            for (const tp of blueprint.transitPleasures) {
              const targetDay = Math.max(1, Math.min(intent.durationDays, tp.day ?? 1));
              aiStageActivities.push({
                day: targetDay,
                title: tp.title,
                badge: 'Petit plaisir · Confort',
                whyChosen: `${tp.trigger} — ${tp.description}`,
                costDeltaEur: tp.estimatedCostEur,
                provenanceBadge: blueprint.dnaSourceTag ?? 'Attention de parcours Compas',
              });
            }
          }

          // Si destination curée existante ET pas de tour du monde / Laponie / blueprint IA, enrichir avec les arrêts curés
          const useCuratedStops =
            !isWorldTour &&
            !isLapland &&
            !blueprint &&
            Boolean(curatedMeta?.stops?.length) &&
            intent.durationDays <= 14;

          const mergedSeeds = Array.from({ length: intent.durationDays }, (_, idx) => {
            const dayNum = idx + 1;
            const dnaSeed = dnaFallbackStages[idx] ?? dnaFallbackStages[dnaFallbackStages.length - 1];
            const aiSt = aiStageByDay.get(dayNum);
            const curatedStop = useCuratedStops
              ? curatedMeta?.stops?.[idx % (curatedMeta.stops.length || 1)]
              : null;

            const place = aiSt?.location || curatedStop?.place || dnaSeed.place;
            const lat =
              typeof aiSt?.lat === 'number' && Number.isFinite(aiSt.lat) && Math.abs(aiSt.lat) <= 90
                ? aiSt.lat
                : curatedStop?.lat ?? dnaSeed.lat;
            const lon =
              typeof aiSt?.lon === 'number' && Number.isFinite(aiSt.lon) && Math.abs(aiSt.lon) <= 180
                ? aiSt.lon
                : curatedStop?.lon ?? dnaSeed.lon;
            const move = aiSt?.transportMode || curatedStop?.move || dnaSeed.move;
            const stageCountry = aiSt?.countryCode || dnaSeed.countryCode || countryCode;
            const bestNight =
              aiSt?.nightOptions.find((o) =>
                intent.nights === 'bivouac' ? o.tier === 'eco_bivouac' : o.tier === 'calibrated'
              ) ?? aiSt?.nightOptions[0];
            const resolvedStayKind =
              bestNight?.stayKind ?? curatedStop?.stayKind ?? dnaSeed.stayKind ?? stayKind;
            const resolvedStayName = bestNight?.title ?? dnaSeed.stayName ?? null;
            const resolvedStayPrice =
              typeof bestNight?.estimatedCostEur === 'number' && bestNight.estimatedCostEur >= 0
                ? bestNight.estimatedCostEur
                : null;
            const note = aiSt?.summary || curatedStop?.note || dnaSeed.note;
            const dnaSourceTag = aiSt?.dnaSourceTag ?? dnaSeed.dnaSourceTag ?? null;
            const dnaReason = aiSt?.seasonalWindow
              ? `${aiSt.seasonalWindow} · ${dnaSeed.dnaReason}`
              : dnaSeed.dnaReason;

            dispatchedMeta.push({
              day: dayNum,
              countryCode: stageCountry,
              dnaReason,
              dnaSourceTag,
              petitPlaisir: dnaSeed.petitPlaisir,
              move,
            });

            if (aiSt && aiSt.activities.length > 0) {
              for (const act of aiSt.activities.slice(0, 4)) {
                aiStageActivities.push({
                  day: dayNum,
                  title: act.title,
                  badge:
                    act.kind === 'aurora_window'
                      ? 'Fenêtre aurores boréales'
                      : act.kind === 'wildlife_pokedex'
                        ? 'Faune & Pokédex'
                        : act.kind === 'petit_plaisir'
                          ? 'Petit plaisir'
                          : 'Expérience ciblée',
                  whyChosen: act.lowCostTactic
                    ? `${act.description} · Astuce budget : ${act.lowCostTactic}`
                    : act.description,
                  costDeltaEur: act.estimatedCostEur,
                  provenanceBadge: act.dnaSourceTag ?? dnaSourceTag,
                });
              }
            } else if (dnaSeed.suggestedActivities.length > 0) {
              for (const act of dnaSeed.suggestedActivities.slice(0, 3)) {
                aiStageActivities.push({
                  day: dayNum,
                  title: act.title,
                  badge: act.badge,
                  whyChosen: act.whyChosen,
                  timeSlot: act.timeSlot ?? null,
                  costDeltaEur: act.costEur,
                  provenanceBadge: dnaSourceTag,
                });
              }
            }

            return {
              day: dayNum,
              place,
              lat,
              lon,
              move,
              distanceKm: aiSt?.targetKm ?? dnaSeed.distanceKm ?? Number(defaultKm.toFixed(1)),
              elevationGainM: aiSt?.targetElevationM ?? dnaSeed.elevationGainM ?? defaultDplus,
              stayKind: resolvedStayKind,
              stayName: resolvedStayName,
              stayPriceEur: resolvedStayPrice,
              note,
            };
          });

          candidateStages = mergedSeeds.map((s, idx) => {
            const prevPt =
              idx > 0
                ? { lat: mergedSeeds[idx - 1].lat, lon: mergedSeeds[idx - 1].lon }
                : { lat: s.lat, lon: s.lon };
            return {
              id: `dna-stage-${idx + 1}`,
              name: s.place,
              startLat: prevPt.lat,
              startLon: prevPt.lon,
              lat: s.lat,
              lon: s.lon,
              distanceKm: s.distanceKm,
              elevationGainM: s.elevationGainM,
              elevationLossM: Math.round(s.elevationGainM * 0.92),
              maxAltitudeM: isOutdoor ? 1650 : 220,
              sacGrade: intent.level === 'aguerri' ? 3 : intent.level === 'debut' ? 1 : 2,
              surface: isOutdoor ? 'trail' : 'paved',
              waterPointsCount: rawGroundTruth.waterPoints.length > 0 ? 1 : 0,
              maxDryStretchKm: Math.min(s.distanceKm, 8),
              shelterAvailable: true,
              bivouacAllowed: intent.nights === 'bivouac' || intent.nights === 'mixte',
              resupplyAvailable: idx % 2 === 1,
              stayName: s.stayName,
              stayKind: s.stayKind,
              stayPriceEur: s.stayPriceEur,
              description: s.note || null,
              source: 'seed_verified',
            };
          });
        }

        // Anti-zigzag déterministe (`untangleStages`) sur les circuits régionaux (jamais sur GR linéaire ni Tour du monde)
        const untangled = untangleRegionalStages(candidateStages, {
          isWorldTour,
          isNamedLinearTrail: Boolean(namedTrail),
        });
        candidateStages = untangled.stages;

        // 3. Solveur Compas Brain V6 AUX COMMANDES AVANT carte 3D, sac et budget
        const brainContract = resolveActivityContract(intent.activity, intent.nights);
        const brainPhysiology = fusion.physiology ?? {
          source: 'cold_start_prior' as const,
          sessionCount: 0,
          ctl: 28,
          atl: 25,
          tsb: 3,
          acwr: 0.95,
          readinessScore: 80,
          acclimatizedAltitudeM: 1200,
          bodyMassKg: 72,
          rehabPainHigh: false,
          hardVetoes: [],
        };
        const brainGear = fusion.gearSummary ?? {
          basePackKg: brainContract.defaultPackBaseKg,
          bivouacCapable: intent.nights !== 'bivouac',
          sleepingBagComfortC: 5,
          sleepingBagLimitC: 0,
          waterCarryCapacityL: brainContract.waterCapacityL,
          wornOutItems: [],
        };
        const brainGroup = resolveGroupCapacity({
          size: intent.partySize,
          weakestLevel: intent.level,
          contract: brainContract,
          budgetPerPersonEur: intent.budgetEur,
          hasMixedLevels: intent.partySize > 1,
        });
        const brainLearning =
          fusion.learningState ??
          createColdStartLearningState({
            level: intent.level,
            profile: fusion.inferredProfile,
          });

        const verifiedPlan = solveMultiDayItinerary({
          intent,
          fusion,
          physiology: brainPhysiology,
          gear: brainGear,
          group: brainGroup,
          learningState: brainLearning,
          groundTruth: { ...rawGroundTruth, candidateStages },
        });

        // Aéroports réels les plus proches (OurAirports)
        const originAirport = nearestAirport(originLat, originLon, { country: fusion.homeCountryCode ?? 'FR' });
        const destAirport = nearestAirport(destLat, destLon, { country: countryCode ?? undefined });

        // Source de vérité unique : `days` est produit par Compas Brain V6 + métadonnées ADN & Chapitres
        const rawVerifiedDays: CompasV6Day[] = verifiedPlan.days.map((vd) => ({
          day: vd.day,
          date: vd.date,
          title: vd.title,
          from: vd.from,
          to: vd.to,
          lat: vd.lat,
          lon: vd.lon,
          distanceKm: vd.distanceKm,
          elevationGainM: vd.elevationGainM,
          move: vd.move,
          stayName: vd.stayName,
          stayKind: vd.stayKind,
          stayPriceEur: vd.stayPriceEur,
          notes: vd.notes,
        }));

        const enrichedDays = mergeDispatchedMetadataIntoDays(rawVerifiedDays, dispatchedMeta);
        const {
          chapters,
          daysWithChapters: days,
          prolongation,
        } = buildChaptersAndProlongation({
          intent,
          days: enrichedDays,
          fusion,
        });

        // En parallèle : altitude réelle DEM, taux FX live, alertes officielles, routage hybride (terrestre + arcs géodésiques) & POIs OSM distribués sur tous les chapitres
        const localCur = currencyOfCountry(countryCode);
        const stagePoints = days
          .filter((d) => d.lat != null && d.lon != null)
          .map((d) => ({ lat: d.lat as number, lon: d.lon as number }));

        const maxLegKm = stagePoints.reduce((max, pt, i) => {
          if (i === 0) return max;
          const prev = stagePoints[i - 1];
          return Math.max(max, straightLineKm(prev.lat, prev.lon, pt.lat, pt.lon));
        }, 0);

        const routeMode: 'pieton' | 'velo' | 'voiture' =
          intent.activity === 'cycling'
            ? 'velo'
            : ['roadtrip', 'vanlife', 'citytrip', 'cultural', 'beach', 'mixed'].includes(intent.activity) ||
                maxLegKm > 35
              ? 'voiture'
              : 'pieton';

        const poiSampleIndices = sampleStageIndices(days.length, 14);
        const demSamplePoints = sampleStageIndices(stagePoints.length, 24).map((i) => stagePoints[i]);
        const firstValidDay = days.find((d) => d.lat != null && d.lon != null);
        const midValidDay = days[Math.floor(days.length / 2)];
        const approachStraightKm = straightLineKm(
          originLat,
          originLon,
          firstValidDay?.lat ?? destLat,
          firstValidDay?.lon ?? destLon
        );
        const wantsTransitGtfs = intent.carFree || approachStraightKm <= 1_100;
        const refugesSampleDays = Array.from(
          new Set([firstValidDay, midValidDay].filter((d): d is CompasV6Day => Boolean(d && d.lat != null && d.lon != null)))
        ).slice(0, 2);

        const [demMaxAlt, fxRes, alertsRes, routeGeojson, poisPerSample, transitousPlan, refugesPerSample] =
          await Promise.all([
            pointsMaxAltitudeM(demSamplePoints).catch(() => null),
            localCur && localCur !== 'EUR' ? getEurRate(localCur).catch(() => null) : Promise.resolve(null),
            (async () => {
              const alertCellKey = `alerts:${destLat.toFixed(1)}_${destLon.toFixed(1)}:${intent.startDate}`;
              const cached = await lookupOrWriteGeoCellDb<{ alerts: Awaited<ReturnType<typeof getOfficialAlerts>> }>({
                cellKey: alertCellKey,
                gridLevel: 'meso_valley',
                layerKind: 'official_alerts',
                windowBucket: intent.startDate,
                ttlHours: 3,
              });
              if (cached.hit && cached.payload) return cached.payload.alerts;
              const fresh = await getOfficialAlerts({
                point: { lat: destLat, lon: destLon },
                from: intent.startDate,
                to: intent.endDate,
                timeZone: 'Europe/Paris',
              }).catch(() => null);
              if (fresh) {
                after(async () => {
                  await lookupOrWriteGeoCellDb({
                    cellKey: alertCellKey,
                    gridLevel: 'meso_valley',
                    layerKind: 'official_alerts',
                    windowBucket: intent.startDate,
                    ttlHours: 3,
                    payloadToWrite: { alerts: fresh },
                  });
                });
              }
              return fresh;
            })(),
            buildHybridRouteGeometry({
              days,
              routeMode,
              routeLegFn: async (pts, mode) => {
                const attempt = await routeAttempt(
                  pts,
                  mode,
                  AbortSignal.timeout(7_500),
                  undefined,
                  undefined,
                  { snap: true }
                ).catch(() => null);
                const geom = attempt?.legs?.[0]?.geometry;
                return Array.isArray(geom) && geom.length >= 2
                  ? geom.map((pt) => [pt[0], pt[1]] as [number, number])
                  : null;
              },
            }),
            Promise.all(
              poiSampleIndices.map((dayIdx) => {
                const d = days[dayIdx];
                return d && d.lat != null && d.lon != null
                  ? referentialPoisAround({ lat: d.lat, lon: d.lon, name: d.to }).catch(() => null)
                  : Promise.resolve(null);
              })
            ),
            wantsTransitGtfs && firstValidDay?.lat != null && firstValidDay?.lon != null
              ? fetchTransitousPlan({
                  fromLat: originLat,
                  fromLon: originLon,
                  toLat: firstValidDay.lat,
                  toLon: firstValidDay.lon,
                  dateIso: intent.startDate,
                }).catch(() => null)
              : Promise.resolve(null),
            Promise.all(
              refugesSampleDays.map((d) =>
                fetchRefugesInfoBbox({
                  lat: d.lat as number,
                  lon: d.lon as number,
                }).catch(() => [])
              )
            ),
          ]);

        // Événement précoce pour lancer le tracé live point par point en caméra POV pendant le calcul budget/kit
        send({
          type: 'route_ready',
          destination: intent.destination,
          days,
          routeGeojson,
        });

        // Extraire vrais hébergements & POIs terrain (eau, refuges, hébergements, transports — plafond levé à 80)
        const mapPois: CompasV6MapPoi[] = [];
        const seenPoiIds = new Set<string>();
        poisPerSample.forEach((pois, samplePos) => {
          const dayIdx = poiSampleIndices[samplePos];
          const dayObj = days[dayIdx];
          if (!pois || !dayObj) return;
          const lodgingNames: string[] = [];
          for (const p of pois) {
            const cat = (p.category ?? '').toLowerCase();
            const isStay = /(refuge|shelter|hotel|hostel|gite|camp|bivouac|lodging|hebergement)/.test(cat);
            const isWater = /(water|eau|spring|source|fountain)/.test(cat);
            const isTransit = /(train|station|bus|transport|gare)/.test(cat);
            if (isStay && p.name && !lodgingNames.includes(p.name) && lodgingNames.length < 4) {
              lodgingNames.push(p.name);
            }
            if ((isStay || isWater || isTransit) && p.name && !seenPoiIds.has(p.id) && mapPois.length < 80) {
              seenPoiIds.add(p.id);
              mapPois.push({
                id: p.id,
                name: p.name,
                category: isWater ? 'water' : isTransit ? 'transit' : cat.includes('refuge') || cat.includes('shelter') ? 'shelter' : 'lodging',
                lat: p.lat,
                lon: p.lon,
              });
            }
          }
          if (lodgingNames.length > 0 && dayObj.stayName) {
            dayObj.stayAlternatives = lodgingNames;
          }
        });

        // Chantier 3A : fusionner les vrais refuges / cabanes / gîtes issus de refuges.info (0 €)
        refugesPerSample.forEach((huts, idx) => {
          const targetDay = refugesSampleDays[idx];
          if (!huts || huts.length === 0) return;
          for (const hut of huts.slice(0, 6)) {
            if (!seenPoiIds.has(hut.id) && mapPois.length < 90) {
              seenPoiIds.add(hut.id);
              mapPois.push({
                id: hut.id,
                name: hut.label,
                category: 'shelter',
                lat: hut.lat,
                lon: hut.lon,
              });
            }
          }
          if (targetDay) {
            const existingAlts = targetDay.stayAlternatives ?? [];
            const refugeLabels = huts
              .slice(0, 4)
              .map((h) => h.label)
              .filter((lbl) => !existingAlts.includes(lbl));
            if (refugeLabels.length > 0) {
              targetDay.stayAlternatives = [...refugeLabels, ...existingAlts].slice(0, 6);
            }
          }
        });

        const officialAlertLabels =
          alertsRes && alertsRes.status === 'ok'
            ? alertsRes.alerts.map((a) => a.headline || a.event).filter(Boolean)
            : [];

        // Météo réelle (MET Norway) ou normales climatiques NASA POWER
        let minTempC: number | null = null;
        let dayWeather: CompasV6DayWeather[] = [];
        let weatherSummary = 'Météo favorable prévue — vérifie les rafales 48h avant le départ.';
        try {
          const w = await getCompasWeather({
            origin: { lat: destLat, lon: destLon },
            tripDays: days
              .filter((d) => d.date && d.lat != null && d.lon != null)
              .map((d) => ({ day: d.day, date: d.date as string, lat: d.lat as number, lon: d.lon as number })),
            timeZone: 'Europe/Paris',
          });
          if (w && w.days.length > 0) {
            minTempC = Math.min(...w.days.map((d) => d.tempMinC));
            const maxT = Math.max(...w.days.map((d) => d.tempMaxC));
            dayWeather = w.days.map((wd, idx) => ({
              day: idx + 1,
              date: wd.date,
              minC: Math.round(wd.tempMinC),
              maxC: Math.round(wd.tempMaxC),
              precipMm: wd.precipMm ?? null,
              windKmh: wd.windMaxKmh ?? null,
              code: wd.code ?? 0,
            }));
            weatherSummary = `Prévisions MET Norway : ${Math.round(minTempC)}°C à ${Math.round(maxT)}°C sur la période (${w.days.length} jours analysés).`;
          } else {
            const normals = await getClimateNormals(destLat, destLon);
            const monthIdx = Math.max(0, Math.min(11, Number(intent.startDate.slice(5, 7)) - 1));
            const monthMin = normals?.minC?.[monthIdx];
            const monthMax = normals?.maxC?.[monthIdx];
            if (typeof monthMin === 'number' && typeof monthMax === 'number') {
              minTempC = monthMin;
              weatherSummary = `Normales NASA POWER : ${Math.round(monthMin)}°C à ${Math.round(monthMax)}°C en moyenne à cette période.`;
            }
          }
        } catch {
          /* fallback texte */
        }

        // STAGE 4 : Sac intelligent fusionnel (climat + altitude + prises + inventaire/usure + abonnés + boutique)
        send({
          type: 'stage',
          stage: 4,
          label: 'Sac intelligent & offres réseau',
          detail: 'Croisement climat, altitude, usure inventaire et offres de tes abonnés…',
        });

        const homeCountry = fusion.homeCountryCode ?? 'FR';
        const plugLine = countryCode ? plugFact(countryCode, intent.destination) : null;
        const maxAltitudeM = estimateDestinationAltitudeM(intent.destination, demMaxAlt);

        const kit = buildFusionKit({
          activity: intent.activity,
          nights: intent.nights,
          durationDays: intent.durationDays,
          startDate: intent.startDate,
          fusion,
          climate: {
            minTempC,
            maxAltitudeM,
            needsPlugAdapter: Boolean(plugLine),
            isTropical: isTropicalCountry(countryCode),
          },
        });

        const ownedCount = kit.filter((k) => k.status === 'owned_ok').length;
        const wornCount = kit.filter(
          (k) =>
            k.status === 'owned_worn' ||
            k.status === 'owned_expired' ||
            k.status === 'owned_maintenance' ||
            k.status === 'owned_lent_out'
        ).length;
        const socialOfferCount = kit.reduce((acc, k) => acc + k.socialOffers.length, 0);

        send({ type: 'fusion_stats', ownedCount, wornCount, socialOfferCount });

        // STAGE 5 : Économie réelle mondiale, formalités réelles, Rust/WASM biomécanique & persistance
        send({
          type: 'stage',
          stage: 5,
          label: 'Budget mondial, Rust/WASM, sécurité & réservations',
          detail: 'Calcul biomécanique Rust/WASM, barèmes pays et préparation du checkout…',
        });

        const ENTRY_LABELS: Record<string, string> = {
          libre_circulation: 'Libre circulation (carte d’identité ou passeport)',
          sans_visa: 'Sans visa requis',
          visa_arrivee: 'Visa à l’arrivée',
          e_visa: 'e-Visa à demander en ligne',
          autorisation: 'Autorisation électronique requise (ETA / ESTA)',
          visa_a_demander: 'Visa ambassade requis avant le départ',
          permis: 'Permis d’entrée spécifique requis',
          interdit: 'Accès restreint — vérifier les consignes officielles',
        };
        const isAbroadEntry = Boolean(countryCode && countryCode.toUpperCase() !== homeCountry.toUpperCase());
        const entryReq = isAbroadEntry && countryCode ? entryRequirement(homeCountry, countryCode) : null;
        const entryKindLabel = entryReq && entryReq.kind !== 'non_confirme' ? ENTRY_LABELS[entryReq.kind] : null;
        const entryRequirementSummary = entryKindLabel
          ? `${entryKindLabel}${entryReq?.maxStayDays ? ` (jusqu’à ${entryReq.maxStayDays} j)` : ''} — vérifié`
          : null;

        const firstDayLat = days[0]?.lat ?? destLat;
        const firstDayLon = days[0]?.lon ?? destLon;
        const effectiveDestAirport =
          nearestAirport(firstDayLat, firstDayLon, {
            country: countryCode ?? undefined,
          }) ?? destAirport;

        const econ = assembleRealWorldEconomicsAndSafety({
          intent,
          fusion,
          originGeo: {
            lat: originLat,
            lon: originLon,
            countryCode: originLookup?.countryCode ?? homeCountry,
            airportIata: originAirport?.iata ?? null,
          },
          destGeo: {
            lat: firstDayLat,
            lon: firstDayLon,
            countryCode,
            maxAltitudeM,
            airportIata: effectiveDestAirport?.iata ?? null,
          },
          days,
          kit,
          minTempC,
          entryRequirementSummary,
          fxRateToLocal: fxRes ? { currency: fxRes.currency, rate: fxRes.rate } : null,
          officialAlerts: officialAlertLabels,
        });

        // Chantier 3A + Multi-Pays : réglementation bivouac + visas/prises/devises sur TOUS les pays traversés
        const visitedCountries: Array<{ cc: string; sampleDay: CompasV6Day }> = [];
        const seenCc = new Set<string>();
        for (const d of days) {
          const cc = d.countryCode?.toUpperCase();
          if (cc && !seenCc.has(cc)) {
            seenCc.add(cc);
            visitedCountries.push({ cc, sampleDay: d });
            if (visitedCountries.length >= 8) break;
          }
        }
        if (visitedCountries.length === 0 && countryCode) {
          visitedCountries.push({ cc: countryCode.toUpperCase(), sampleDay: days[0] });
        }

        const bivouacNotes: string[] = [];
        const multiCountryFormalities: string[] = [];
        for (const entry of visitedCountries) {
          const reg = evaluateBivouacRegulation({
            lat: entry.sampleDay?.lat ?? firstDayLat,
            lon: entry.sampleDay?.lon ?? firstDayLon,
            countryCode: entry.cc,
            destination: visitedCountries.length > 1 ? entry.sampleDay?.to ?? intent.destination : intent.destination,
          });
          const prefix =
            reg.forcesShelter && intent.nights === 'bivouac'
              ? `ALERTE RÉGLEMENTATION (${entry.cc} · ${reg.legalBadge}) : ${reg.summary}`
              : `Réglementation bivouac (${entry.cc} · ${reg.legalBadge}) : ${reg.summary}`;
          bivouacNotes.push(prefix);

          if (visitedCountries.length > 1 && entry.cc !== homeCountry.toUpperCase()) {
            const req = entryRequirement(homeCountry, entry.cc);
            const visaLbl =
              req && req.kind !== 'non_confirme'
                ? ENTRY_LABELS[req.kind] ?? req.kind
                : 'Passeport valide 6 mois recommandé';
            const cur = currencyOfCountry(entry.cc);
            const plug = plugFact(entry.cc, entry.sampleDay?.to ?? entry.cc);
            multiCountryFormalities.push(
              `${entry.cc} (${entry.sampleDay?.to ?? entry.cc}) : ${visaLbl}${cur ? ` · Devise ${cur}` : ''}${plug ? ` · ${plug}` : ''}`
            );
          }
        }

        econ.safetyNotes = [...bivouacNotes, ...econ.safetyNotes];
        if (multiCountryFormalities.length > 0) {
          econ.formalities = [...multiCountryFormalities, ...econ.formalities];
        }

        if (transitousPlan) {
          econ.formalities = [
            `Accès sans voiture vérifié (Transitous GTFS) : ${transitousPlan.summary}`,
            ...econ.formalities,
          ];
          const primaryTransport = econ.bookings.find((b) => b.vertical === 'transport');
          if (primaryTransport && intent.carFree) {
            primaryTransport.subtitle = `${transitousPlan.summary} · ${primaryTransport.subtitle}`;
          }
        }

        // Mettre à jour le prix estimé par nuit dans les jours
        const nightsCount = Math.max(1, intent.durationDays - 1);
        const lodgingLine = econ.budgetLines.find((b) => b.id === 'b-lodging');
        const perNightPerPers = lodgingLine ? Math.round(lodgingLine.perPersonEur / nightsCount) : null;
        for (const d of days) {
          if (d.stayName) d.stayPriceEur = perNightPerPers;
        }

        const biomechanics = await computeTripBiomechanicsRust({
          days,
          kit,
          activity: intent.activity,
          level: intent.level,
        }).catch(() => null);

        // Enrichissement copilote IA « Guide Complet » (1 appel JSON ZDR + curateur POIs réels + pièges locaux)
        const verifiedPoisForCopilot = (mapPois ?? []).slice(0, 14).map((p) => ({
          day: 1,
          name: p.name,
          kind: p.category,
        }));
        const wornGearLabels = brainGear.wornOutItems.map((i) => i.label);

        const [copilotBriefing, decisionNodes] = await Promise.all([
          enrichPlanWithCopilot({
            plan: verifiedPlan,
            destination: intent.destination,
            countryCode,
            userId,
            hasSensitiveHealthData: brainPhysiology.rehabPainHigh,
            verifiedPois: verifiedPoisForCopilot,
            wornGearLabels,
          }).catch(() => verifiedPlan.copilotBriefing),
          buildCorridorDecisionNodes({
            supabase,
            intent,
            fusion,
            days,
            dayStates: verifiedPlan.days.map((d) => d.state),
            mapPois: mapPois ?? [],
            aiStageActivities,
          }).catch(() => []),
        ]);

        // Centraliser TOUTES les activités réservables, sorties Club & attentions de parcours dans l'onglet Réservations (zéro plafond)
        const existingBookingIds = new Set(econ.bookings.map((b) => b.id));
        const activityBookings = decisionNodes
          .filter(
            (n) =>
              n.kind === 'activity_gem' ||
              n.kind === 'club_outing' ||
              n.kind === 'petit_plaisir'
          )
          .map((n) => {
            const dayObj = days.find((d) => d.day === n.day);
            const isClub = n.kind === 'club_outing';
            const isPleasure = n.kind === 'petit_plaisir';
            const estPrice =
              typeof n.costDeltaEur === 'number' && Number.isFinite(n.costDeltaEur) && n.costDeltaEur >= 0
                ? Math.round(n.costDeltaEur * Math.max(1, intent.partySize))
                : isClub
                  ? 0
                  : isPleasure
                    ? 18 * Math.max(1, intent.partySize)
                    : fusion.inferredProfile === 'aventurier'
                      ? 45 * Math.max(1, intent.partySize)
                      : 28 * Math.max(1, intent.partySize);
            return {
              id: `offer-${n.id}`,
              vertical: 'activity' as const,
              provider: isClub ? 'lkdv-club' : isPleasure ? 'lkdv-attentions' : 'lkdv-activities',
              title: n.title,
              subtitle: `J${n.day} (${dayObj?.date ?? intent.startDate}) · ${n.badge}${n.timeSlot ? ` · ${n.timeSlot}` : ''}`,
              amountEur: estPrice,
              currency: 'EUR',
              date: dayObj?.date ?? intent.startDate,
              dayNumber: n.day,
              chapterId: dayObj?.chapterId ?? null,
              provenanceBadge: n.provenanceBadge ?? null,
              bookableInApp: !n.externalUrl,
              externalUrl: n.externalUrl ?? null,
            };
          })
          .filter((b) => !existingBookingIds.has(b.id));
        if (activityBookings.length > 0) {
          econ.bookings.push(...activityBookings);
        }

        const brainMeta: CompasBrainPlanMetadata = {
          solverVersion: verifiedPlan.solverVersion,
          lifecycleState: verifiedPlan.lifecycleState,
          solveTimeMs: verifiedPlan.solveTimeMs,
          abstained: verifiedPlan.abstained,
          abstentionReason: verifiedPlan.abstentionReason,
          activeVetoes: verifiedPlan.activeVetoes,
          invariantsAllPassed: verifiedPlan.invariants.allPassed,
          invariants: verifiedPlan.invariants.checks,
          dayStates: verifiedPlan.days.map((d) => d.state),
          variants: verifiedPlan.variants,
          tradeoffs: verifiedPlan.tradeoffs,
          copilotBriefing,
          decisionNodes,
        };

        const highlights: string[] = [];
        if (dnaAlignmentSummary) {
          highlights.push(dnaAlignmentSummary);
        } else if (fusion.dna?.summaryLine) {
          highlights.push(fusion.dna.summaryLine);
        }
        if (brainMeta?.copilotBriefing.summary) {
          highlights.push(brainMeta.copilotBriefing.summary);
        }
        if (wornCount > 0 && socialOfferCount > 0) {
          const firstAlert = kit.find((k) => k.explicitRecommendation && k.socialOffers.length > 0);
          if (firstAlert?.explicitRecommendation) highlights.push(firstAlert.explicitRecommendation);
        }
        highlights.push(
          `Calibré automatiquement pour ton ADN ${fusion.dna?.archetype ?? fusion.inferredProfile} (${intent.level}) · ${intent.durationDays} jours.`,
          `${ownedCount}/${kit.length} équipements déjà prêts dans ton inventaire LKDV.`
        );

        let tripId: string | null = existingTripId ?? null;
        let tripSlug: string | null = null;
        let persisted = false;

        const planBase: CompasV6Plan = {
          tripId,
          tripSlug,
          persisted: false,
          prompt,
          title: `${intent.destination} · ${intent.durationDays}j`,
          origin: intent.origin,
          destination: intent.destination,
          countryCode,
          startDate: intent.startDate,
          endDate: intent.endDate,
          durationDays: intent.durationDays,
          partySize: intent.partySize,
          activity: intent.activity,
          pace: intent.pace,
          nights: intent.nights,
          level: intent.level,
          carFree: intent.carFree,
          profileAdaptedAs: fusion.inferredProfile,
          usedAi,
          deductions: intent.deductions,
          highlights,
          days,
          chapters,
          prolongation,
          dnaDigest: fusion.dna
            ? {
                archetype: fusion.dna.archetype,
                implicitWishes: fusion.dna.implicitWishes.slice(0, 6),
                practicedSports: fusion.dna.practicedSports.slice(0, 6),
                summaryLine: fusion.dna.summaryLine,
              }
            : null,
          kit,
          budgetLines: econ.budgetLines,
          totalBudgetEur: econ.totalBudgetEur,
          budgetPerPersonEur: econ.budgetPerPersonEur,
          targetBudgetEur: intent.budgetEur ?? econ.totalBudgetEur,
          budgetAlert: econ.budgetAlert,
          bookings: econ.bookings,
          weatherSummary,
          dayWeather,
          routeGeojson: routeGeojson
            ? { type: 'LineString', coordinates: routeGeojson.coordinates }
            : null,
          routeSegments: routeGeojson?.segments ?? null,
          mapPois,
          formalities: econ.formalities,
          safetyNotes: econ.safetyNotes,
          biomechanics,
          brain: brainMeta,
          generatedAt: new Date().toISOString(),
        };

        try {
          const slug = slugify(`${intent.destination}-${intent.durationDays}j`);
          const tripPayload = {
            title: planBase.title,
            destination_name: intent.destination,
            destination_country_code: countryCode,
            start_date: intent.startDate,
            end_date: intent.endDate,
            primary_activity: intent.activity,
            budget_planned: econ.totalBudgetEur,
            budget_currency: 'EUR',
            metadata: {
              compas: {
                v6: planBase,
                origin: intent.origin,
                partySize: intent.partySize,
                anchor: { lat: destLat, lon: destLon, name: intent.destination },
              },
            },
          };

          if (tripId) {
            const { data: updated } = await supabase
              .from('trips')
              .update(tripPayload)
              .eq('id', tripId)
              .eq('user_id', userId)
              .select('id, slug')
              .maybeSingle();
            if (updated) {
              tripId = String(updated.id);
              tripSlug = String(updated.slug);
              persisted = true;
            }
          }

          if (!persisted) {
            const { data: created } = await supabase
              .from('trips')
              .insert({
                ...tripPayload,
                user_id: userId,
                slug,
                status: 'planning',
              })
              .select('id, slug')
              .maybeSingle();
            if (created) {
              tripId = String(created.id);
              tripSlug = String(created.slug);
              persisted = true;
            }
          }

          if (persisted && tripId) {
            await supabase.from('trip_steps').delete().eq('trip_id', tripId);
            if (days.length > 0) {
              const stepsToPersist =
                days.length <= 180
                  ? days
                  : sampleStageIndices(days.length, 180).map((idx) => days[idx]);
              await supabase.from('trip_steps').insert(
                stepsToPersist.map((d, i) => ({
                  trip_id: tripId,
                  day_number: d.day,
                  order_index: i,
                  title: d.title,
                  latitude: d.lat,
                  longitude: d.lon,
                  distance_km: d.distanceKm,
                  elevation_gain_m: d.elevationGainM,
                  accommodation_name: d.stayName,
                  transport_mode: d.move,
                  source: 'compas_v6',
                }))
              );
            }
            await supabase
              .from('compas_plan_snapshots')
              .insert({
                trip_id: tripId,
                user_id: userId,
                solver_version: brainMeta.solverVersion,
                lifecycle_state: brainMeta.lifecycleState,
                invariants_passed: brainMeta.invariantsAllPassed,
                invariant_report: brainMeta.invariants,
                copilot_mode: brainMeta.copilotBriefing.mode,
                plan_payload: {
                  title: planBase.title,
                  days: planBase.days,
                  variants: brainMeta.variants,
                  tradeoffs: brainMeta.tradeoffs,
                },
              })
              .then(() => undefined, () => undefined);
            await setActiveAdventureAction(tripId).catch(() => undefined);
          }
        } catch (err) {
          console.warn('[compas-v6] persistance partielle:', err instanceof Error ? err.message : err);
        }

        // Évaluation proactive LKDV Cortex (100 % déterministe < 25 ms) + persistance garantie via after()
        try {
          const firstDay = planBase.days[0];
          const firstWeather = dayWeather[0];
          const maxWindKmh = Math.max(0, ...dayWeather.map((w) => Number(w.windKmh ?? 0)));
          const hasStorm =
            dayWeather.some((w) => Number(w.code ?? 0) >= 95 || Number(w.windKmh ?? 0) >= 50) ||
            /orage|storm|tempête/i.test(weatherSummary);
          const { twin } = await loadOrBuildExplorerTwinDb(userId, {
            level: 'regulier',
            archetype: 'polyvalent',
            gearSummary: {
              basePackKg: Math.max(4, Math.min(18, (planBase.packWeightGrams ?? 8000) / 1000)),
              sleepingBagComfortC: 5,
              criticalWearAlerts: 0,
            },
            wishes: [],
            clubs: [],
            pokedexKingdoms: [],
            typicalDailyBudgetEur: Math.round(
              (planBase.budgetPerPersonEur || 90) / Math.max(1, planBase.durationDays || 1)
            ),
          });
          const cortexOut = evaluateCortex({
            trigger: 'trip_check',
            surface: 'compas',
            twin,
            targetEntityType: 'trip',
            targetEntityId: tripId ?? null,
            context: {
              stage: firstDay
                ? {
                    distanceKm: firstDay.distanceKm ?? 14,
                    elevationGainM: firstDay.elevationGainM ?? 600,
                    departHour: 8.5,
                    sunsetHour: 19.5,
                    mode: 'trail',
                  }
                : undefined,
              weather:
                firstWeather || hasStorm
                  ? {
                      valleyTempC: firstWeather?.minC ?? (minTempC ?? 10),
                      valleyElevationM: 600,
                      targetElevationM: Math.max(600, Number(demMaxAlt ?? 1500)),
                      windKmh: maxWindKmh > 0 ? maxWindKmh : hasStorm ? 55 : 15,
                      stormExpectedAfterHour: hasStorm ? 14 : undefined,
                    }
                  : undefined,
            },
          });
          if (cortexOut.proposals.length > 0) {
            after(async () => {
              await persistProactiveProposalsDb(userId, cortexOut.proposals);
            });
          }
        } catch {
          /* non-bloquant */
        }

        send({
          type: 'done',
          plan: {
            ...planBase,
            tripId,
            tripSlug,
            persisted,
          },
        });
      } catch (err) {
        console.error('[compas-v6/generate]', err);
        send({
          type: 'error',
          message: 'Impossible de finaliser la génération pour le moment. Réessaie en un clic.',
        });
      } finally {
        if (!streamClosed) {
          streamClosed = true;
          try {
            controller.close();
          } catch {
            /* flux déjà fermé par le client */
          }
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
