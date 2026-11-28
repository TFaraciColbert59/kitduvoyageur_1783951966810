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
import { getCompasWeather, getClimateNormals } from '@/features/compas/server/weather';
import { setActiveAdventureAction } from '@/features/hub/context/activeAdventureServer';
import { resolveIntentWithDeductions } from '@/features/compas/v6/engine/deductionEngine';
import { buildFusionKit } from '@/features/compas/v6/engine/fusionGearEngine';
import { computeTripBiomechanicsRust } from '@/features/compas/v6/engine/rustBiomechanics';
import { loadUserFusionContext } from '@/features/compas/v6/server/loadUserFusionContext';
import type {
  CompasHardSettings,
  CompasSseEvent,
  CompasV6BookingOffer,
  CompasV6BudgetLine,
  CompasV6Day,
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

function parseAiStages(rawText: string, maxDays: number): Array<{ day: number; place: string; move: string; note: string }> {
  const obj = extractIntentJson(rawText) as { stages?: unknown } | null;
  if (!obj || !Array.isArray(obj.stages)) return [];
  const out: Array<{ day: number; place: string; move: string; note: string }> = [];
  for (const row of obj.stages) {
    if (!Array.isArray(row) || row.length < 2) continue;
    const day = Number(row[0]);
    const place = typeof row[1] === 'string' ? row[1].trim() : '';
    const move = typeof row[2] === 'string' ? row[2].trim() : 'marche';
    const note = typeof row[3] === 'string' ? row[3].trim() : '';
    if (Number.isFinite(day) && day >= 1 && day <= maxDays && place) {
      out.push({ day, place, move, note });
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
            userId: userId ?? undefined,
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

        // Fusion actions (IA + règles) sans doublon de type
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

        // STAGE 3 : Itinéraire & Géocodage
        send({
          type: 'stage',
          stage: 3,
          label: 'Itinéraire & carte 3D',
          detail: `Construction de ${intent.durationDays} jours autour de ${intent.destination}…`,
        });

        const [destGeo, aiStagesRes] = await Promise.all([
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
            maxTokens: 1200,
            userId: userId ?? undefined,
            json: true,
            signal: AbortSignal.timeout(10_000),
          }).catch(() => null),
        ]);

        let rawStages =
          aiStagesRes && !aiStagesRes.degraded && aiStagesRes.provider !== 'fallback'
            ? parseAiStages(aiStagesRes.text, intent.durationDays)
            : [];
        if (rawStages.length > 0) usedAi = true;

        if (rawStages.length === 0) {
          rawStages = Array.from({ length: intent.durationDays }, (_, i) => ({
            day: i + 1,
            place:
              i === 0
                ? `${intent.destination} — Arrivée`
                : i === intent.durationDays - 1
                  ? `${intent.destination} — Retour`
                  : `${intent.destination} — Étape ${i + 1}`,
            move: i === 0 ? (intent.carFree ? 'train' : 'voiture') : intent.activity === 'cycling' ? 'velo' : 'marche',
            note: i === 0 ? 'Installation & repérage' : i === intent.durationDays - 1 ? 'Derniers moments & retour' : 'Exploration principale',
          }));
        }

        const baseLat = destGeo?.lat ?? 45.1885;
        const baseLon = destGeo?.lon ?? 5.7245;
        const stayKind: 'bivouac' | 'refuge' | 'hebergement' =
          intent.nights === 'bivouac' ? 'bivouac' : intent.nights === 'refuge' ? 'refuge' : 'hebergement';
        const stayPricePerNight =
          stayKind === 'bivouac' ? 0 : stayKind === 'refuge' ? 52 : fusion.inferredProfile === 'aventurier' ? 75 : 95;

        const days: CompasV6Day[] = rawStages.map((s, idx) => {
          const isOutdoor = ['hiking', 'trekking', 'bivouac', 'trail', 'cycling', 'mountaineering'].includes(
            intent.activity
          );
          const dist =
            idx === 0 && rawStages.length > 1
              ? isOutdoor
                ? 11
                : 8
              : intent.activity === 'cycling'
                ? 62
                : isOutdoor
                  ? intent.level === 'aguerri'
                    ? 19
                    : intent.level === 'debut'
                      ? 10
                      : 15
                  : 6;
          const gain = isOutdoor ? (intent.level === 'aguerri' ? 950 : intent.level === 'debut' ? 380 : 650) : 120;
          const isLast = idx === rawStages.length - 1;
          return {
            day: s.day,
            date: addDaysIso(intent.startDate, idx),
            title: s.place,
            from: idx === 0 ? intent.origin : rawStages[idx - 1]?.place ?? null,
            to: s.place,
            lat: baseLat + idx * 0.045,
            lon: baseLon + (idx % 2 === 0 ? idx * 0.035 : -idx * 0.025),
            distanceKm: dist,
            elevationGainM: gain,
            move: s.move,
            stayName: isLast
              ? null
              : stayKind === 'bivouac'
                ? `Aire de bivouac près de ${s.place}`
                : stayKind === 'refuge'
                  ? `Refuge / Gîte d’étape — ${s.place}`
                  : `Hébergement sélectionné — ${s.place}`,
            stayKind,
            stayPriceEur: isLast ? null : stayPricePerNight,
            notes: s.note || null,
          };
        });

        // STAGE 4 : Sac intelligent fusionnel (inventaire + usure + abonnés + boutique)
        send({
          type: 'stage',
          stage: 4,
          label: 'Sac intelligent & offres réseau',
          detail: 'Croisement de ton inventaire, de l’usure et du matériel de tes abonnés…',
        });

        const kit = buildFusionKit({
          activity: intent.activity,
          nights: intent.nights,
          durationDays: intent.durationDays,
          startDate: intent.startDate,
          fusion,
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

        // STAGE 5 : Budget, réservations intégrées, météo, formalités & persistance
        send({
          type: 'stage',
          stage: 5,
          label: 'Budget, météo, sécurité & réservations',
          detail: 'Chiffrage complet et préparation du checkout intégré…',
        });

        const nightsCount = Math.max(0, intent.durationDays - 1);
        const transportPerPers = intent.carFree ? 85 : 65;
        const lodgingTotal = nightsCount * stayPricePerNight * intent.partySize;
        const mealsTotal = intent.durationDays * (stayKind === 'bivouac' ? 18 : 34) * intent.partySize;
        const gearCost = kit.reduce((sum, k) => {
          if (k.status === 'owned_ok') return sum;
          if (k.socialOffers[0]) {
            const s = k.socialOffers[0];
            if (s.listingMode === 'pret') return sum;
            if (s.listingMode === 'location') return sum + (s.priceEur ?? 8) * intent.durationDays;
            return sum + (s.priceEur ?? 35);
          }
          if (k.shopOffer) {
            return sum + (k.shopOffer.priceEur ?? (k.shopOffer.pricePerDay ? k.shopOffer.pricePerDay * intent.durationDays : 25));
          }
          return sum;
        }, 0);
        const transportTotal = transportPerPers * intent.partySize;

        const budgetLines: CompasV6BudgetLine[] = [
          {
            id: 'b-transport',
            category: 'transport',
            label: intent.carFree ? `Train / transport depuis ${intent.origin}` : `Trajet aller-retour depuis ${intent.origin}`,
            amountEur: transportTotal,
            perPersonEur: transportPerPers,
            detail: intent.carFree ? 'Sans voiture · estimation A/R' : 'Carburant & péages estimés',
          },
          {
            id: 'b-lodging',
            category: 'hebergement',
            label: `${nightsCount} nuit${nightsCount > 1 ? 's' : ''} (${stayKind})`,
            amountEur: lodgingTotal,
            perPersonEur: Math.round(lodgingTotal / Math.max(1, intent.partySize)),
            detail: stayKind === 'bivouac' ? 'Gratuit en zone autorisée' : `${stayPricePerNight} €/nuit/pers estimé`,
          },
          {
            id: 'b-meals',
            category: 'repas',
            label: `Repas & ravitaillement (${intent.durationDays} j)`,
            amountEur: mealsTotal,
            perPersonEur: Math.round(mealsTotal / Math.max(1, intent.partySize)),
            detail: stayKind === 'bivouac' ? 'Autonomie + vivres de course' : 'Restauration locale & pique-niques',
          },
        ];
        if (gearCost > 0) {
          budgetLines.push({
            id: 'b-gear',
            category: 'materiel',
            label: 'Complément matériel (réseau / boutique)',
            amountEur: Math.round(gearCost),
            perPersonEur: Math.round(gearCost),
            detail: 'Priorité aux prêts gratuits & locations de tes abonnés',
          });
        }

        const totalBudgetEur = budgetLines.reduce((s, b) => s + b.amountEur, 0);
        const budgetPerPersonEur = Math.round(totalBudgetEur / Math.max(1, intent.partySize));

        // Offres réservables directement en 1 clic dans LKDV
        const bookings: CompasV6BookingOffer[] = [
          {
            id: `offer-transport-${intent.startDate}`,
            vertical: intent.carFree ? 'flight' : 'car',
            provider: 'routestack',
            title: intent.carFree
              ? `Billet A/R ${intent.origin} → ${intent.destination}`
              : `Location / trajet ${intent.origin} → ${intent.destination}`,
            subtitle: `${intent.startDate} → ${intent.endDate} · ${intent.partySize} pers.`,
            amountEur: transportTotal,
            currency: 'EUR',
            date: intent.startDate,
            bookableInApp: true,
          },
        ];

        if (nightsCount > 0 && stayKind !== 'bivouac') {
          bookings.push({
            id: `offer-stay-${intent.startDate}`,
            vertical: 'hotel',
            provider: 'lkdv-stays',
            title: `${nightsCount} nuit${nightsCount > 1 ? 's' : ''} — ${days[0]?.stayName ?? intent.destination}`,
            subtitle: `${intent.startDate} → ${intent.endDate} · Annulation flexible`,
            amountEur: lodgingTotal,
            currency: 'EUR',
            date: intent.startDate,
            bookableInApp: true,
          });
        }

        bookings.push({
          id: `offer-activity-${intent.startDate}`,
          vertical: 'activity',
          provider: 'viator',
          title: `Expérience locale guidée à ${intent.destination}`,
          subtitle: 'Réservation directe avec confirmation instantanée',
          amountEur: 49 * intent.partySize,
          currency: 'EUR',
          date: intent.startDate,
          bookableInApp: true,
        });

        // Météo réelle (ou normales climatiques)
        let weatherSummary = 'Météo favorable prévue — vérifie les rafales 48h avant le départ.';
        try {
          const w = await getCompasWeather({
            origin: { lat: baseLat, lon: baseLon },
            tripDays: days
              .filter((d) => d.date && d.lat != null && d.lon != null)
              .map((d) => ({ day: d.day, date: d.date as string, lat: d.lat as number, lon: d.lon as number })),
            timeZone: 'Europe/Paris',
          });
          if (w && w.days.length > 0) {
            const minT = Math.min(...w.days.map((d) => d.tempMinC));
            const maxT = Math.max(...w.days.map((d) => d.tempMaxC));
            weatherSummary = `Prévisions MET Norway : ${Math.round(minT)}°C à ${Math.round(maxT)}°C sur la période (${w.days.length} jours analysés).`;
          } else {
            const normals = await getClimateNormals(baseLat, baseLon);
            const monthIdx = Math.max(0, Math.min(11, Number(intent.startDate.slice(5, 7)) - 1));
            const monthMin = normals?.minC?.[monthIdx];
            const monthMax = normals?.maxC?.[monthIdx];
            if (typeof monthMin === 'number' && typeof monthMax === 'number') {
              weatherSummary = `Normales saisonnières : ${Math.round(monthMin)}°C à ${Math.round(monthMax)}°C en moyenne à cette période.`;
            }
          }
        } catch {
          /* fallback texte ci-dessus */
        }

        const countryCode = destGeo?.countryCode ?? null;
        const isAbroad = countryCode && fusion.homeCountryCode && countryCode !== fusion.homeCountryCode;
        const formalities: string[] = [
          isAbroad
            ? `Pièce d’identité / passeport valide requis pour voyager vers ${intent.destination} (${countryCode}).`
            : 'Carte d’identité valide + carte Vitale / attestation mutuelle.',
          'Assurance responsabilité civile & rapatriement outdoor vérifiée.',
          intent.carFree
            ? 'Cartes de réduction train / transports enregistrées sur ton téléphone.'
            : 'Permis de conduire, carte grise et attestation d’assurance à jour.',
        ];

        const safetyNotes: string[] = [
          'Télécharge la carte offline dans Explorer avant de quitter le réseau.',
          'Partage ton itinéraire avec un contact de sécurité LKDV.',
          ...(wornCount > 0
            ? [`${wornCount} équipement(s) de ton inventaire nécessitent attention ou remplacement avant départ.`]
            : []),
        ];

        const highlights: string[] = [];
        if (wornCount > 0 && socialOfferCount > 0) {
          const firstAlert = kit.find((k) => k.explicitRecommendation && k.socialOffers.length > 0);
          if (firstAlert?.explicitRecommendation) highlights.push(firstAlert.explicitRecommendation);
        }
        highlights.push(
          `Calibré automatiquement pour un profil ${fusion.inferredProfile} (${intent.level}) · ${intent.durationDays} jours.`,
          `${ownedCount}/${kit.length} équipements déjà prêts dans ton inventaire LKDV.`
        );

        // Persistance Supabase si connecté
        let tripId: string | null = existingTripId ?? null;
        let tripSlug: string | null = null;
        let persisted = false;

        const biomechanics = await computeTripBiomechanicsRust({
          days,
          kit,
          activity: intent.activity,
          level: intent.level,
        }).catch(() => null);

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
          budgetLines,
          totalBudgetEur,
          budgetPerPersonEur,
          bookings,
          weatherSummary,
          formalities,
          safetyNotes,
          biomechanics,
          generatedAt: new Date().toISOString(),
        };

        if (userId) {
          try {
            const slug = slugify(`${intent.destination}-${intent.durationDays}j`);
            const tripPayload = {
              title: planBase.title,
              destination_name: intent.destination,
              destination_country_code: countryCode,
              start_date: intent.startDate,
              end_date: intent.endDate,
              primary_activity: intent.activity,
              budget_planned: totalBudgetEur,
              budget_currency: 'EUR',
              metadata: {
                compas: {
                  v6: planBase,
                  origin: intent.origin,
                  partySize: intent.partySize,
                  anchor: { lat: baseLat, lon: baseLon, name: intent.destination },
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
              // Synchroniser les étapes dans trip_steps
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
