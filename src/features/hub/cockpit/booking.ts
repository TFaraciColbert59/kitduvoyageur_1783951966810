import { buildStepBookingLink } from '@/features/affiliation/engine/stepBookingLink';
import type { PublicBooking } from '@/features/booking/server/bookingPersistence';
import { inferReservationVertical } from '@/features/booking/ui/reservationVisuals';
import type { CockpitReservation } from './model';
import type { HubAdventureData } from '../server/getHubAdventureData';
import type { TripStep } from '@/features/trips/types/trip.types';

type ReservationStep = Pick<TripStep, 'id' | 'title' | 'day_number'> &
  Partial<Pick<TripStep, 'location_name' | 'accommodation_name' | 'transport_mode' | 'metadata'>>;
type ReservationTrip = { destination_name: string | null; steps: ReservationStep[] };

type CockpitBookingRow = Pick<PublicBooking, 'id' | 'vertical' | 'status' | 'metadata'> &
  Partial<Pick<PublicBooking, 'provider' | 'amount_eur' | 'currency' | 'external_ref'>>;

function dateField(value: unknown): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value)) return null;
  const date = value.slice(0, 10);
  const parsed = new Date(date);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : null;
}

function stringField(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

const BOOKING_TITLES: Record<string, string> = {
  flight: 'Vol',
  hotel: 'Hébergement',
  bivouac: 'Spot Bivouac',
  car: 'Véhicule',
  activity: 'Activité',
  gear: 'Équipement',
};

export function buildCockpitReservations(
  { trip, bookingByStepId }: Pick<HubAdventureData, 'bookingByStepId'> & { trip: ReservationTrip | null },
  rows: CockpitBookingRow[],
): CockpitReservation[] {
  if (!trip) return [];
  const bookings: CockpitReservation[] = rows
    .filter(({ status }) => ['draft', 'pending', 'held', 'confirmed'].includes(status))
    .map(({ id, vertical, status, metadata, provider, amount_eur, currency, external_ref }) => {
      const title = stringField(metadata.title) ?? BOOKING_TITLES[vertical] ?? 'Réservation';
      const subtitle = stringField(metadata.subtitle);
      const resolvedVertical = inferReservationVertical({
        vertical,
        title,
        subtitle,
      });
      const mappedStatus: CockpitReservation['status'] =
        status === 'confirmed'
          ? 'Confirmée'
          : status === 'draft'
            ? 'À réserver'
            : 'En attente';

      return {
        id,
        title,
        status: mappedStatus,
        due: dateField(metadata.due_at),
        when: dateField(metadata.start_date),
        stepId: stringField(metadata.step_id) ?? undefined,
        vertical: resolvedVertical,
        provider: stringField(metadata.mor_label) ?? stringField(provider),
        amountEur: typeof amount_eur === 'number' && Number.isFinite(amount_eur) ? amount_eur : null,
        currency: stringField(currency) ?? 'EUR',
        confirmationRef:
          stringField(metadata.confirmation_code) ??
          stringField(metadata.pnr) ??
          stringField(external_ref),
        origin: stringField(metadata.origin),
        destination: stringField(metadata.destination) ?? trip.destination_name ?? null,
        subtitle,
        dayNumber: typeof metadata.day_number === 'number' ? metadata.day_number : null,
      };
    });

  const covered = new Set(
    rows
      .filter(({ status }) => ['draft', 'pending', 'held', 'confirmed'].includes(status))
      .map(({ metadata }) => metadata.step_id),
  );
  const seenSuggestionKeys = new Set(
    bookings.map((b) => `${b.title.trim().toLowerCase()}::${b.status}`),
  );

  for (const step of trip.steps) {
    if (
      covered.has(step.id) ||
      step.metadata?.booking_status === 'confirmed' ||
      step.metadata?.booking_required === false
    ) {
      continue;
    }
    const required = step.metadata?.booking_required === true;
    const suggestFromItinerary =
      Boolean(step.accommodation_name) ||
      ['plane', 'train', 'bus', 'boat'].includes(step.transport_mode ?? '');
    if (!required && !suggestFromItinerary) continue;

    const suggestion = buildStepBookingLink(
      {
        accommodationName: step.accommodation_name,
        transportMode: step.transport_mode,
        dayNumber: step.day_number,
      },
      { destinationName: step.location_name ?? trip.destination_name ?? '' },
    );
    const title = suggestion?.label ?? step.title;
    const status = required ? 'À réserver' : 'À vérifier';
    const dedupKey = `${title.trim().toLowerCase()}::${status}`;
    if (seenSuggestionKeys.has(dedupKey)) continue;
    seenSuggestionKeys.add(dedupKey);

    bookings.push({
      id: `step-${step.id}`,
      title,
      status,
      due: dateField(step.metadata?.booking_due_at),
      stepId: step.id,
      partnerSlug: bookingByStepId[step.id]?.slug,
      vertical: inferReservationVertical({
        title,
        accommodationName: step.accommodation_name,
        transportMode: step.transport_mode,
      }),
      destination: step.location_name ?? trip.destination_name ?? null,
      dayNumber: step.day_number,
      subtitle: step.accommodation_name ?? step.location_name ?? null,
    });
  }

  return bookings.sort(
    (a, b) =>
      (a.due ?? '9999').localeCompare(b.due ?? '9999') ||
      (a.when ?? '9999').localeCompare(b.when ?? '9999') ||
      a.title.localeCompare(b.title, 'fr') ||
      a.id.localeCompare(b.id),
  );
}
