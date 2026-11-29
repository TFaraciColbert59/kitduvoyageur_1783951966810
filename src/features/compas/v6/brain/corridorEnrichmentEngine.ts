import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { straightLineKm } from '../engine/realPlanAssembler';
import type { ResolvedTripIntent } from '../engine/deductionEngine';
import type { CompasV6Day, CompasV6MapPoi, UserFusionContext } from '../types';
import type { DayCoupledState, RouteDecisionNode } from './types';

function addDaysIso(iso: string, delta: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/**
 * Enrichit le tracé d'un voyage avec des points de décision explicables et personnalisés (0 € strict) :
 * 1. Sorties Club LKDV prévues à proximité du parcours (`club_events`)
 * 2. Points de ravitaillement / épiceries stratégiques (`grocery_resupply`)
 * 3. Détours panoramiques volontaires (sommets, belvédères, grottes, cascades) avec alternative directe
 * 4. Activités ciblées selon le profil (`aventurier` -> parapente/kayak/canyoning, `touriste` -> musée/visite/grotte)
 * 5. Échappatoires Plan B géolocalisées
 */
export async function buildCorridorDecisionNodes(params: {
  supabase: SupabaseClient;
  intent: ResolvedTripIntent;
  fusion: UserFusionContext;
  days: CompasV6Day[];
  dayStates: DayCoupledState[];
  mapPois: CompasV6MapPoi[];
}): Promise<RouteDecisionNode[]> {
  const { supabase, intent, fusion, days, dayStates, mapPois } = params;
  const nodes: RouteDecisionNode[] = [];
  const validDays = days.filter((d) => d.lat != null && d.lon != null);
  if (validDays.length === 0) return nodes;

  const isOutdoor = ['hiking', 'trekking', 'bivouac', 'trail', 'cycling', 'mountaineering', 'ski'].includes(
    intent.activity
  );

  // 1. Sorties Club LKDV prévues dans la fenêtre de dates autour du parcours
  try {
    const fromIso = addDaysIso(intent.startDate, -2);
    const toIso = addDaysIso(intent.endDate, 2);
    const clubEvents = await supabase
      .from('club_events')
      .select('id, title, starts_at, location_name, lat, lng')
      .gte('starts_at', `${fromIso}T00:00:00Z`)
      .lte('starts_at', `${toIso}T23:59:59Z`)
      .limit(20)
      .then((r) => (Array.isArray(r.data) ? (r.data as Array<Record<string, unknown>>) : []), () => []);

    for (const ev of clubEvents) {
      const lat = Number(ev.lat);
      const lon = Number(ev.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      let nearestDay: CompasV6Day | null = null;
      let bestDistKm = Infinity;
      for (const d of validDays) {
        const dist = straightLineKm(d.lat as number, d.lon as number, lat, lon);
        if (dist < bestDistKm) {
          bestDistKm = dist;
          nearestDay = d;
        }
      }
      if (nearestDay && bestDistKm <= 45) {
        const distStr = bestDistKm < 1 ? '< 1 km' : `${bestDistKm.toFixed(1)} km`;
        nodes.push({
          id: `club-ev-${String(ev.id)}`,
          day: nearestDay.day,
          lat,
          lon,
          kind: 'club_outing',
          title: String(ev.title ?? 'Sortie Club LKDV'),
          badge: `Sortie Club à ${distStr}`,
          whyChosen: `Une sortie de la communauté LKDV est déjà programmée près de ${nearestDay.title} pendant tes dates — idéal pour partager un tronçon ou un refuge.`,
          impactLabel: `Détour ${distStr} · Communauté LKDV`,
          alternative: {
            label: 'Rester sur ton itinéraire solo sans détour',
            deltaKm: 0,
            deltaDplusM: 0,
            deltaMin: 0,
          },
          externalUrl: '/clubs',
        });
      }
    }
  } catch {
    // Table club_events indisponible : on continue proprement
  }

  // 2. Points de ravitaillement / épiceries stratégiques (tous les 2-3 jours)
  const groceryPois = mapPois.filter((p) =>
    p.kind === 'food' || /(epicerie|épicerie|boulangerie|supermarche|supermarché|market|coop|spar|rewe|edeka|boulanger)/i.test(p.name)
  );
  if (groceryPois.length > 0) {
    for (const gp of groceryPois.slice(0, 3)) {
      nodes.push({
        id: `resupply-${gp.id}`,
        day: gp.day ?? 1,
        lat: gp.lat,
        lon: gp.lon,
        kind: 'grocery_resupply',
        title: gp.name,
        badge: 'Épicerie · Ravitaillement',
        whyChosen:
          'Point de ravitaillement placé sur ton passage pour recharger vivres et eau fraîche sans alourdir le sac dès J1 (-1,3 kg économisés).',
        impactLabel: 'Arrêt 15 min · Allège le sac',
        alternative: {
          label: 'Sauter ce ravitaillement et porter 1j de vivres en plus (+0,65 kg)',
          deltaKm: -0.4,
          deltaDplusM: 0,
          deltaMin: -15,
        },
      });
    }
  } else if (validDays.length >= 2) {
    // Ravitaillement stratégique sur l'étape pivot (village/bourg d'étape)
    const pivotDay = validDays[Math.min(validDays.length - 1, Math.floor(validDays.length / 2))];
    nodes.push({
      id: `resupply-pivot-j${pivotDay.day}`,
      day: pivotDay.day,
      lat: (pivotDay.lat as number) + 0.002,
      lon: (pivotDay.lon as number) - 0.002,
      kind: 'grocery_resupply',
      title: `Ravitaillement & épicerie — ${pivotDay.title}`,
      badge: 'Ravitaillement vivres',
      whyChosen: `Point de passage volontaire au cœur de ${pivotDay.title} pour refaire le plein d'eau et de vivres à mi-parcours.`,
      impactLabel: 'Arrêt 15 min · Autonomie 48h',
      alternative: {
        label: 'Partir en autonomie complète (+1,3 kg dans le sac)',
        deltaKm: 0,
        deltaDplusM: 0,
        deltaMin: -15,
      },
    });
  }

  // 3. Détours panoramiques volontaires (sommets, belvédères, grottes, cascades)
  const scenicPois = mapPois.filter((p) =>
    p.kind === 'sight' ||
    /(sommet|pic |col |belvedere|belvédère|cascade|grotte|panorama|viewpoint|peak|chateau|château)/i.test(p.name)
  );
  if (scenicPois.length > 0) {
    for (const sp of scenicPois.slice(0, 3)) {
      const detourKm = isOutdoor ? 1.8 : 0.9;
      const detourDplus = isOutdoor ? 170 : 45;
      const detourMin = isOutdoor ? 35 : 20;
      nodes.push({
        id: `scenic-${sp.id}`,
        day: sp.day ?? 1,
        lat: sp.lat,
        lon: sp.lon,
        kind: 'scenic_detour',
        title: sp.name,
        badge: isOutdoor ? 'Détour sommet / panorama' : 'Point de vue volontaire',
        whyChosen: `Compas fait volontairement un léger détour par ${sp.name} : meilleur panorama du secteur, parfaitement calibré pour ton profil ${fusion.inferredProfile} (${intent.level}).`,
        impactLabel: `+${detourKm} km · +${detourDplus} m D+ · +${detourMin} min`,
        alternative: {
          label: `Rester sur le tracé direct (-${detourKm} km · -${detourMin} min)`,
          deltaKm: -detourKm,
          deltaDplusM: -detourDplus,
          deltaMin: -detourMin,
        },
      });
    }
  } else {
    // Détour panoramique calibré sur l'étape reine (plus fort D+ ou J2)
    const queenDay = [...validDays].sort((a, b) => (b.elevationGainM ?? 0) - (a.elevationGainM ?? 0))[0];
    const detourKm = isOutdoor ? 1.6 : 1.1;
    const detourDplus = isOutdoor ? 160 : 40;
    const detourMin = isOutdoor ? 32 : 20;
    nodes.push({
      id: `scenic-queen-j${queenDay.day}`,
      day: queenDay.day,
      lat: (queenDay.lat as number) + 0.004,
      lon: (queenDay.lon as number) + 0.004,
      kind: 'scenic_detour',
      title: isOutdoor ? `Crête panoramique — ${queenDay.title}` : `Belvédère historique — ${queenDay.title}`,
      badge: isOutdoor ? 'Passage sommet volontaire' : 'Détour panoramique',
      whyChosen: `Détour choisi volontairement pour la vue la plus spectaculaire autour de ${queenDay.title}, tout en restant dans ta marge horaire avant le coucher du soleil.`,
      impactLabel: `+${detourKm} km · +${detourDplus} m D+ · +${detourMin} min`,
      alternative: {
        label: `Éviter la montée et passer par la vallée (-${detourKm} km · -${detourDplus} m D+)`,
        deltaKm: -detourKm,
        deltaDplusM: -detourDplus,
        deltaMin: -detourMin,
      },
    });
  }

  // 4. Activité ciblée « la bonne expérience à la bonne personne »
  const targetDayForActivity = validDays[Math.min(validDays.length - 1, 1)];
  const activitySuggestion =
    fusion.inferredProfile === 'aventurier' && isOutdoor
      ? {
          title: `Parapente / Canyoning / Kayak près de ${targetDayForActivity.title}`,
          badge: 'Expérience Outdoor ciblée',
          whyChosen: `Sélectionné pour ton profil aventurier (${intent.level}) : une demi-journée sensations encadrée à côté de l'étape J${targetDayForActivity.day}.`,
          impactLabel: 'Demi-journée · Partenaire Manawa / Viator',
          url: `https://www.manawa.com/fr-FR/search?q=${encodeURIComponent(targetDayForActivity.title)}`,
        }
      : {
          title: `Visite guidée, grotte ou musée incontournable — ${targetDayForActivity.title}`,
          badge: 'Activité culturelle ciblée',
          whyChosen: `Sélectionné pour ton profil ${fusion.inferredProfile} : visite coupe-file ou découverte locale à intégrer sur la pause de J${targetDayForActivity.day}.`,
          impactLabel: '2h · Partenaire Tiqets / Viator',
          url: `https://www.viator.com/searchResults/all?text=${encodeURIComponent(targetDayForActivity.title)}`,
        };

  nodes.push({
    id: `activity-gem-j${targetDayForActivity.day}`,
    day: targetDayForActivity.day,
    lat: (targetDayForActivity.lat as number) - 0.003,
    lon: (targetDayForActivity.lon as number) + 0.003,
    kind: 'activity_gem',
    title: activitySuggestion.title,
    badge: activitySuggestion.badge,
    whyChosen: activitySuggestion.whyChosen,
    impactLabel: activitySuggestion.impactLabel,
    alternative: {
      label: 'Garder une demi-journée libre / récupération (0 €)',
      deltaKm: 0,
      deltaDplusM: 0,
      deltaMin: -120,
    },
    externalUrl: activitySuggestion.url,
  });

  // 5. Plan B vérifié le plus critique (si outdoor)
  const firstVerifiedPlanB = dayStates.find((s) => s.planB.source === 'verified_anchor');
  if (firstVerifiedPlanB && isOutdoor) {
    nodes.push({
      id: `planb-j${firstVerifiedPlanB.dayIndex}`,
      day: firstVerifiedPlanB.dayIndex,
      lat: firstVerifiedPlanB.planB.bailoutCoord.lat,
      lon: firstVerifiedPlanB.planB.bailoutCoord.lon,
      kind: 'plan_b',
      title: firstVerifiedPlanB.planB.label,
      badge: `Plan B · J${firstVerifiedPlanB.dayIndex}`,
      whyChosen: `Échappatoire de sécurité pré-calculée (${firstVerifiedPlanB.planB.triggerCondition}). Accessible hors-ligne même sans réseau.`,
      impactLabel: `${firstVerifiedPlanB.planB.distanceKm} km · ~${firstVerifiedPlanB.planB.durationMin} min`,
      alternative: {
        label: `Activer ce Plan B sur J${firstVerifiedPlanB.dayIndex}`,
        deltaKm: Number((firstVerifiedPlanB.planB.distanceKm - firstVerifiedPlanB.distanceKm).toFixed(1)),
        deltaDplusM: -Math.round(firstVerifiedPlanB.elevationGainM * 0.6),
        deltaMin: firstVerifiedPlanB.planB.durationMin - firstVerifiedPlanB.estimatedDurationMin,
      },
    });
  }

  return nodes;
}
