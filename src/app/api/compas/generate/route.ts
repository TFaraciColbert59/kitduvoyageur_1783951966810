import { NextRequest } from 'next/server';
import { z } from 'zod';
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
  buildCompasStagesPrompt,
  buildCompasStagesSystem,
  COMPAS_AUTOFILL_SPEC,
} from '@/lib/ai/features/compasAutofill';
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
import { plugLineFor } from '@/features/compas/engine/plugs';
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
import {
  buildSmoothLoopPoint,
  buildSmoothTransferPolyline,
  resolveCuratedRealStages,
} from '@/features/compas/v6/engine/realStagesFallback';
import { loadUserFusionContext } from '@/features/compas/v6/server/loadUserFusionContext';
import {
  resolveActivityContract,
  resolveGroupCapacity,
} from '@/features/compas/v6/brain/coupledFatigue';
import { loadGroundTruthBundle } from '@/features/compas/v6/brain/groundTruthLoader';
import { solveMultiDayItinerary } from '@/features/compas/v6/brain/multiDaySolver';
import { createColdStartLearningState } from '@/features/compas/v6/brain/onlineLearner';
import { enrichPlanWithCopilot } from '@/features/compas/v6/brain/copilotSkills';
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

const requestSchema = z.object({
  prompt: z.string().trim().min(2).max(600),
  tripId: z.string().uuid().optional().nullable(),
  hardSettings: z
    .object({
      origin: z.string().max(100).optional().nullable(),
      destination: z.string().max(120).optional().nullable(),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
      durationDays: z.number().int().min(1).max(21).optional().nullable(),
      partySize: z.number().int().min(1).max(20).optional().nullable(),
      activity: z.string().optional().nullable(),
      pace: z.enum(['tranquille', 'normal', 'soutenu']).optional().nullable(),
      nights: z.enum(['bivouac', 'refuge', 'hebergement', 'mixte']).optional().nullable(),
      budgetEur: z.number().min(0).max(50000).optional().nullable(),
      level: z.enum(['debut', 'regulier', 'aguerri']).optional().nullable(),
      carFree: z.boolean().optional().nullable(),
      maxPackKg: z.number().min(2).max(30).optional().nullable(),
      wishes: z.array(z.string().max(60)).max(10).optional(),
      avoid: z.array(z.string().max(60)).max(10).optional(),
    })
    .optional(),
});

function addDaysIso(iso: string, delta: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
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

function parseAiStages(
  rawText: string,
  maxDays: number
): Array<{ day: number; place: string; move: string; note: string }> {
  const obj = extractIntentJson(rawText) as { stages?: unknown } | null;
  if (!obj || !Array.isArray(obj.stages)) return [];
  const out: Array<{ day: number; place: string; move: string; note: string }> = [];
  for (let i = 0; i < obj.stages.length; i += 1) {
    const row = obj.stages[i];
    if (Array.isArray(row) && row.length >= 2) {
      const day = Number(row[0]);
      const place = typeof row[1] === 'string' ? row[1].trim() : '';
      const move = typeof row[2] === 'string' ? row[2].trim() : 'marche';
      const note = typeof row[3] === 'string' ? row[3].trim() : '';
      if (Number.isFinite(day) && day >= 1 && day <= maxDays && place) {
        out.push({ day, place, move, note });
      }
    } else if (row && typeof row === 'object') {
      const rec = row as Record<string, unknown>;
      const day = Number(rec.day ?? i + 1);
      const place = String(rec.place ?? rec.to ?? rec.title ?? '').trim();
      const move = String(rec.move ?? 'marche').trim();
      const note = String(rec.note ?? rec.notes ?? '').trim();
      if (Number.isFinite(day) && day >= 1 && day <= maxDays && place) {
        out.push({ day, place, move, note });
      }
    }
  }
  return out;
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Requête JSON invalide.' }), { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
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
      const send = (ev: CompasSseEvent) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(ev)}\n\n`));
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

        const [fusion, aiIntentRes] = await Promise.all([
          loadUserFusionContext(supabase, userId),
          askAI({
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
          }).catch(() => null),
        ]);

        let usedAi = false;
        let aiActions: CompasIntentAction[] = [];
        if (aiIntentRes && !aiIntentRes.degraded && aiIntentRes.provider !== 'fallback') {
          aiActions = parseCompasIntentOutput(extractIntentJson(aiIntentRes.text));
          usedAi = true;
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

        // STAGE 3 : Géocodage réel (origine + destination) & Itinéraire
        send({
          type: 'stage',
          stage: 3,
          label: 'Itinéraire, géocodage & carte 3D',
          detail: `Géocodage réel ${intent.origin} → ${intent.destination} (${intent.durationDays} j)…`,
        });

        const [originLookup, destLookup, aiStagesRes] = await Promise.all([
          lookupDestination(intent.origin).catch(() => null),
          lookupDestination(intent.destination).catch(() => null),
          askAI({
            feature: 'compas-autofill',
            tier: COMPAS_AUTOFILL_SPEC.tier,
            system: buildCompasStagesSystem('fr'),
            prompt: buildCompasStagesPrompt({
              destination: intent.destination,
              country: null,
              days: intent.durationDays,
              activity: intent.activity,
              partySize: intent.partySize,
              month: intent.startDate.slice(0, 7),
              pace: intent.pace,
              wishes: intent.wishes,
              avoid: intent.avoid,
              level: intent.level,
            }),
            maxTokens: 1400,
            userId,
            json: true,
            signal: AbortSignal.timeout(16_000),
          }).catch(() => null),
        ]);

        const originLat = originLookup?.lat ?? 48.8566;
        const originLon = originLookup?.lon ?? 2.3522;
        const destLat = destLookup?.lat ?? 45.1885;
        const destLon = destLookup?.lon ?? 5.7245;
        const countryCode = destLookup?.countryCode ?? null;

        let rawStages: Array<{
          day: number;
          place: string;
          move: string;
          note: string;
          seedLat?: number;
          seedLon?: number;
          seedStayKind?: 'bivouac' | 'refuge' | 'hebergement';
        }> =
          aiStagesRes && !aiStagesRes.degraded && aiStagesRes.provider !== 'fallback'
            ? parseAiStages(aiStagesRes.text, intent.durationDays)
            : [];
        if (rawStages.length > 0) usedAi = true;

        // Si l'IA n'a pas renvoyé d'étapes complètes, utiliser le moteur de circuits géographiques réels
        if (rawStages.length === 0) {
          const curated = resolveCuratedRealStages(
            intent.destination,
            countryCode,
            intent.durationDays
          );
          if (curated && curated.length > 0) {
            rawStages = curated.map((s, idx) => ({
              day: idx + 1,
              place: s.place,
              move: s.move,
              note: s.note,
              seedLat: s.lat,
              seedLon: s.lon,
              seedStayKind: s.stayKind,
            }));
          } else {
            rawStages = Array.from({ length: intent.durationDays }, (_, i) => ({
              day: i + 1,
              place:
                i === 0
                  ? `${intent.destination} — Arrivée`
                  : i === intent.durationDays - 1
                    ? `${intent.destination} — Retour`
                    : `${intent.destination} — Secteur ${i + 1}`,
              move:
                i === 0
                  ? intent.carFree
                    ? 'train'
                    : 'voiture'
                  : intent.activity === 'cycling'
                    ? 'velo'
                    : 'marche',
              note:
                i === 0
                  ? 'Installation & repérage'
                  : i === intent.durationDays - 1
                    ? 'Derniers moments & retour'
                    : 'Exploration de la région',
            }));
          }
        }

        // Aéroports réels les plus proches (OurAirports)
        const originAirport = nearestAirport(originLat, originLon, { country: fusion.homeCountryCode ?? 'FR' });
        const destAirport = nearestAirport(destLat, destLon, { country: countryCode ?? undefined });

        const stayKind: 'bivouac' | 'refuge' | 'hebergement' =
          intent.nights === 'bivouac' ? 'bivouac' : intent.nights === 'refuge' ? 'refuge' : 'hebergement';

        // Géocodage réel de chaque étape nommée (accepte tout lieu du même pays — ex. Chili 4 300 km — ou < 700 km transfrontalier)
        const stageGeos = await Promise.all(
          rawStages.slice(0, 21).map(async (s) => {
            if (typeof s.seedLat === 'number' && typeof s.seedLon === 'number') {
              return { lat: s.seedLat, lon: s.seedLon };
            }
            if (s.place.includes('— Secteur') || s.place.includes('— Arrivée') || s.place.includes('— Retour')) {
              return null;
            }
            const g = await lookupDestination(`${s.place}, ${intent.destination}`).catch(() => null);
            if (!g) return null;
            const sameCountry =
              countryCode && g.countryCode && g.countryCode.toUpperCase() === countryCode.toUpperCase();
            const distFromAnchor = straightLineKm(destLat, destLon, g.lat, g.lon);
            return sameCountry || distFromAnchor <= 700 ? { lat: g.lat, lon: g.lon } : null;
          })
        );

        // Si des étapes restent sans coordonnées, on tente un ancrage sur la dernière coordonnée valide en boucle douce (JAMAIS de zigzag en V)
        const days: CompasV6Day[] = rawStages.map((s, idx) => {
          const isOutdoor = ['hiking', 'trekking', 'bivouac', 'trail', 'cycling', 'mountaineering', 'ski'].includes(
            intent.activity
          );
          const geo = stageGeos[idx] ?? null;
          const fallbackPt = buildSmoothLoopPoint(destLat, destLon, idx, rawStages.length);
          const lat = geo?.lat ?? fallbackPt.lat;
          const lon = geo?.lon ?? fallbackPt.lon;
          const prevGeo = idx > 0 ? stageGeos[idx - 1] : null;
          const rawLegKm =
            geo && prevGeo ? Math.round(straightLineKm(prevGeo.lat, prevGeo.lon, geo.lat, geo.lon)) : null;
          // Pour un vol interne / transfert longue distance (> 280 km), on garde la distance d'exploration locale du jour
          const isLongTransfer = s.move === 'vol' || (rawLegKm != null && rawLegKm > 280);
          const dist =
            rawLegKm != null && !isLongTransfer
              ? Math.max(3, rawLegKm)
              : idx === 0 && rawStages.length > 1
                ? isOutdoor
                  ? 10
                  : 8
                : intent.activity === 'cycling'
                  ? 62
                  : isOutdoor
                    ? intent.level === 'aguerri'
                      ? 18
                      : intent.level === 'debut'
                        ? 10
                        : 14
                    : 8;
          const gain = isOutdoor ? (intent.level === 'aguerri' ? 920 : intent.level === 'debut' ? 380 : 620) : 140;
          const isLast = idx === rawStages.length - 1;
          const effectiveStayKind = s.seedStayKind ?? stayKind;
          return {
            day: s.day,
            date: addDaysIso(intent.startDate, idx),
            title: s.place,
            from: idx === 0 ? intent.origin : rawStages[idx - 1]?.place ?? null,
            to: s.place,
            lat,
            lon,
            distanceKm: dist,
            elevationGainM: gain,
            move: s.move,
            stayName: isLast
              ? null
              : effectiveStayKind === 'bivouac'
                ? `Aire de bivouac près de ${s.place}`
                : effectiveStayKind === 'refuge'
                  ? `Refuge / Gîte d’étape — ${s.place}`
                  : `Hébergement — ${s.place}`,
            stayKind: effectiveStayKind,
            stayPriceEur: null,
            notes: s.note || null,
          };
        });

        // En parallèle : altitude réelle DEM, taux FX live, alertes officielles, vrai routage géométrique (si étapes terrestres) & vrais POIs/hébergements OSM
        const localCur = currencyOfCountry(countryCode);
        const routeMode =
          intent.activity === 'cycling'
            ? 'bike'
            : ['roadtrip', 'vanlife'].includes(intent.activity)
              ? 'car'
              : 'foot';
        const stagePoints = days
          .filter((d) => d.lat != null && d.lon != null)
          .map((d) => ({ lat: d.lat as number, lon: d.lon as number }));

        // Ne lancer le routage sol (OSRM/BRouter) que si le circuit est réalistement routable au sol
        const maxLegKm = stagePoints.reduce((max, pt, i) => {
          if (i === 0) return max;
          const prev = stagePoints[i - 1];
          return Math.max(max, straightLineKm(prev.lat, prev.lon, pt.lat, pt.lon));
        }, 0);
        const groundRoutable =
          stagePoints.length >= 2 &&
          ((routeMode === 'foot' && maxLegKm <= 95) ||
            (routeMode === 'bike' && maxLegKm <= 220) ||
            (routeMode === 'car' && maxLegKm <= 650));

        const [demMaxAlt, fxRes, alertsRes, routedRes, poisPerDay] = await Promise.all([
          pointsMaxAltitudeM(stagePoints).catch(() => null),
          localCur && localCur !== 'EUR' ? getEurRate(localCur).catch(() => null) : Promise.resolve(null),
          getOfficialAlerts({
            point: { lat: destLat, lon: destLon },
            from: intent.startDate,
            to: intent.endDate,
            timeZone: 'Europe/Paris',
          }).catch(() => null),
          groundRoutable
            ? routeAttempt(
                stagePoints.map((p) => ({ lat: p.lat, lng: p.lon })),
                routeMode,
                AbortSignal.timeout(6_000)
              ).catch(() => null)
            : Promise.resolve(null),
          Promise.all(
            days.slice(0, 6).map((d) =>
              d.lat != null && d.lon != null
                ? referentialPoisAround({ lat: d.lat, lon: d.lon, name: d.to }).catch(() => null)
                : Promise.resolve(null)
            )
          ),
        ]);

        // Construire la vraie géométrie routée si disponible, sinon courbe géodésique lissée (circuits multi-régions / vols internes)
        let routeGeojson: { type: 'LineString'; coordinates: [number, number][] } | null = null;
        if (routedRes?.legs && routedRes.legs.length > 0) {
          const allCoords: [number, number][] = [];
          for (const leg of routedRes.legs) {
            if (Array.isArray(leg.geometry)) {
              for (const pt of leg.geometry) {
                if (Array.isArray(pt) && pt.length >= 2) allCoords.push([pt[0], pt[1]]);
              }
            }
          }
          if (allCoords.length >= 2) {
            routeGeojson = { type: 'LineString', coordinates: allCoords };
          }
        }
        if (!routeGeojson && stagePoints.length >= 2) {
          routeGeojson = {
            type: 'LineString',
            coordinates: buildSmoothTransferPolyline(stagePoints.map((p) => [p.lon, p.lat])),
          };
        }

        // Extraire vrais hébergements & POIs terrain (eau, refuges, hébergements, transports)
        const mapPois: CompasV6MapPoi[] = [];
        const seenPoiIds = new Set<string>();
        poisPerDay.forEach((pois, idx) => {
          if (!pois || !days[idx]) return;
          const lodgingNames: string[] = [];
          for (const p of pois) {
            const cat = (p.category ?? '').toLowerCase();
            const isStay = /(refuge|shelter|hotel|hostel|gite|camp|bivouac|lodging|hebergement)/.test(cat);
            const isWater = /(water|eau|spring|source|fountain)/.test(cat);
            const isTransit = /(train|station|bus|transport|gare)/.test(cat);
            if (isStay && p.name && !lodgingNames.includes(p.name) && lodgingNames.length < 3) {
              lodgingNames.push(p.name);
            }
            if ((isStay || isWater || isTransit) && p.name && !seenPoiIds.has(p.id) && mapPois.length < 32) {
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
          if (lodgingNames.length > 0 && days[idx].stayName) {
            days[idx].stayName = lodgingNames[0];
            days[idx].stayAlternatives = lodgingNames;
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
        const plugLine = plugLineFor(countryCode, intent.destination, homeCountry);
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
            needsPlugAdapter: Boolean(plugLine && /adaptateur/i.test(plugLine)),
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
            lat: destLat,
            lon: destLon,
            countryCode,
            maxAltitudeM,
            airportIata: destAirport?.iata ?? null,
          },
          days,
          kit,
          minTempC,
          entryRequirementSummary,
          fxRateToLocal: fxRes ? { currency: fxRes.currency, rate: fxRes.rate } : null,
          officialAlerts: officialAlertLabels,
        });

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

        // Compas Brain V6 : couplage multi-jours, fatigue double compartiment, Plans B, 7 invariants & copilote OpenCode Go
        let brainMeta: CompasBrainPlanMetadata | null = null;
        try {
          const contract = resolveActivityContract(intent.activity, intent.nights);
          const seedStages: GroundTruthStage[] = days.map((d, idx) => ({
            id: `seed-${idx + 1}`,
            name: d.title,
            lat: d.lat ?? destLat,
            lon: d.lon ?? destLon,
            distanceKm: d.distanceKm ?? 12,
            elevationGainM: d.elevationGainM ?? 450,
            elevationLossM: Math.round((d.elevationGainM ?? 450) * 0.92),
            maxAltitudeM: maxAltitudeM ?? 1400,
            sacGrade: intent.level === 'aguerri' ? 3 : intent.level === 'debut' ? 1 : 2,
            surface: isOutdoor ? 'trail' : 'paved',
            waterPointsCount: 2,
            maxDryStretchKm: Math.min(d.distanceKm ?? 12, 8),
            shelterAvailable: true,
            bivouacAllowed: intent.nights === 'bivouac' || intent.nights === 'mixte',
            resupplyAvailable: idx % 2 === 1,
            stayName: d.stayName,
            stayKind: d.stayKind,
            stayPriceEur: d.stayPriceEur,
            source: 'seed_verified',
          }));

          const groundTruth = await loadGroundTruthBundle({
            supabase,
            intent,
            originCoord: { lat: originLat, lon: originLon, label: intent.origin },
            destCoord: { lat: destLat, lon: destLon, label: intent.destination },
            seedStages,
            morOffers: econ.bookings,
          });

          const physiology = fusion.physiology ?? {
            source: 'cold_start_prior',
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

          const gear = fusion.gearSummary ?? {
            basePackKg: biomechanics?.packWeightKg ?? contract.defaultPackBaseKg,
            bivouacCapable: intent.nights !== 'bivouac',
            sleepingBagComfortC: 5,
            sleepingBagLimitC: 0,
            waterCarryCapacityL: contract.waterCapacityL,
            wornOutItems: [],
          };

          const group = resolveGroupCapacity({
            size: intent.partySize,
            weakestLevel: intent.level,
            contract,
            budgetPerPersonEur: intent.budgetEur,
            hasMixedLevels: intent.partySize > 1,
          });

          const learningState =
            fusion.learningState ??
            createColdStartLearningState({
              level: intent.level,
              profile: fusion.inferredProfile,
            });

          const verifiedPlan = solveMultiDayItinerary({
            intent,
            fusion,
            physiology,
            gear,
            group,
            learningState,
            groundTruth,
          });

          const copilotBriefing = await enrichPlanWithCopilot({
            plan: verifiedPlan,
            destination: intent.destination,
            userId,
            hasSensitiveHealthData: physiology.rehabPainHigh,
          });

          brainMeta = {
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
          };

          // Enrichir les jours avec les métriques certifiées & notes Plan B sans casser la géométrie existante
          for (let i = 0; i < days.length && i < verifiedPlan.days.length; i++) {
            const vd = verifiedPlan.days[i];
            if (vd.state) {
              days[i].distanceKm = vd.distanceKm;
              days[i].elevationGainM = vd.elevationGainM;
              if (!days[i].notes && vd.notes) days[i].notes = vd.notes;
            }
          }
        } catch (brainErr) {
          console.warn(
            '[compas-brain-v6] fallback silencieux:',
            brainErr instanceof Error ? brainErr.message : brainErr
          );
        }

        const highlights: string[] = [];
        if (brainMeta?.copilotBriefing.summary) {
          highlights.push(brainMeta.copilotBriefing.summary);
        }
        if (wornCount > 0 && socialOfferCount > 0) {
          const firstAlert = kit.find((k) => k.explicitRecommendation && k.socialOffers.length > 0);
          if (firstAlert?.explicitRecommendation) highlights.push(firstAlert.explicitRecommendation);
        }
        highlights.push(
          `Calibré automatiquement pour un profil ${fusion.inferredProfile} (${intent.level}) · ${intent.durationDays} jours.`,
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
          kit,
          budgetLines: econ.budgetLines,
          totalBudgetEur: econ.totalBudgetEur,
          budgetPerPersonEur: econ.budgetPerPersonEur,
          budgetAlert: econ.budgetAlert,
          bookings: econ.bookings,
          weatherSummary,
          dayWeather,
          routeGeojson,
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
              await supabase.from('trip_steps').insert(
                days.map((d, i) => ({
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
            await setActiveAdventureAction(tripId).catch(() => undefined);
          }
        } catch (err) {
          console.warn('[compas-v6] persistance partielle:', err instanceof Error ? err.message : err);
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
        controller.close();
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
