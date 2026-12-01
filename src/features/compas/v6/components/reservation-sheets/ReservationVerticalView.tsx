'use client';

import {
  Backpack,
  BedDouble,
  Bus,
  CalendarDays,
  Car,
  CheckCircle2,
  Clock,
  Compass,
  Droplets,
  Flame,
  Gauge,
  KeyRound,
  Luggage,
  MapPin,
  Moon,
  Package,
  Plane,
  ShieldCheck,
  Ship,
  Sparkles,
  Star,
  Tent,
  Ticket,
  TrainFront,
  Trees,
  Users,
} from 'lucide-react';
import {
  RESERVATION_VERTICAL_THEMES,
  formatShortFrenchDate,
  isRefugeStay,
  parseFlightRoute,
  parseStayWindow,
  type ReservationVertical,
  type TransportSubMode,
} from '@/features/booking/ui/reservationVisuals';

export interface ReservationSheetDisplayData {
  vertical: ReservationVertical;
  title: string;
  subtitle?: string | null;
  origin?: string | null;
  destination?: string | null;
  date?: string | null;
  tripDates?: string | null;
  durationDays?: number | null;
  dayNumber?: number | null;
  partySize: number;
  amountEur: number;
  morLabel: string;
  stars?: number | null;
  rating?: number | null;
  provenanceBadge?: string | null;
}

export function ReservationVerticalIcon({
  vertical,
  transportMode,
  size = 14,
}: {
  vertical: ReservationVertical;
  transportMode?: TransportSubMode;
  size?: number;
}) {
  if (vertical === 'flight') {
    if (transportMode === 'train') return <TrainFront size={size} aria-hidden="true" />;
    if (transportMode === 'ferry') return <Ship size={size} aria-hidden="true" />;
    if (transportMode === 'bus') return <Bus size={size} aria-hidden="true" />;
    return <Plane size={size} aria-hidden="true" />;
  }
  switch (vertical) {
    case 'hotel':
      return <BedDouble size={size} aria-hidden="true" />;
    case 'bivouac':
      return <Tent size={size} aria-hidden="true" />;
    case 'car':
      return <Car size={size} aria-hidden="true" />;
    case 'gear':
      return <Backpack size={size} aria-hidden="true" />;
    case 'activity':
    default:
      return <Compass size={size} aria-hidden="true" />;
  }
}

function GuaranteesCard({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <div className="cp6-resa-card">
      <div className="cp6-resa-card-head">
        <ShieldCheck size={14} aria-hidden="true" />
        <strong>{title}</strong>
      </div>
      <ul className="cp6-resa-list">
        {items.map((item) => (
          <li key={item}>
            <CheckCircle2 size={13} aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ReservationVerticalView({
  data,
}: {
  data: ReservationSheetDisplayData;
}) {
  const theme = RESERVATION_VERTICAL_THEMES[data.vertical];
  const partySize = Math.max(1, data.partySize);
  const perPersonEur =
    data.amountEur > 0 ? Math.round(data.amountEur / partySize) : 0;
  const formattedDate = formatShortFrenchDate(data.date) ?? data.tripDates ?? 'Dates du voyage';
  const dayTag =
    typeof data.dayNumber === 'number' && data.dayNumber > 0
      ? `Jour ${data.dayNumber}`
      : null;

  if (data.vertical === 'flight') {
    const route = parseFlightRoute({
      title: data.title,
      subtitle: data.subtitle,
      origin: data.origin,
      destination: data.destination,
    });
    return (
      <div className="cp6-resa-stack" data-vertical="flight">
        {/* Boarding Pass perforated route strip */}
        <section className="cp6-resa-pass" aria-label="Itinéraire du billet">
          <div className="cp6-resa-pass-top">
            <span className="cp6-resa-kind-pill" data-vertical="flight">
              <ReservationVerticalIcon
                vertical="flight"
                transportMode={route.mode}
                size={12}
              />
              {route.modeLabel}
            </span>
            <span className="cp6-resa-pass-date">
              <CalendarDays size={12} aria-hidden="true" />
              {formattedDate}
            </span>
          </div>

          <div className="cp6-resa-route">
            <div className="cp6-resa-endpoint">
              <span className="cp6-resa-iata">{route.fromCode}</span>
              <span className="cp6-resa-city">{route.fromCity}</span>
            </div>

            <div className="cp6-resa-arc" aria-hidden="true">
              <span className="cp6-resa-arc-line" />
              <span className="cp6-resa-arc-icon">
                <ReservationVerticalIcon
                  vertical="flight"
                  transportMode={route.mode}
                  size={15}
                />
              </span>
              <span className="cp6-resa-arc-line" />
            </div>

            <div className="cp6-resa-endpoint is-end">
              <span className="cp6-resa-iata">{route.toCode}</span>
              <span className="cp6-resa-city">{route.toCity}</span>
            </div>
          </div>

          <div className="cp6-resa-perf" aria-hidden="true" />

          <div className="cp6-resa-specs-grid">
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <Users size={11} aria-hidden="true" />
                Passagers
              </span>
              <strong>
                {partySize} voyageur{partySize > 1 ? 's' : ''}
              </strong>
            </div>
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <Luggage size={11} aria-hidden="true" />
                Bagage
              </span>
              <strong>Cabine / Sac</strong>
            </div>
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <Ticket size={11} aria-hidden="true" />
                Tarif / pers.
              </span>
              <strong>{perPersonEur > 0 ? `${perPersonEur} €/pers.` : 'Inclus'}</strong>
            </div>
          </div>
        </section>

        {data.subtitle && (
          <div className="cp6-resa-note-row">
            <MapPin size={14} aria-hidden="true" />
            <span>{data.subtitle}</span>
          </div>
        )}

        <GuaranteesCard
          title="E-billet & conditions transport"
          items={[
            `Billet officiel émis via ${data.morLabel} (tarif transparent, zéro surcoût caché)`,
            'Carte d’embarquement et PNR rangés automatiquement dans Paperasse LKDV',
            'Échange ou modification selon les conditions tarifaires du transporteur',
          ]}
        />
      </div>
    );
  }

  if (data.vertical === 'hotel') {
    const stay = parseStayWindow({
      date: data.date,
      tripDates: data.tripDates,
      durationDays: data.durationDays,
    });
    const refuge = isRefugeStay(data.title, data.subtitle);
    const perNightEur =
      stay.nights && stay.nights > 0 && data.amountEur > 0
        ? Math.round(data.amountEur / stay.nights)
        : null;
    const amenities = refuge
      ? ['Accès sentier', 'Point d’eau', 'Dortoir / Refuge']
      : ['Confirmation immédiate', 'Annulation flexible', 'Taxe transparente'];

    return (
      <div className="cp6-resa-stack" data-vertical="hotel">
        {/* Boutique Hospitality Folio */}
        <section className="cp6-resa-pass" aria-label="Détails du séjour">
          <div className="cp6-resa-pass-top">
            <span className="cp6-resa-kind-pill" data-vertical="hotel">
              <BedDouble size={12} aria-hidden="true" />
              {refuge ? 'Refuge & Gîte' : theme.sheetKind}
            </span>
            <div className="cp6-resa-score-row">
              {typeof data.stars === 'number' && data.stars > 0 && (
                <span className="cp6-resa-star-badge">
                  <Star size={10} fill="currentColor" aria-hidden="true" />
                  {data.stars}★
                </span>
              )}
              {typeof data.rating === 'number' && data.rating > 0 && (
                <span className="cp6-resa-rating-badge">
                  {data.rating.toFixed(1).replace('.', ',')}/10
                </span>
              )}
            </div>
          </div>

          <div className="cp6-resa-stay-timeline">
            <div className="cp6-resa-stay-col">
              <span className="cp6-resa-spec-label">Arrivée</span>
              <strong className="cp6-resa-stay-date">{stay.checkInLabel}</strong>
              <span className="cp6-resa-stay-hour">
                <Clock size={11} aria-hidden="true" />
                {refuge ? 'dès 16h00' : 'dès 15h00'}
              </span>
            </div>

            <div className="cp6-resa-nights-pill">
              <Moon size={12} aria-hidden="true" />
              <span>
                {stay.nights ?? 1} nuit{(stay.nights ?? 1) > 1 ? 's' : ''}
              </span>
            </div>

            <div className="cp6-resa-stay-col is-end">
              <span className="cp6-resa-spec-label">Départ</span>
              <strong className="cp6-resa-stay-date">{stay.checkOutLabel}</strong>
              <span className="cp6-resa-stay-hour">
                <Clock size={11} aria-hidden="true" />
                {refuge ? 'jusqu’à 08h30' : 'jusqu’à 11h00'}
              </span>
            </div>
          </div>

          <div className="cp6-resa-perf" aria-hidden="true" />

          <div className="cp6-resa-specs-grid">
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <Users size={11} aria-hidden="true" />
                Voyageurs
              </span>
              <strong>
                {partySize} pers.
                {partySize > 1 && perPersonEur > 0 ? ` (${perPersonEur} €)` : ''}
              </strong>
            </div>
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <MapPin size={11} aria-hidden="true" />
                Secteur
              </span>
              <strong>{data.destination || 'Étape du séjour'}</strong>
            </div>
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <Moon size={11} aria-hidden="true" />
                Moy. / nuit
              </span>
              <strong>
                {perNightEur
                  ? `${perNightEur} €/nuit`
                  : data.amountEur > 0
                    ? `${data.amountEur} €/séjour`
                    : 'Gratuit'}
              </strong>
            </div>
          </div>

          <div className="cp6-resa-amenities">
            {amenities.map((label) => (
              <span key={label} className="cp6-resa-amenity-pill">
                <Sparkles size={11} aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </section>

        {data.subtitle && (
          <div className="cp6-resa-note-row">
            <MapPin size={14} aria-hidden="true" />
            <span>{data.subtitle}</span>
          </div>
        )}

        <GuaranteesCard
          title="Séjour & garanties hébergement"
          items={[
            `Réservation gérée par ${data.morLabel} avec bon d’échange immédiat`,
            'Justificatif et adresse hors-ligne synchronisés dans ton Hub Voyage',
            'Conditions d’annulation et horaires visibles avant confirmation',
          ]}
        />
      </div>
    );
  }

  if (data.vertical === 'bivouac') {
    return (
      <div className="cp6-resa-stack" data-vertical="bivouac">
        {/* Expedition Field Card */}
        <section className="cp6-resa-pass is-bivouac" aria-label="Fiche terrain bivouac">
          <div className="cp6-resa-pass-top">
            <span className="cp6-resa-kind-pill" data-vertical="bivouac">
              <Tent size={12} aria-hidden="true" />
              {theme.sheetKind}
            </span>
            {dayTag && <span className="cp6-resa-pass-date">{dayTag}</span>}
          </div>

          <div className="cp6-resa-bivouac-grid">
            <div className="cp6-resa-bivouac-cell">
              <span className="cp6-resa-spec-label">
                <Moon size={12} aria-hidden="true" />
                Fenêtre bivouac
              </span>
              <strong>19h00 → 09h00</strong>
              <span className="cp6-resa-mini-sub">Tolérance parcs & montagne</span>
            </div>
            <div className="cp6-resa-bivouac-cell">
              <span className="cp6-resa-spec-label">
                <Users size={12} aria-hidden="true" />
                Cordée & date
              </span>
              <strong>
                {partySize} campeur{partySize > 1 ? 's' : ''}
              </strong>
              <span className="cp6-resa-mini-sub">{formattedDate}</span>
            </div>
          </div>

          <div className="cp6-resa-perf" aria-hidden="true" />

          <div className="cp6-resa-field-rules">
            <div className="cp6-resa-field-rule">
              <Trees size={14} aria-hidden="true" />
              <span>Leave No Trace : démontage dès l’aube, zéro trace laissée sur site.</span>
            </div>
            <div className="cp6-resa-field-rule">
              <Droplets size={14} aria-hidden="true" />
              <span>Anticipe ton autonomie eau & filtre avant la tombée de la nuit.</span>
            </div>
            <div className="cp6-resa-field-rule">
              <Flame size={14} aria-hidden="true" />
              <span>Feu au sol interdit en zone sensible — réchaud sur pierre uniquement.</span>
            </div>
          </div>
        </section>

        {(data.subtitle || data.destination) && (
          <div className="cp6-resa-note-row">
            <MapPin size={14} aria-hidden="true" />
            <span>{data.subtitle || data.destination}</span>
          </div>
        )}

        <GuaranteesCard
          title="Validation dossier — 0 €, sans carte bancaire"
          items={[
            'Épingle ce spot dans ton dossier Hub & ta fiche sécurité hors-ligne',
            `Vérification terrain ${data.morLabel} — aucun prélèvement bancaire requis`,
            'Repli refuge ou hébergement suggéré en 1 tap en cas d’alerte météo',
          ]}
        />
      </div>
    );
  }

  if (data.vertical === 'car') {
    const stay = parseStayWindow({
      date: data.date,
      tripDates: data.tripDates,
      durationDays: data.durationDays,
    });
    const pickupPlace = data.origin || data.destination || 'Agence départ';
    const dropoffPlace = data.destination || pickupPlace;

    return (
      <div className="cp6-resa-stack" data-vertical="car">
        {/* Rental Voucher */}
        <section className="cp6-resa-pass" aria-label="Bon de location véhicule">
          <div className="cp6-resa-pass-top">
            <span className="cp6-resa-kind-pill" data-vertical="car">
              <Car size={12} aria-hidden="true" />
              {theme.sheetKind}
            </span>
            <span className="cp6-resa-pass-date">
              {data.durationDays ? `${data.durationDays} jours` : formattedDate}
            </span>
          </div>

          <div className="cp6-resa-stay-timeline">
            <div className="cp6-resa-stay-col">
              <span className="cp6-resa-spec-label">Prise en charge</span>
              <strong className="cp6-resa-stay-date">{stay.checkInLabel}</strong>
              <span className="cp6-resa-stay-hour">
                <MapPin size={11} aria-hidden="true" />
                {pickupPlace}
              </span>
            </div>

            <div className="cp6-resa-nights-pill">
              <KeyRound size={12} aria-hidden="true" />
              <span>Location</span>
            </div>

            <div className="cp6-resa-stay-col is-end">
              <span className="cp6-resa-spec-label">Restitution</span>
              <strong className="cp6-resa-stay-date">{stay.checkOutLabel}</strong>
              <span className="cp6-resa-stay-hour">
                <MapPin size={11} aria-hidden="true" />
                {dropoffPlace}
              </span>
            </div>
          </div>

          <div className="cp6-resa-perf" aria-hidden="true" />

          <div className="cp6-resa-specs-grid">
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <Gauge size={11} aria-hidden="true" />
                Kilométrage
              </span>
              <strong>Illimité</strong>
            </div>
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <ShieldCheck size={11} aria-hidden="true" />
                Couverture
              </span>
              <strong>Assurance base</strong>
            </div>
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <Users size={11} aria-hidden="true" />
                Places
              </span>
              <strong>
                {partySize} pers.
                {partySize > 1 && perPersonEur > 0 ? ` (${perPersonEur} €)` : ''}
              </strong>
            </div>
          </div>
        </section>

        {data.subtitle && (
          <div className="cp6-resa-note-row">
            <Car size={14} aria-hidden="true" />
            <span>{data.subtitle}</span>
          </div>
        )}

        <GuaranteesCard
          title="Dossier conducteur & garanties"
          items={[
            'Prévois permis B original et carte bancaire au nom du conducteur principal',
            `Bon de retrait ${data.morLabel} centralisé dans Paperasse LKDV`,
            'Politique carburant plein/plein et modification flexible selon agence',
          ]}
        />
      </div>
    );
  }

  if (data.vertical === 'gear') {
    return (
      <div className="cp6-resa-stack" data-vertical="gear">
        <section className="cp6-resa-pass" aria-label="Fiche équipement LKDV">
          <div className="cp6-resa-pass-top">
            <span className="cp6-resa-kind-pill" data-vertical="gear">
              <Backpack size={12} aria-hidden="true" />
              {theme.sheetKind}
            </span>
            <span className="cp6-resa-pass-date">
              <Package size={12} aria-hidden="true" />
              Stock vérifié
            </span>
          </div>

          <div className="cp6-resa-specs-grid">
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <CalendarDays size={11} aria-hidden="true" />
                Pour le départ
              </span>
              <strong>{formattedDate}</strong>
            </div>
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <Users size={11} aria-hidden="true" />
                Équipement
              </span>
              <strong>
                {partySize} voyageur{partySize > 1 ? 's' : ''}
              </strong>
            </div>
            <div className="cp6-resa-spec">
              <span className="cp6-resa-spec-label">
                <ShieldCheck size={11} aria-hidden="true" />
                Garantie
              </span>
              <strong>Vérifié LKDV</strong>
            </div>
          </div>
        </section>

        {data.subtitle && (
          <div className="cp6-resa-note-row">
            <Backpack size={14} aria-hidden="true" />
            <span>{data.subtitle}</span>
          </div>
        )}

        <GuaranteesCard
          title="Synchronisation Kit Studio & livraison"
          items={[
            'Ajouté automatiquement à ta liste de sac et à ton poids total de portage',
            `Fournisseur vérifié : ${data.morLabel} (suivi de commande intégré)`,
            'Retours et échanges encadrés avant ta date de départ',
          ]}
        />
      </div>
    );
  }

  // Default: 'activity' — Adventure Experience Pass
  return (
    <div className="cp6-resa-stack" data-vertical="activity">
      <section className="cp6-resa-pass" aria-label="Pass activité et expérience">
        <div className="cp6-resa-pass-top">
          <span className="cp6-resa-kind-pill" data-vertical="activity">
            <Compass size={12} aria-hidden="true" />
            {theme.sheetKind}
          </span>
          <span className="cp6-resa-pass-date">
            {dayTag ? `${dayTag} · ${formattedDate}` : formattedDate}
          </span>
        </div>

        <div className="cp6-resa-activity-banner">
          <div className="cp6-resa-activity-place">
            <span className="cp6-resa-spec-label">
              <MapPin size={11} aria-hidden="true" />
              Point de rendez-vous / secteur
            </span>
            <strong>{data.destination || data.subtitle || 'Lieu confirmé sur le billet'}</strong>
          </div>
          <span className="cp6-resa-mobile-ticket-tag">
            <Ticket size={12} aria-hidden="true" />
            Billet mobile
          </span>
        </div>

        <div className="cp6-resa-perf" aria-hidden="true" />

        <div className="cp6-resa-specs-grid">
          <div className="cp6-resa-spec">
            <span className="cp6-resa-spec-label">
              <CalendarDays size={11} aria-hidden="true" />
              Date prévue
            </span>
            <strong>{formattedDate}</strong>
          </div>
          <div className="cp6-resa-spec">
            <span className="cp6-resa-spec-label">
              <Users size={11} aria-hidden="true" />
              Participants
            </span>
            <strong>
              {partySize} pers.
              {partySize > 1 && perPersonEur > 0 ? ` (${perPersonEur} €)` : ''}
            </strong>
          </div>
          <div className="cp6-resa-spec">
            <span className="cp6-resa-spec-label">
              <ShieldCheck size={11} aria-hidden="true" />
              Opérateur
            </span>
            <strong>{data.morLabel}</strong>
          </div>
        </div>
      </section>

      {data.subtitle && (
        <div className="cp6-resa-note-row">
          <Compass size={14} aria-hidden="true" />
          <span>{data.subtitle}</span>
        </div>
      )}

      <GuaranteesCard
        title="Pass expérience & garanties"
        items={[
          'Billet mobile disponible hors-ligne dans ton Hub Paperasse LKDV',
          `Partenaire vérifié : ${data.morLabel} (tarif transparent, zéro frais caché)`,
          'Annulation ou report flexible selon conditions météo et partenaire',
        ]}
      />
    </div>
  );
}
