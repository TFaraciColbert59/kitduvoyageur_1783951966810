import {
  carRentalPerDay,
  entryFees,
  flightRoundTrip,
  insurance,
  lodgingPerNight,
  mealsTotal,
  priceLevel,
  refugePerNight,
} from '../../engine/costs';
import { currencyOfCountry } from '../../engine/currency';
import { currentLineFor, plugLineFor } from '../../engine/plugs';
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

/**
 * Calcule le mode de transport d'approche réel, le budget complet (via `costs.ts`, `tolls.ts`,
 * `currency.ts`), les formalités/prises/tension réelles (`plugs.ts`), l'acclimatation altitude
 * (> 2 500 m) et les offres réservables en 1 clic dans LKDV.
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
    const roadKmRoundTrip = Math.round(approachKm * 2.4);
    const fuelEur = Math.round((roadKmRoundTrip / 100) * 7.2 * 1.85);
    const tollEur = Math.round(roadKmRoundTrip * 0.08);
    const perCar = Math.max(30, fuelEur + tollEur);
    transportPerPers = Math.round(perCar / Math.max(1, intent.partySize));
    transportDetail = `Route A/R ~${roadKmRoundTrip} km (carburant + péages partagés)`;
  }
  const transportTotal = transportPerPers * intent.partySize;

  // 2. Hébergement réel (`costs.ts` selon niveau de prix du pays)
  const nightUnit =
    stayKind === 'bivouac'
      ? 0
      : stayKind === 'refuge'
        ? refugePerNight(pl.level)
        : lodgingPerNight(pl.level);
  const lodgingTotal = Math.round(nightsCount * nightUnit * intent.partySize);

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

  // 4. Location véhicule sur place si roadtrip/vanlife après un vol
  const needsLocalCar =
    transportMode === 'flight' &&
    !intent.carFree &&
    (intent.activity === 'roadtrip' || intent.activity === 'vanlife');
  const carRentalTotal = needsLocalCar
    ? Math.round(carRentalPerDay(pl.level) * intent.durationDays)
    : 0;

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
  const budgetLines: CompasV6BudgetLine[] = [
    {
      id: 'b-transport',
      category: 'transport',
      label:
        transportMode === 'flight'
          ? `Vol A/R ${intent.origin} → ${intent.destination}`
          : transportMode === 'train'
            ? `Train A/R ${intent.origin} → ${intent.destination}`
            : `Route A/R ${intent.origin} → ${intent.destination}`,
      amountEur: transportTotal,
      perPersonEur: transportPerPers,
      detail: transportDetail,
    },
    {
      id: 'b-lodging',
      category: 'hebergement',
      label: `${nightsCount} nuit${nightsCount > 1 ? 's' : ''} (${STAY_LABEL_FR[stayKind] ?? stayKind})`,
      amountEur: lodgingTotal,
      perPersonEur: Math.round(lodgingTotal / Math.max(1, intent.partySize)),
      detail:
        stayKind === 'bivouac'
          ? intent.activity === 'vanlife'
            ? 'Nuitées van / spots nature'
            : 'Gratuit en zone autorisée'
          : `${nightUnit} €/nuit/pers (barème ${countryCode ?? 'local'})`,
    },
    {
      id: 'b-meals',
      category: 'repas',
      label: `Repas & vivres (${intent.durationDays} j)`,
      amountEur: mealsSum,
      perPersonEur: Math.round(mealsSum / Math.max(1, intent.partySize)),
      detail: `Index coût vie ${Math.round(pl.level * 100)} %`,
    },
  ];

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

  const totalBudgetEur = budgetLines.reduce((s, b) => s + b.amountEur, 0);
  const budgetPerPersonEur = Math.round(totalBudgetEur / Math.max(1, intent.partySize));

  let budgetAlert: string | null = null;
  if (intent.budgetEur != null && intent.budgetEur > 0 && totalBudgetEur > intent.budgetEur) {
    const over = totalBudgetEur - intent.budgetEur;
    budgetAlert = `Budget cible dépassé de ${over} € (cible : ${intent.budgetEur} €, estimé : ${totalBudgetEur} €). Astuce : privilégie le bivouac, le prêt de matériel chez tes abonnés ou une durée plus courte.`;
  }

  // Offres réservables directement dans l'onglet Réservations (tout ce qui est à réserver au même endroit)
  const originIataTag = originGeo.airportIata ? ` (${originGeo.airportIata})` : '';
  const destIataTag = destGeo.airportIata ? ` (${destGeo.airportIata})` : '';
  const firstStageCity = days[0]?.stayName ?? days[0]?.title ?? intent.destination;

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
    },
  ];

  // Hébergements répartis par étape/ville clé (jamais 13 nuits bloquées dans 1 seule ville sur un circuit multi-étapes)
  if (nightsCount > 0 && stayKind !== 'bivouac' && lodgingTotal > 0) {
    const stayHubs: Array<{ place: string; startDate: string; endDate: string; nights: number }> = [];
    if (nightsCount >= 5 && days.length >= 4) {
      const hubCount = nightsCount >= 10 ? 3 : 2;
      const basePerHub = Math.floor(nightsCount / hubCount);
      let cursor = 0;
      for (let h = 0; h < hubCount; h++) {
        const hNights = h === hubCount - 1 ? nightsCount - cursor : basePerHub;
        const startIdx = Math.min(days.length - 1, cursor);
        const endIdx = Math.min(days.length - 1, cursor + hNights);
        const hubPlace = days[startIdx]?.stayName ?? days[startIdx]?.title ?? intent.destination;
        stayHubs.push({
          place: hubPlace,
          startDate: days[startIdx]?.date ?? intent.startDate,
          endDate: days[endIdx]?.date ?? intent.endDate,
          nights: hNights,
        });
        cursor += hNights;
      }
    } else {
      stayHubs.push({
        place: firstStageCity,
        startDate: intent.startDate,
        endDate: intent.endDate,
        nights: nightsCount,
      });
    }

    stayHubs.forEach((hub, idx) => {
      const hubAmount = Math.max(20, Math.round((lodgingTotal * hub.nights) / nightsCount));
      bookings.push({
        id: `offer-stay-${hub.startDate}-${idx}`,
        vertical: 'hotel',
        provider: 'lkdv-stays',
        title: `${hub.nights} nuit${hub.nights > 1 ? 's' : ''} — ${hub.place}`,
        subtitle: `${hub.startDate} → ${hub.endDate} · ${stayKind === 'refuge' ? 'Refuge / gîte' : 'Annulation flexible'}`,
        amountEur: hubAmount,
        currency: 'EUR',
        date: hub.startDate,
        bookableInApp: true,
      });
    });
  }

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
    });
  }

  // Formalités, prises, tension, devise & vignette réelles
  const formalities: string[] = [];
  const localCurrency = currencyOfCountry(countryCode);
  if (input.entryRequirementSummary) {
    formalities.push(input.entryRequirementSummary);
  } else if (isAbroad) {
    const fee = entryFees(countryCode);
    formalities.push(
      fee
        ? `Autorisation d’entrée : ${fee.detail} (~${fee.eur} €/pers).`
        : `Passeport / pièce d’identité valide requis pour ${intent.destination} (${countryCode}).`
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

  const plugLine = plugLineFor(countryCode, intent.destination, homeCountry);
  const currentLine = currentLineFor(countryCode, homeCountry);
  const needsPlugAdapter = Boolean(plugLine && /adaptateur/i.test(plugLine));
  if (plugLine) formalities.push(plugLine);
  if (currentLine) formalities.push(currentLine);

  if (transportMode === 'car' || needsLocalCar) {
    const vig = vignetteRow(countryCode);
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
