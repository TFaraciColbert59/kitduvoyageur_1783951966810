import {
  carRentalPerDay,
  flightRoundTrip,
  insurance,
  lodgingPerNight,
  mealsTotal,
  priceLevel,
  refugePerNight,
} from '../../engine/costs';
import { currencyOfCountry } from '../../engine/currency';
import { describeCurrent, mainsOf, plugFact } from '../../engine/plugs';
import { vignetteLabel, vignetteRow } from '../../engine/tolls';
import type { ResolvedTripIntent } from './deductionEngine';

export function straightLineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const km = 2 * R * Math.asin(Math.min(1, Math.sqrt(Math.max(0, a))));
  return Number.isFinite(km) ? km : 0;
}
import type {
  CompasBookingAlternative,
  CompasV6BookingOffer,
  CompasV6BudgetLine,
  CompasV6Day,
  FusionKitItem,
  UserFusionContext,
} from '../types';

export interface GeoPoint {
  lat: number;
  lon: number;
  countryCode: string | null;
  maxAltitudeM?: number | null;
  airportIata?: string | null;
}

const TROPICAL_COUNTRIES = new Set([
  'TH',
  'VN',
  'ID',
  'LK',
  'KH',
  'PH',
  'MY',
  'CR',
  'MX',
  'CO',
  'BR',
  'GT',
  'GP',
  'MQ',
  'RE',
  'MG',
  'KE',
  'TZ',
  'SN',
  'MU',
  'SC',
  'PF',
  'NC',
  'FJ',
]);

const HIGH_ALTITUDE_PLACES: Array<{ match: RegExp; altitudeM: number }> = [
  { match: /(everest|nepal|népal|annapurna|ladakh)/i, altitudeM: 5200 },
  { match: /(kilimandjaro|kilimanjaro)/i, altitudeM: 5895 },
  { match: /(bolivie|uyuni|la paz|cotopaxi|equateur|équateur)/i, altitudeM: 4200 },
  { match: /(perou|pérou|cusco|machu picchu)/i, altitudeM: 3800 },
  { match: /(toubkal)/i, altitudeM: 4167 },
  { match: /(chamonix|zermatt|ecrins|écrins|mont blanc|dolomites|pyrenees|pyrénées)/i, altitudeM: 2800 },
];

export function estimateDestinationAltitudeM(destination: string, explicitAltM?: number | null): number | null {
  if (explicitAltM != null && Number.isFinite(explicitAltM) && explicitAltM > 0) return explicitAltM;
  for (const row of HIGH_ALTITUDE_PLACES) {
    if (row.match.test(destination)) return row.altitudeM;
  }
  return null;
}

export function isTropicalCountry(countryCode: string | null | undefined): boolean {
  return Boolean(countryCode && TROPICAL_COUNTRIES.has(countryCode.toUpperCase()));
}

function addDaysIso(iso: string, delta: number): string {
  const parsed = Date.parse(`${iso}T12:00:00Z`);
  if (!Number.isFinite(parsed)) return iso;
  const d = new Date(parsed);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function cleanStagePlace(raw: string): string {
  return raw
    .replace(/^(?:cabane libre|spot bivouac|bivouac|refuge|hôtel|hotel)\s*[—–-]\s*/i, '')
    .replace(/^étape\s+\d+\s*[—–-]\s*/i, '')
    .trim() || raw.trim();
}

function normalizePlaceKey(raw: string): string {
  return cleanStagePlace(raw)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const VIGNETTE_APPROX_EUR: Record<string, number> = {
  CH: 42,
  AT: 13,
  CZ: 13,
  SK: 11,
  SI: 16,
  HU: 18,
};

interface NightSpan {
  startDay: number;
  spanNights: number;
  checkIn: string;
  checkOut: string;
  place: string;
  stayKind: 'bivouac' | 'refuge' | 'hebergement';
  countryCode: string | null;
  chapterId: string | null;
  lat: number | null;
  lon: number | null;
  dnaSourceTag: string | null;
  explicitStayPriceEur: number | null;
}

function buildExhaustiveNightBookings(params: {
  nightsCount: number;
  days: CompasV6Day[];
  intent: ResolvedTripIntent;
  fusion: UserFusionContext;
  destGeo: GeoPoint;
  defaultCountryCode: string | null;
  minTempC?: number | null;
}): CompasV6BookingOffer[] {
  const { nightsCount, days, intent, fusion, destGeo, defaultCountryCode, minTempC } = params;
  if (nightsCount <= 0) return [];

  const defaultStayKind: 'bivouac' | 'refuge' | 'hebergement' =
    intent.nights === 'bivouac' ? 'bivouac' : intent.nights === 'refuge' ? 'refuge' : 'hebergement';

  const rawNights: NightSpan[] = [];
  for (let i = 0; i < nightsCount; i++) {
    const d = days[i] ?? days[days.length - 1] ?? null;
    const dayNum = i + 1;
    const checkIn = d?.date ?? addDaysIso(intent.startDate, i);
    const checkOut = addDaysIso(checkIn, 1);
    const rawPlace = d?.stayName ?? d?.to ?? d?.title ?? intent.destination;
    const place = cleanStagePlace(rawPlace);
    const stageStayKind: 'bivouac' | 'refuge' | 'hebergement' =
      d?.stayKind ?? defaultStayKind;

    rawNights.push({
      startDay: dayNum,
      spanNights: 1,
      checkIn,
      checkOut,
      place,
      stayKind: stageStayKind,
      countryCode: d?.countryCode?.toUpperCase() ?? defaultCountryCode,
      chapterId: d?.chapterId ?? null,
      lat: d?.lat ?? destGeo.lat,
      lon: d?.lon ?? destGeo.lon,
      dnaSourceTag: d?.dnaSourceTag ?? null,
      explicitStayPriceEur:
        d?.stayPriceEur != null && Number.isFinite(d.stayPriceEur) && d.stayPriceEur > 0
          ? d.stayPriceEur
          : null,
    });
  }

  // Pour les voyages très longs (> 30 nuits), regrouper les nuits consécutives dans le MÊME lieu/hub
  // afin d'éviter le spam tout en couvrant 100 % des nuits sans aucun trou.
  const spans: NightSpan[] = [];
  if (nightsCount > 30) {
    for (const night of rawNights) {
      const prev = spans[spans.length - 1];
      if (
        prev &&
        normalizePlaceKey(prev.place) === normalizePlaceKey(night.place) &&
        prev.chapterId === night.chapterId &&
        prev.stayKind === night.stayKind
      ) {
        prev.spanNights += 1;
        prev.checkOut = night.checkOut;
      } else {
        spans.push({ ...night });
      }
    }
  } else {
    spans.push(...rawNights);
  }

  const isVanlife = intent.activity === 'vanlife';
  const isTightBudget =
    intent.budgetEur != null &&
    intent.budgetEur > 0 &&
    intent.budgetEur / Math.max(1, intent.durationDays * intent.partySize) < 85;
  const prefersComfortByDna =
    fusion.dna?.archetype === 'esthete_contemplatif' ||
    fusion.dna?.archetype === 'epicurien_culturel' ||
    fusion.inferredProfile === 'touriste';
  const budgetAllowsComfort =
    intent.budgetEur != null &&
    intent.budgetEur >= nightsCount * intent.partySize * 190 &&
    prefersComfortByDna;

  return spans.map((span, idx) => {
    const ticketId = `offer-stay-${span.checkIn}-j${span.startDay}-${idx}`;
    const stagePl = priceLevel(span.countryCode, span.place);
    const placeAndDest = `${span.place} ${intent.destination}`;
    const isPolarOrCold =
      (minTempC != null && minTempC <= 0) ||
      /(lapon|rovaniemi|inari|abisko|kiruna|troms|arcti|polaire|islande|reykjavik)/i.test(
        placeAndDest
      );
    const isMountain =
      (destGeo.maxAltitudeM ?? 0) >= 1200 ||
      ['trekking', 'hiking', 'mountaineering', 'ski', 'bivouac', 'trail'].includes(intent.activity);

    const ecoTitle = isVanlife
      ? `Spot nature van — ${span.place}`
      : isPolarOrCold
        ? `Cabane libre / abri nordique — ${span.place}`
        : isMountain
          ? `Spot bivouac légal / cabane — ${span.place}`
          : `Spot bivouac légal — ${span.place}`;

    const isRefugeTier =
      span.stayKind === 'refuge' ||
      intent.nights === 'refuge' ||
      (span.stayKind === 'bivouac' && ['trekking', 'mountaineering'].includes(intent.activity));
    const baseUnitPerPers = isRefugeTier
      ? refugePerNight(stagePl.level)
      : lodgingPerNight(stagePl.level);
    const budgetFactor = isTightBudget ? 0.85 : 1;
    const calibratedAmount =
      span.explicitStayPriceEur != null
        ? Math.max(15 * span.spanNights, Math.round(span.explicitStayPriceEur * span.spanNights))
        : Math.max(
            15 * span.spanNights,
            Math.round(baseUnitPerPers * budgetFactor * intent.partySize * span.spanNights)
          );
    const calibratedPerNight = Math.round(calibratedAmount / Math.max(1, span.spanNights));

    const comfortAmount = Math.max(
      calibratedAmount + 25 * span.spanNights,
      Math.round(calibratedAmount * 1.85)
    );
    const comfortTitle = isPolarOrCold
      ? `Iglou de verre / lodge polaire — ${span.place}`
      : isMountain
        ? `Lodge thermal & panoramique — ${span.place}`
        : `Hôtel boutique de charme — ${span.place}`;

    const nightLabel = `${span.spanNights} nuit${span.spanNights > 1 ? 's' : ''}`;
    const alternatives: CompasBookingAlternative[] = [
      {
        id: `${ticketId}:eco_bivouac`,
        tier: 'eco_bivouac',
        label: 'Bivouac / Éco',
        title: ecoTitle,
        subtitle: `${nightLabel} · ${isVanlife ? 'Stationnement nature toléré' : 'Zone autorisée'} · 0 €`,
        amountEur: 0,
        stayKind: 'bivouac',
        lat: span.lat,
        lon: span.lon,
      },
      {
        id: `${ticketId}:calibrated`,
        tier: 'calibrated',
        label: 'Calibré',
        title: isRefugeTier ? `Refuge / gîte — ${span.place}` : `Hébergement calibré — ${span.place}`,
        subtitle: `${nightLabel} · ${calibratedPerNight} €/nuit · barème ${span.countryCode ?? 'local'}`,
        amountEur: calibratedAmount,
        stayKind: isRefugeTier ? 'refuge' : 'hebergement',
        lat: span.lat,
        lon: span.lon,
      },
      {
        id: `${ticketId}:comfort_gem`,
        tier: 'comfort_gem',
        label: 'Pépite confort',
        title: comfortTitle,
        subtitle: `${nightLabel} · Confort & vue · annulation flexible`,
        amountEur: comfortAmount,
        stayKind: 'hebergement',
        lat: span.lat,
        lon: span.lon,
      },
    ];

    const selectedTier: CompasBookingAlternative['tier'] =
      span.stayKind === 'bivouac'
        ? 'eco_bivouac'
        : budgetAllowsComfort
          ? 'comfort_gem'
          : 'calibrated';
    const activeAlt = alternatives.find((a) => a.tier === selectedTier) ?? alternatives[1];

    const titlePrefix =
      span.spanNights > 1
        ? `${span.spanNights} nuits (J${span.startDay}–J${span.startDay + span.spanNights - 1})`
        : `Nuit J${span.startDay}`;

    return {
      id: ticketId,
      vertical: activeAlt.tier === 'eco_bivouac' ? 'bivouac' : 'hotel',
      provider: activeAlt.tier === 'eco_bivouac' ? 'lkdv-bivouac' : 'lkdv-stays',
      title: `${titlePrefix} — ${activeAlt.title}`,
      subtitle: `${span.checkIn} → ${span.checkOut} · ${activeAlt.subtitle}`,
      amountEur: activeAlt.amountEur,
      currency: 'EUR',
      date: span.checkIn,
      bookableInApp: true,
      dayNumber: span.startDay,
      chapterId: span.chapterId,
      provenanceBadge:
        span.dnaSourceTag ??
        (activeAlt.tier === 'eco_bivouac'
          ? 'Bivouac / Spot libre'
          : activeAlt.tier === 'comfort_gem'
            ? 'Pépite confort'
            : 'Calibré budget'),
      alternatives,
      selectedAlternativeId: activeAlt.id,
    };
  });
}

function buildInterChapterTransports(params: {
  days: CompasV6Day[];
  intent: ResolvedTripIntent;
  plLevel: number;
}): CompasV6BookingOffer[] {
  const { days, intent, plLevel } = params;
  const legs: CompasV6BookingOffer[] = [];
  if (days.length < 2) return legs;

  for (let i = 1; i < days.length; i++) {
    const prev = days[i - 1];
    const curr = days[i];
    const leapKm =
      prev.lat != null && prev.lon != null && curr.lat != null && curr.lon != null
        ? Math.round(straightLineKm(prev.lat, prev.lon, curr.lat, curr.lon))
        : 0;
    const prevCc = prev.countryCode?.toUpperCase() ?? null;
    const currCc = curr.countryCode?.toUpperCase() ?? null;
    const countryChanged = Boolean(prevCc && currCc && prevCc !== currCc);
    const chapterChanged = Boolean(prev.chapterId && curr.chapterId && prev.chapterId !== curr.chapterId);
    const isAirMove = /\b(vol|avion|flight)\b/i.test(curr.move);
    const isSeaMove = /\b(ferry|bateau)\b/i.test(curr.move);

    const needsInterLeg =
      countryChanged || leapKm > 750 || (chapterChanged && (leapKm > 350 || isAirMove || isSeaMove));
    if (!needsInterLeg) continue;

    const fromPlace = cleanStagePlace(prev.to || prev.stayName || prev.title);
    const toPlace = cleanStagePlace(curr.to || curr.stayName || curr.title);
    const legDate = curr.date ?? addDaysIso(intent.startDate, curr.day - 1);

    let title: string;
    let subtitle: string;
    let amountEur: number;

    if (leapKm > 750 || isAirMove) {
      const distKm = Math.max(600, leapKm);
      const oneWayPerPers = Math.max(75, Math.round(flightRoundTrip(distKm).eur * 0.55));
      amountEur = oneWayPerPers * intent.partySize;
      title = `Vol inter-étape ${fromPlace} → ${toPlace}`;
      subtitle = `${legDate} · ~${distKm.toLocaleString('fr-FR')} km · ${intent.partySize} pers.`;
    } else if (isSeaMove) {
      amountEur = Math.max(30, Math.round(45 * plLevel)) * intent.partySize;
      title = `Ferry / traversée ${fromPlace} → ${toPlace}`;
      subtitle = `${legDate} · Liaison maritime · ${intent.partySize} pers.`;
    } else {
      const distKm = Math.max(120, leapKm);
      amountEur = Math.max(25, Math.round(distKm * 0.16)) * intent.partySize;
      title = `Train / liaison ${fromPlace} → ${toPlace}`;
      subtitle = `${legDate} · Liaison transfrontalière · ${intent.partySize} pers.`;
    }

    legs.push({
      id: `offer-interleg-${legDate}-j${curr.day}`,
      vertical: 'flight',
      provider: 'routestack',
      title,
      subtitle,
      amountEur,
      currency: 'EUR',
      date: legDate,
      bookableInApp: true,
      dayNumber: curr.day,
      chapterId: curr.chapterId ?? null,
      provenanceBadge: 'Liaison inter-chapitre',
    });
  }

  return legs;
}

/**
 * Fusionne des offres partenaires live (Nuitée, RouteStack, Viator) avec les réservations existantes
 * du plan par verticale + étape/date sans jamais écraser les autres nuitées, les vols inter-chapitres
 * ni les activités de corridor existantes.
 */
export function mergeStageLiveOffers(
  existingBookings: CompasV6BookingOffer[],
  liveOffers: CompasV6BookingOffer[]
): CompasV6BookingOffer[] {
  const result: CompasV6BookingOffer[] = existingBookings.map((b) => ({
    ...b,
    alternatives: b.alternatives ? b.alternatives.map((a) => ({ ...a })) : undefined,
  }));

  if (!liveOffers.length) return result;

  const enrichedNightIndices = new Set<number>();
  const enrichedTransportIndices = new Set<number>();

  for (const live of liveOffers) {
    if (!live || !live.id) continue;

    if (live.vertical === 'hotel') {
      const matchIdx = result.findIndex((b) => {
        if (b.vertical !== 'hotel' && b.vertical !== 'bivouac') return false;
        if (live.dayNumber != null && b.dayNumber != null) {
          return b.dayNumber === live.dayNumber;
        }
        if (live.date != null && b.date != null) {
          return b.date === live.date;
        }
        return live.dayNumber == null && live.date == null && b.dayNumber === 1;
      });

      if (matchIdx >= 0) {
        const target = result[matchIdx];
        const alts = target.alternatives ? [...target.alternatives] : [];

        if (target.vertical === 'bivouac') {
          // Ne jamais écraser le choix bivouac 0 € actif : on enrichit l'alternative hôtel / on ajoute l'offre live
          const calIdx = alts.findIndex((a) => a.tier === 'calibrated');
          if (!enrichedNightIndices.has(matchIdx) && calIdx >= 0) {
            enrichedNightIndices.add(matchIdx);
            alts[calIdx] = {
              ...alts[calIdx],
              title: live.title,
              subtitle: live.subtitle || alts[calIdx].subtitle,
              amountEur: live.amountEur,
              stayKind: 'hebergement',
            };
          } else if (!alts.some((a) => a.id === live.id)) {
            alts.push({
              id: live.id,
              tier:
                live.amountEur > (alts[calIdx]?.amountEur ?? 100) * 1.25
                  ? 'comfort_gem'
                  : 'calibrated',
              label: live.morLabel ?? 'Offre live',
              title: live.title,
              subtitle: live.subtitle,
              amountEur: live.amountEur,
              stayKind: 'hebergement',
            });
          }
          result[matchIdx] = {
            ...target,
            alternatives: alts,
          };
        } else if (!enrichedNightIndices.has(matchIdx)) {
          enrichedNightIndices.add(matchIdx);
          const updatedAlts = alts.map((a) =>
            a.id === target.selectedAlternativeId
              ? {
                  ...a,
                  title: live.title,
                  subtitle: live.subtitle || a.subtitle,
                  amountEur: live.amountEur,
                }
              : a
          );
          result[matchIdx] = {
            ...target,
            provider: live.provider,
            providerReference: live.providerReference ?? live.id,
            title: live.title,
            subtitle: live.subtitle || target.subtitle,
            amountEur: live.amountEur,
            currency: live.currency || target.currency,
            externalUrl: live.externalUrl ?? target.externalUrl,
            checkoutChannel: live.checkoutChannel ?? target.checkoutChannel,
            morLabel: live.morLabel ?? target.morLabel,
            imageUrl: live.imageUrl ?? target.imageUrl,
            stars: live.stars ?? target.stars,
            rating: live.rating ?? target.rating,
            alternatives: updatedAlts.length > 0 ? updatedAlts : target.alternatives,
          };
        } else if (!alts.some((a) => a.id === live.id || a.title === live.title)) {
          alts.push({
            id: live.id,
            tier: live.amountEur > target.amountEur * 1.25 ? 'comfort_gem' : 'calibrated',
            label: live.morLabel ?? 'Offre live',
            title: live.title,
            subtitle: live.subtitle,
            amountEur: live.amountEur,
            stayKind: 'hebergement',
          });
          result[matchIdx] = {
            ...target,
            alternatives: alts,
          };
        }
      } else if (!result.some((b) => b.id === live.id)) {
        result.push({ ...live });
      }
      continue;
    }

    if (live.vertical === 'flight' || live.vertical === 'car') {
      const matchIdx = result.findIndex((b, idx) => {
        if (b.vertical !== live.vertical || enrichedTransportIndices.has(idx)) return false;
        if (live.dayNumber != null && b.dayNumber != null) return b.dayNumber === live.dayNumber;
        if (live.date != null && b.date != null) return b.date === live.date;
        return live.dayNumber == null && (b.dayNumber === 1 || b.dayNumber == null);
      });

      if (matchIdx >= 0) {
        enrichedTransportIndices.add(matchIdx);
        const target = result[matchIdx];
        result[matchIdx] = {
          ...target,
          provider: live.provider,
          providerReference: live.providerReference ?? live.id,
          title: live.title,
          subtitle: live.subtitle || target.subtitle,
          amountEur: live.amountEur,
          currency: live.currency || target.currency,
          externalUrl: live.externalUrl ?? target.externalUrl,
          checkoutChannel: live.checkoutChannel ?? target.checkoutChannel,
          morLabel: live.morLabel ?? target.morLabel,
          imageUrl: live.imageUrl ?? target.imageUrl,
          stars: live.stars ?? target.stars,
          rating: live.rating ?? target.rating,
        };
      } else if (!result.some((b) => b.id === live.id)) {
        result.push({ ...live });
      }
      continue;
    }

    if (live.vertical === 'activity') {
      const matchIdx = result.findIndex(
        (b) =>
          b.vertical === 'activity' &&
          (b.id === live.id ||
            (live.providerReference != null && b.providerReference === live.providerReference))
      );
      if (matchIdx >= 0) {
        const target = result[matchIdx];
        result[matchIdx] = {
          ...target,
          provider: live.provider,
          providerReference: live.providerReference ?? target.providerReference,
          title: live.title,
          subtitle: live.subtitle || target.subtitle,
          amountEur: live.amountEur,
          externalUrl: live.externalUrl ?? target.externalUrl,
          checkoutChannel: live.checkoutChannel ?? target.checkoutChannel,
          morLabel: live.morLabel ?? target.morLabel,
          imageUrl: live.imageUrl ?? target.imageUrl,
          stars: live.stars ?? target.stars,
          rating: live.rating ?? target.rating,
        };
      } else {
        result.push({ ...live });
      }
      continue;
    }

    if (!result.some((b) => b.id === live.id)) {
      result.push({ ...live });
    }
  }

  return result;
}

/**
 * Calcule le mode de transport d'approche réel, le budget complet (via `costs.ts`, `tolls.ts`,
 * `currency.ts`), les formalités/prises/tension réelles (`plugs.ts`), l'acclimatation altitude
 * (> 2 500 m) et les offres réservables exhaustives par étape en 1 clic dans LKDV.
 */
export function assembleRealWorldEconomicsAndSafety(input: {
  intent: ResolvedTripIntent;
  fusion: UserFusionContext;
  originGeo: GeoPoint;
  destGeo: GeoPoint;
  days: CompasV6Day[];
  kit: FusionKitItem[];
  minTempC?: number | null;
  entryRequirementSummary?: string | null;
  fxRateToLocal?: { currency: string; rate: number } | null;
  officialAlerts?: string[];
}): {
  transportMode: 'flight' | 'train' | 'car';
  approachKm: number;
  budgetLines: CompasV6BudgetLine[];
  totalBudgetEur: number;
  budgetPerPersonEur: number;
  budgetAlert: string | null;
  bookings: CompasV6BookingOffer[];
  formalities: string[];
  safetyNotes: string[];
  needsPlugAdapter: boolean;
  maxAltitudeM: number | null;
  localCurrency: string | null;
} {
  const { intent, fusion, originGeo, destGeo, days, kit } = input;
  const countryCode = destGeo.countryCode?.toUpperCase() ?? null;
  const homeCountry = fusion.homeCountryCode?.toUpperCase() ?? 'FR';
  const isAbroad = Boolean(countryCode && countryCode !== homeCountry);

  const approachKm = Math.round(
    straightLineKm(originGeo.lat, originGeo.lon, destGeo.lat, destGeo.lon)
  );

  // Règle physique réelle : > 850 km ou intercontinental → VOL obligatoire (jamais voiture 65 € pour Tokyo !)
  const isLongHaul = approachKm > 850;
  const transportMode: 'flight' | 'train' | 'car' = isLongHaul
    ? 'flight'
    : intent.carFree
      ? 'train'
      : 'car';

  const pl = priceLevel(countryCode, intent.destination);
  const nightsCount = Math.max(0, intent.durationDays - 1);
  const stayKind =
    intent.nights === 'bivouac' ? 'bivouac' : intent.nights === 'refuge' ? 'refuge' : 'hebergement';

  // 4. Location véhicule sur place si roadtrip/vanlife après un vol
  const needsLocalCar =
    transportMode === 'flight' &&
    !intent.carFree &&
    (intent.activity === 'roadtrip' || intent.activity === 'vanlife');
  const carRentalTotal = needsLocalCar
    ? Math.round(carRentalPerDay(pl.level) * intent.durationDays)
    : 0;

  // Kilométrage routier exact + carburant & péages séparés dès qu'on conduit
  const isDriving =
    !intent.carFree &&
    (transportMode === 'car' ||
      needsLocalCar ||
      intent.activity === 'roadtrip' ||
      intent.activity === 'vanlife');

  const stageDrivingKm = days.reduce((sum, d) => {
    const isRoadStage =
      /\b(voiture|van|route|car|road)\b/i.test(d.move) ||
      intent.activity === 'roadtrip' ||
      intent.activity === 'vanlife';
    return sum + (isRoadStage && d.distanceKm != null && d.distanceKm > 0 ? d.distanceKm : 0);
  }, 0);

  const approachRoadKm = transportMode === 'car' ? Math.round(approachKm * 2.4) : 0;
  const totalRoadKm = isDriving
    ? Math.max(
        80,
        approachRoadKm +
          Math.round(stageDrivingKm > 0 ? stageDrivingKm : transportMode === 'car' ? 0 : intent.durationDays * 85)
      )
    : 0;
  const litersPer100 = intent.activity === 'vanlife' ? 8.8 : 7.0;
  const fuelPriceEurPerL = Number((1.85 * Math.max(0.7, Math.min(1.3, pl.level))).toFixed(2));
  const fuelEur = isDriving
    ? Math.max(15, Math.round((totalRoadKm / 100) * litersPer100 * fuelPriceEurPerL))
    : 0;
  const vig = vignetteRow(countryCode);
  const vignetteEur = isDriving && vig ? (VIGNETTE_APPROX_EUR[vig.country] ?? 15) : 0;
  const tollEur = isDriving ? Math.round(totalRoadKm * 0.08) + vignetteEur : 0;

  // 1. Transport d'approche réel (`costs.ts`)
  let transportPerPers = 0;
  let transportDetail = '';
  if (transportMode === 'flight') {
    const fl = flightRoundTrip(Math.max(500, approachKm));
    transportPerPers = fl.eur;
    const airports =
      originGeo.airportIata && destGeo.airportIata
        ? ` (${originGeo.airportIata} ⇄ ${destGeo.airportIata})`
        : '';
    transportDetail = `Vol A/R ~${approachKm} km${airports} · ${fl.basis}`;
  } else if (transportMode === 'train') {
    transportPerPers = Math.max(35, Math.round(approachKm * 0.22));
    transportDetail = `Train / transports A/R ~${approachKm} km (sans voiture)`;
  } else {
    const perCar = Math.max(30, fuelEur + tollEur);
    transportPerPers = Math.round(perCar / Math.max(1, intent.partySize));
    transportDetail = `Route ~${totalRoadKm} km (carburant + péages détaillés)`;
  }
  const transportTotal =
    transportMode === 'car' ? Math.max(30, fuelEur + tollEur) : transportPerPers * intent.partySize;

  // 2. Nuitées exhaustives par étape (1 ticket par nuit ou regroupement > 30 nuits sur hub identique)
  const nightBookings = buildExhaustiveNightBookings({
    nightsCount,
    days,
    intent,
    fusion,
    destGeo,
    defaultCountryCode: countryCode,
    minTempC: input.minTempC,
  });

  const nightUnit =
    stayKind === 'bivouac'
      ? 0
      : stayKind === 'refuge'
        ? refugePerNight(pl.level)
        : lodgingPerNight(pl.level);
  const lodgingTotal =
    nightBookings.length > 0
      ? nightBookings.reduce((sum, b) => sum + b.amountEur, 0)
      : Math.round(nightsCount * nightUnit * intent.partySize);

  // 2b. Transports inter-chapitres (multi-pays / sauts > 750 km)
  const interChapterBookings = buildInterChapterTransports({
    days,
    intent,
    plLevel: pl.level,
  });
  const interChapterTransportTotal = interChapterBookings.reduce((sum, b) => sum + b.amountEur, 0);

  // 3. Repas réels (`costs.ts`)
  const mealNight =
    stayKind === 'bivouac' ? 'bivouac' : stayKind === 'refuge' ? 'refuge' : 'hebergement';
  const mealsSum = Math.round(
    mealsTotal({
      days: intent.durationDays,
      nights: Array.from({ length: nightsCount }, () => mealNight),
      party: intent.partySize,
      level: pl.level,
    })
  );

  // 5. Assurance & altitude
  const maxAltitudeM = estimateDestinationAltitudeM(intent.destination, destGeo.maxAltitudeM);
  const insuranceTotal = Math.round(
    insurance(intent.durationDays, { abroad: isAbroad, altitudeM: maxAltitudeM }) * intent.partySize
  );

  // 6. Complément matériel (prêt gratuit = 0 €, location/vente abonné ou boutique)
  const gearCost = Math.round(
    kit.reduce((sum, k) => {
      if (k.status === 'owned_ok') return sum;
      if (k.socialOffers[0]) {
        const s = k.socialOffers[0];
        if (s.listingMode === 'pret') return sum;
        if (s.listingMode === 'location') return sum + (s.priceEur ?? 8) * intent.durationDays;
        return sum + (s.priceEur ?? 35);
      }
      if (k.shopOffer) {
        return (
          sum +
          (k.shopOffer.priceEur ??
            (k.shopOffer.pricePerDay ? k.shopOffer.pricePerDay * intent.durationDays : 25))
        );
      }
      return sum;
    }, 0)
  );

  const STAY_LABEL_FR: Record<string, string> = {
    bivouac: 'bivouac',
    refuge: 'refuge',
    hebergement: 'hébergement',
  };

  const budgetLines: CompasV6BudgetLine[] = [];

  if (transportMode === 'car') {
    budgetLines.push({
      id: 'b-fuel',
      category: 'transport',
      label: `Carburant estimé (${intent.origin} ⇄ ${intent.destination})`,
      amountEur: fuelEur,
      perPersonEur: Math.round(fuelEur / Math.max(1, intent.partySize)),
      detail: `~${totalRoadKm} km × ${litersPer100.toFixed(1)} L/100 × ${fuelPriceEurPerL.toFixed(2)} €/L`,
    });
    if (tollEur > 0) {
      budgetLines.push({
        id: 'b-tolls',
        category: 'transport',
        label: vig ? 'Péages & vignette autoroute' : 'Péages & vignettes',
        amountEur: tollEur,
        perPersonEur: Math.round(tollEur / Math.max(1, intent.partySize)),
        detail: vig
          ? `Inclut ${vignetteLabel(vig, 'fr')} + péages estimés sur ~${totalRoadKm} km`
          : `Estimation péages autoroutiers sur ~${totalRoadKm} km`,
      });
    }
  } else {
    budgetLines.push({
      id: 'b-transport',
      category: 'transport',
      label:
        transportMode === 'flight'
          ? `Vol A/R ${intent.origin} → ${intent.destination}`
          : `Train A/R ${intent.origin} → ${intent.destination}`,
      amountEur: transportTotal,
      perPersonEur: transportPerPers,
      detail: transportDetail,
    });
  }

  if (interChapterTransportTotal > 0) {
    budgetLines.push({
      id: 'b-inter-chapter-transport',
      category: 'transport',
      label: `Liaisons inter-chapitres (${interChapterBookings.length} trajet${interChapterBookings.length > 1 ? 's' : ''})`,
      amountEur: interChapterTransportTotal,
      perPersonEur: Math.round(interChapterTransportTotal / Math.max(1, intent.partySize)),
      detail: 'Vols, ferries ou trains entre régions / pays',
    });
  }

  budgetLines.push(
    {
      id: 'b-lodging',
      category: 'hebergement',
      label: `${nightsCount} nuit${nightsCount > 1 ? 's' : ''} (${STAY_LABEL_FR[stayKind] ?? stayKind})`,
      amountEur: lodgingTotal,
      perPersonEur: Math.round(lodgingTotal / Math.max(1, intent.partySize)),
      detail:
        stayKind === 'bivouac'
          ? intent.activity === 'vanlife'
            ? 'Nuitées van / spots nature (3 niveaux basculables dans Résas)'
            : 'Gratuit en zone autorisée (alternatives refuge/hôtel en 1 tap dans Résas)'
          : `${nightUnit} €/nuit/pers (barème ${countryCode ?? 'local'})`,
    },
    {
      id: 'b-meals',
      category: 'repas',
      label: `Repas & vivres (${intent.durationDays} j)`,
      amountEur: mealsSum,
      perPersonEur: Math.round(mealsSum / Math.max(1, intent.partySize)),
      detail: `Index coût vie ${Math.round(pl.level * 100)} %`,
    }
  );

  if (carRentalTotal > 0) {
    budgetLines.push({
      id: 'b-car-rental',
      category: 'transport',
      label: `Location véhicule sur place (${intent.durationDays} j)`,
      amountEur: carRentalTotal,
      perPersonEur: Math.round(carRentalTotal / Math.max(1, intent.partySize)),
      detail: `${carRentalPerDay(pl.level)} €/jour estimé`,
    });
  }

  if (transportMode !== 'car' && isDriving) {
    budgetLines.push({
      id: 'b-fuel',
      category: 'transport',
      label: 'Carburant estimé (étapes sur place)',
      amountEur: fuelEur,
      perPersonEur: Math.round(fuelEur / Math.max(1, intent.partySize)),
      detail: `~${totalRoadKm} km × ${litersPer100.toFixed(1)} L/100 × ${fuelPriceEurPerL.toFixed(2)} €/L`,
    });
    if (tollEur > 0) {
      budgetLines.push({
        id: 'b-tolls',
        category: 'transport',
        label: vig ? 'Péages & vignette autoroute' : 'Péages & vignettes',
        amountEur: tollEur,
        perPersonEur: Math.round(tollEur / Math.max(1, intent.partySize)),
        detail: vig
          ? `Inclut ${vignetteLabel(vig, 'fr')} + péages estimés sur ~${totalRoadKm} km`
          : `Estimation péages autoroutiers sur ~${totalRoadKm} km`,
      });
    }
  }

  if (insuranceTotal > 0) {
    budgetLines.push({
      id: 'b-insurance',
      category: 'divers',
      label: 'Assurance voyage & secours',
      amountEur: insuranceTotal,
      perPersonEur: Math.round(insuranceTotal / Math.max(1, intent.partySize)),
      detail: maxAltitudeM && maxAltitudeM >= 2500 ? 'Inclut secours haute altitude' : 'Assistance rapatriement',
    });
  }

  if (gearCost > 0) {
    budgetLines.push({
      id: 'b-gear',
      category: 'materiel',
      label: 'Complément matériel (abonnés / boutique)',
      amountEur: gearCost,
      perPersonEur: gearCost,
      detail: 'Priorité aux prêts gratuits & locations de ton cercle',
    });
  }

  // 7. Attentions de Parcours (« Petits plaisirs & confort »)
  const isColdTrip = input.minTempC != null && input.minTempC <= 2;
  const isLongTransit = approachKm > 600;
  const needsPetitPlaisir = isLongTransit || isColdTrip || intent.durationDays >= 4;
  let petitPlaisirOffer: CompasV6BookingOffer | null = null;

  if (needsPetitPlaisir) {
    const subtotalBeforePlaisir = budgetLines.reduce((s, b) => s + b.amountEur, 0);
    const remainingHeadroom =
      intent.budgetEur != null && intent.budgetEur > 0
        ? intent.budgetEur - subtotalBeforePlaisir
        : null;
    const budgetPerPersonPerDay =
      intent.budgetEur != null && intent.budgetEur > 0
        ? intent.budgetEur / Math.max(1, intent.durationDays * intent.partySize)
        : null;
    const isTightBudget =
      (budgetPerPersonPerDay != null && budgetPerPersonPerDay <= 70) ||
      (remainingHeadroom != null && remainingHeadroom < 80) ||
      (stayKind === 'bivouac' && remainingHeadroom != null && remainingHeadroom < 150);

    const petitPlaisirEur = isTightBudget
      ? Math.min(15, Math.max(8, Math.round(10 * Math.min(1.5, intent.partySize))))
      : Math.min(
          65,
          Math.max(
            25,
            Math.round(
              (isColdTrip ? 42 : isLongTransit ? 36 : 32) * Math.max(0.8, Math.min(1.3, pl.level))
            )
          )
        );

    const plaisirLabel = isColdTrip
      ? 'Petits plaisirs & confort (sauna / pause chaude)'
      : isLongTransit
        ? 'Petits plaisirs & confort (pause escale / café & encas)'
        : 'Petits plaisirs & confort (spécialité locale & pause récup)';

    const plaisirDetail = isColdTrip
      ? isTightBudget
        ? 'Boisson chaude, chocolat chaud & sauna municipal après le froid'
        : 'Sauna nordique, pause thermale ou boisson chaude après le froid'
      : isLongTransit
        ? isTightBudget
          ? 'Café de spécialité & encas réconfortant pendant le transit'
          : 'Salon / café d’escale, encas et spécialité locale'
        : isTightBudget
          ? 'Spécialité locale de marché & pause café récupération'
          : 'Spécialité régionale, pause café & moment récupération';

    budgetLines.push({
      id: 'b-petits-plaisirs',
      category: 'activites',
      label: plaisirLabel,
      amountEur: petitPlaisirEur,
      perPersonEur: Math.round(petitPlaisirEur / Math.max(1, intent.partySize)),
      detail: plaisirDetail,
    });

    const targetDayIdx = Math.min(
      Math.max(0, days.length - 1),
      isColdTrip ? Math.floor(days.length / 2) : 0
    );
    const targetDay = days[targetDayIdx] ?? null;
    petitPlaisirOffer = {
      id: `offer-petit-plaisir-${intent.startDate}`,
      vertical: 'activity',
      provider: 'lkdv-attentions',
      title: isColdTrip
        ? `Attention confort : sauna / pause chaude — ${cleanStagePlace(targetDay?.to ?? intent.destination)}`
        : isLongTransit
          ? `Attention transit : pause café / salon — ${intent.origin} → ${intent.destination}`
          : `Attention parcours : spécialité locale — ${cleanStagePlace(targetDay?.to ?? intent.destination)}`,
      subtitle: plaisirDetail,
      amountEur: petitPlaisirEur,
      currency: 'EUR',
      date: targetDay?.date ?? intent.startDate,
      bookableInApp: true,
      dayNumber: targetDay?.day ?? 1,
      chapterId: targetDay?.chapterId ?? null,
      provenanceBadge: 'Attention de parcours',
    };
  }

  const totalBudgetEur = budgetLines.reduce((s, b) => s + b.amountEur, 0);
  const budgetPerPersonEur = Math.round(totalBudgetEur / Math.max(1, intent.partySize));

  let budgetAlert: string | null = null;
  if (intent.budgetEur != null && intent.budgetEur > 0 && totalBudgetEur > intent.budgetEur) {
    const over = totalBudgetEur - intent.budgetEur;
    budgetAlert = `Budget cible dépassé de ${over} € (cible : ${intent.budgetEur} €, estimé : ${totalBudgetEur} €). Astuce : privilégie le bivouac, le prêt de matériel chez tes abonnés ou une durée plus courte.`;
  }

  // Offres réservables directement dans l'onglet Réservations (100 % exhaustif, zéro plafond)
  const originIataTag = originGeo.airportIata ? ` (${originGeo.airportIata})` : '';
  const destIataTag = destGeo.airportIata ? ` (${destGeo.airportIata})` : '';
  const firstStageCity = cleanStagePlace(days[0]?.stayName ?? days[0]?.to ?? days[0]?.title ?? intent.destination);

  const bookings: CompasV6BookingOffer[] = [
    {
      id: `offer-transport-${intent.startDate}`,
      vertical: transportMode === 'car' ? 'car' : 'flight',
      provider: 'routestack',
      title:
        transportMode === 'flight'
          ? `Vol A/R ${intent.origin}${originIataTag} ⇄ ${firstStageCity}${destIataTag}`
          : transportMode === 'train'
            ? `Train A/R ${intent.origin} ⇄ ${firstStageCity}`
            : `Trajet / mobilité ${intent.origin} → ${firstStageCity}`,
      subtitle: `${intent.startDate} → ${intent.endDate} · ${intent.partySize} pers.`,
      amountEur: Math.max(1, transportTotal),
      currency: 'EUR',
      date: intent.startDate,
      bookableInApp: true,
      dayNumber: 1,
      chapterId: days[0]?.chapterId ?? null,
      provenanceBadge: 'Transport d’approche',
    },
    ...interChapterBookings,
    ...nightBookings,
  ];

  if (carRentalTotal > 0) {
    const isVan = intent.activity === 'vanlife';
    bookings.push({
      id: `offer-car-${intent.startDate}`,
      vertical: 'car',
      provider: 'routestack',
      title: isVan
        ? `Location van aménagé (${intent.durationDays} j) — ${firstStageCity}`
        : `Location véhicule (${intent.durationDays} j) — ${firstStageCity}`,
      subtitle: isVan
        ? 'Van équipé couchage & cuisine · kilométrage illimité'
        : 'Kilométrage illimité · prise à l’arrivée',
      amountEur: carRentalTotal,
      currency: 'EUR',
      date: intent.startDate,
      bookableInApp: true,
      dayNumber: 1,
      chapterId: days[0]?.chapterId ?? null,
      provenanceBadge: 'Mobilité sur place',
    });
  }

  if (petitPlaisirOffer) {
    bookings.push(petitPlaisirOffer);
  }

  // Formalités, prises, tension, devise & vignette réelles
  const formalities: string[] = [];
  const localCurrency = currencyOfCountry(countryCode);
  if (input.entryRequirementSummary) {
    formalities.push(input.entryRequirementSummary);
  } else if (isAbroad) {
    formalities.push(
      `Passeport / pièce d’identité valide et éventuelle autorisation d’entrée à vérifier pour ${intent.destination} (${countryCode}) selon ta nationalité.`
    );
  } else {
    formalities.push('Carte d’identité valide + carte Vitale / attestation mutuelle.');
  }

  if (localCurrency && localCurrency !== 'EUR') {
    if (input.fxRateToLocal && input.fxRateToLocal.currency === localCurrency && input.fxRateToLocal.rate > 0) {
      const localTotal = Math.round(totalBudgetEur * input.fxRateToLocal.rate);
      formalities.push(
        `Devise locale : ${localCurrency} (1 € ≈ ${input.fxRateToLocal.rate.toFixed(2)} ${localCurrency} · budget estimé ≈ ${localTotal.toLocaleString('fr-FR')} ${localCurrency}).`
      );
    } else {
      formalities.push(`Devise locale : ${localCurrency} (prévois une carte sans frais de change).`);
    }
  }

  const plugLine = countryCode ? plugFact(countryCode, intent.destination) : null;
  const mains = countryCode ? mainsOf(countryCode) : null;
  const currentLine =
    mains && mains.volts.some((v) => v < 160)
      ? `Réseau électrique (${intent.destination}) : ${describeCurrent(mains)} — vérifie la compatibilité sur tes chargeurs.`
      : null;
  const needsPlugAdapter = Boolean(plugLine);
  if (plugLine) formalities.push(plugLine);
  if (currentLine) formalities.push(currentLine);

  if (transportMode === 'car' || needsLocalCar) {
    if (vig) formalities.push(`Autoroute : ${vignetteLabel(vig, 'fr')}.`);
  }

  // Sécurité, altitude UIAA (> 2500m), hémisphère sud, usure matériel
  const safetyNotes: string[] = [
    'Télécharge la carte offline dans Explorer avant le départ.',
    'Partage ton itinéraire avec un contact de sécurité LKDV.',
  ];

  if (maxAltitudeM && maxAltitudeM >= 2500) {
    safetyNotes.unshift(
      `Haute altitude (~${maxAltitudeM} m) : respecte la règle UIAA (+300 à +500 m de nuitée max/jour au-dessus de 2 500 m + journée d’acclimatation).`
    );
  }

  // Inversion saisonnière hémisphère sud
  const startMonth = Number(intent.startDate.slice(5, 7));
  if (destGeo.lat < -15 && startMonth >= 6 && startMonth <= 8) {
    safetyNotes.push(
      'Hémisphère sud : les mois de juin à août correspondent à l’hiver austral (journées courtes, froid vif en montagne).'
    );
  }

  const wornCount = kit.filter((k) => k.status !== 'owned_ok' && k.status !== 'missing').length;
  if (wornCount > 0) {
    safetyNotes.push(
      wornCount === 1
        ? '1 équipement de ton inventaire est marqué usé, périmé ou prêté — vérifie les alternatives de ton cercle dans l’onglet Sac.'
        : `${wornCount} équipements de ton inventaire sont marqués usés, périmés ou prêtés — vérifie les alternatives de ton cercle dans l’onglet Sac.`
    );
  }

  if (input.officialAlerts && input.officialAlerts.length > 0) {
    for (const al of input.officialAlerts.slice(0, 3)) {
      safetyNotes.unshift(`Alerte officielle en cours : ${al}`);
    }
  }

  return {
    transportMode,
    approachKm,
    budgetLines,
    totalBudgetEur,
    budgetPerPersonEur,
    budgetAlert,
    bookings,
    formalities,
    safetyNotes,
    needsPlugAdapter,
    maxAltitudeM,
    localCurrency,
  };
}
