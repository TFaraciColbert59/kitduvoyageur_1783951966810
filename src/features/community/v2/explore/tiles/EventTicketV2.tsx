'use client';

import React from 'react';
import { Mountain, ShieldCheck } from 'lucide-react';
import type { EventCardVM, EventRegistration } from '../../shared/types';
import { formatDateShort, formatDateStamp, formatKm, formatTime } from '../../shared/format';
import { ExploreIcon } from '../ExploreIcons';
import { useEventTileWeather } from '../../data/useEventTileWeather';
import { useLongPress } from '../useLongPress';
import { weatherIconName } from '../weatherIcon';

export type EventRegistrationState = EventRegistration;

export interface EventTicketV2Props {
  event: EventCardVM;
  /** Statut effectif (mémoire optimiste du parent). */
  status: EventRegistrationState;
  /** Places restantes effectives (mutation optimiste incluse). */
  spotsLeft: number;
  /** Inscription/désinscription en cours : bouton occupé. */
  busy?: boolean;
  /** `ticket` (grille) ou `compact` (liste groupée par agenda). */
  variant?: 'ticket' | 'compact';
  showDistance?: boolean;
  onOpen: (event: EventCardVM, opener: HTMLElement) => void;
  onSignup: (event: EventCardVM) => void;
  onPeek: (event: EventCardVM, opener: HTMLElement) => void;
}

export interface EventActionLabel {
  label: string;
  aria: string;
  disabled: boolean;
  tone: 'join' | 'member' | 'waitlist' | 'full' | 'past';
}

const LEVEL_LABELS: Record<string, string> = {
  tres_facile: 'Très facile',
  facile: 'Facile',
  moyen: 'Moyen',
  difficile: 'Difficile',
  expert: 'Expert',
};

const MONTHS_FR = ['JAN', 'FÉV', 'MAR', 'AVR', 'MAI', 'JUN', 'JUL', 'AOÛ', 'SEP', 'OCT', 'NOV', 'DÉC'] as const;

function buildRoutePath(points: ReadonlyArray<[number, number]>): string {
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
}

export function eventActionLabel(event: EventCardVM, status: EventRegistrationState, spotsLeft: number): EventActionLabel {
  if (event.past) {
    return { label: 'Terminée', aria: `${event.title} est terminée`, disabled: true, tone: 'past' };
  }
  if (status === 'registered') {
    return {
      label: 'Inscrit ✓',
      aria: `Inscrit à ${event.title}. Ouvrir les actions pour se désinscrire`,
      disabled: false,
      tone: 'member',
    };
  }
  if (status === 'waitlist') {
    return {
      label: 'En liste d’attente',
      aria: `En liste d’attente pour ${event.title}. Ouvrir les actions pour quitter la liste`,
      disabled: false,
      tone: 'waitlist',
    };
  }
  const unlimited = event.maxParticipants <= 0;
  if (!unlimited && spotsLeft <= 0) {
    if (event.waitlistEnabled) {
      return {
        label: 'Liste d’attente',
        aria: `Rejoindre la liste d’attente de ${event.title}`,
        disabled: false,
        tone: 'waitlist',
      };
    }
    return { label: 'Complet', aria: `${event.title} est complet`, disabled: true, tone: 'full' };
  }
  return { label: 'S’inscrire', aria: `S’inscrire à ${event.title}`, disabled: false, tone: 'join' };
}

export function EventActionButton({
  event,
  status,
  spotsLeft,
  busy,
  onSignup,
  variant = 'pill',
}: Pick<EventTicketV2Props, 'event' | 'busy' | 'onSignup'> & {
  status: EventRegistrationState;
  spotsLeft: number;
  variant?: 'pill' | 'arrow';
}) {
  const action = eventActionLabel(event, status, spotsLeft);
  return (
    <button
      type="button"
      className={variant === 'arrow' ? 'lkdv-cp-ticket-arrow-btn lkdv-cv2x-ticket-cta-bar' : 'lkdv-cv2x-event-icon-pill'}
      data-state={status}
      data-tone={action.tone}
      aria-pressed={status === 'registered' || status === 'waitlist'}
      aria-label={action.aria}
      title={action.label}
      aria-busy={busy || undefined}
      disabled={busy || action.disabled}
      onClick={(clickEvent) => {
        clickEvent.stopPropagation();
        if (action.disabled) return;
        onSignup(event);
      }}
      data-testid="cv2-event-register"
      data-id={event.id}
    >
      {busy ? (
        <i className="lkdv-cv2x-spinner" aria-hidden="true" />
      ) : status === 'registered' ? (
        <ExploreIcon name="check" size={14} />
      ) : action.tone === 'waitlist' ? (
        <ExploreIcon name="clock" size={14} />
      ) : action.tone === 'full' ? (
        <ExploreIcon name="lock" size={14} />
      ) : (
        <ExploreIcon name="plus" size={14} />
      )}
    </button>
  );
}

/**
 * Billet de sortie du volet Sorties — style carte d'embarquement identique au fil
 * principal (`FeedSortiePostCard` / `lkdv-cp-ticket-card`) : talon date sauge,
 * perforation verticale, pilules niveau & places, métriques clés, miniature
 * photo/topo et barre d'action vert forêt à droite.
 */
export function EventTicketV2({
  event,
  status,
  spotsLeft,
  busy = false,
  variant = 'ticket',
  showDistance = false,
  onOpen,
  onSignup,
  onPeek,
}: EventTicketV2Props) {
  const longPress = useLongPress({ onLongPress: (element) => onPeek(event, element) });
  const { weather } = useEventTileWeather(event, variant === 'ticket');

  if (variant === 'compact') {
    const stamp = formatDateStamp(event.startsAt ?? `${event.eventDate}T09:00:00+01:00`);
    const time = formatTime(event.startsAt);
    const metaParts = [
      formatDateShort(event.eventDate ? `${event.eventDate}T12:00:00+01:00` : event.startsAt),
      time,
      event.location,
      showDistance && event.distanceKmFromMe != null ? `à ${formatKm(event.distanceKmFromMe)}` : null,
    ].filter(Boolean);
    return (
      <article
        className="lkdv-cv2x-event-row"
        data-testid="cv2-tile-sortie"
        data-id={event.id}
        {...longPress}
        onClickCapture={(domEvent) => {
          const anchor = (domEvent.target as Element).closest('a.lkdv-cv2x-event-row-link');
          if (!anchor) return;
          domEvent.preventDefault();
          domEvent.stopPropagation();
          onOpen(event, domEvent.currentTarget);
        }}
      >
        <a
          className="lkdv-cv2x-event-row-link"
          href={`/sorties/${event.id}`}
          aria-label={`${event.title}, ${metaParts.join(', ')}`}
        >
          <span className="lkdv-cv2x-event-row-stamp" aria-hidden="true">
            <b>{stamp.day}</b>
            <i>{stamp.month}</i>
          </span>
          <span className="lkdv-cv2x-event-row-body">
            <span className="lkdv-cv2-title lkdv-cv2-title--clamp1">{event.title}</span>
            <span className="lkdv-cv2-meta">{metaParts.join(' · ')}</span>
          </span>
        </a>
        <EventActionButton event={event} status={status} spotsLeft={spotsLeft} busy={busy} onSignup={onSignup} />
      </article>
    );
  }

  const rawIso = event.startsAt || (event.eventDate ? `${event.eventDate.slice(0, 10)}T09:00:00+01:00` : null);
  const parsedDate = rawIso ? new Date(rawIso) : null;
  const validDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null;
  const stampDay = validDate ? String(validDate.getDate()).padStart(2, '0') : '—';
  const stampMonth = validDate ? MONTHS_FR[validDate.getMonth()] ?? 'FLEX' : 'FLEX';
  const timeStr = formatTime(event.startsAt);

  const levelText = event.level ? LEVEL_LABELS[event.level] ?? event.level : 'Sortie';
  const placesChip = event.past
    ? 'Terminée'
    : event.maxParticipants <= 0
      ? `${event.currentParticipants} inscrits`
      : spotsLeft > 0
        ? `${spotsLeft} places`
        : 'Complet';

  const metaSub = [
    timeStr,
    event.location,
    showDistance && event.distanceKmFromMe != null ? `à ${formatKm(event.distanceKmFromMe)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const metricParts = [
    event.distanceKm != null ? `${event.distanceKm.toFixed(1).replace('.', ',')} km` : null,
    event.elevationGainM != null ? `+${Math.round(event.elevationGainM)} m` : null,
    event.duration || null,
  ].filter(Boolean);
  const metricLine = metricParts.join(' · ') || placesChip;

  const hasCover = Boolean(
    event.coverImage && (event.coverImage.startsWith('https://') || event.coverImage.startsWith('/')),
  );
  const hasTrace = Boolean(event.routeTrace && event.routeTrace.length >= 2);
  const thumbSrc = hasCover ? (event.coverImage as string) : '/assets/images/adventure-hiking.jpg';

  return (
    <article
      className="lkdv-cv2x-event lkdv-cv2x-event--boarding"
      data-testid="cv2-tile-sortie"
      data-id={event.id}
      data-level={event.level ?? undefined}
      {...longPress}
      onClickCapture={(domEvent) => {
        const anchor = (domEvent.target as Element).closest('a.lkdv-cv2-ticket');
        if (!anchor) return;
        domEvent.preventDefault();
        domEvent.stopPropagation();
        onOpen(event, domEvent.currentTarget);
      }}
    >
      <div className="lkdv-cp-ticket-card lkdv-cv2x-cp-ticket" data-level={event.level ?? undefined}>
        <div className="lkdv-cp-ticket-main lkdv-cv2x-cp-ticket-row">
          <a
            className="lkdv-cv2-ticket lkdv-cv2x-cp-ticket-link"
            href={`/sorties/${event.id}`}
            aria-label={`${event.title}, ${metaSub || placesChip}`}
          >
            <span className="lkdv-cp-ticket-stub" aria-hidden="true">
              <span className="lkdv-cp-ticket-icon">
                <Mountain size={14} strokeWidth={2.2} />
              </span>
              <span className="lkdv-cp-ticket-day">{stampDay}</span>
              <span className="lkdv-cp-ticket-month">{stampMonth}</span>
            </span>

            <span className="lkdv-cp-ticket-perf" aria-hidden="true" />

            <span className="lkdv-cp-ticket-body">
              <span className="lkdv-cp-ticket-top">
                <span className="lkdv-cp-ticket-kind-tag">{levelText}</span>
                <span className="lkdv-cp-ticket-chip">
                  <ShieldCheck size={11} aria-hidden="true" />
                  {placesChip}
                </span>
                {weather ? (
                  <span
                    className="lkdv-cv2x-wxc lkdv-cv2x-wxc--inline"
                    title={`${weather.label}, prévu le jour J`}
                    data-testid="cv2-event-weather"
                  >
                    <ExploreIcon name={weatherIconName(weather.label)} size={12} />
                    <b>{weather.tempMax}°</b>
                  </span>
                ) : null}
              </span>

              <span className="lkdv-cp-ticket-title">{event.title}</span>

              {metaSub ? (
                <span className="lkdv-cp-ticket-meta">
                  <span className="lkdv-cp-ticket-sub">{metaSub}</span>
                </span>
              ) : null}

              <span className="lkdv-cp-ticket-price-row">
                <span className="lkdv-cp-ticket-price">{metricLine}</span>
              </span>
            </span>

            <span className="lkdv-cp-ticket-thumb lkdv-cv2x-cp-thumb">
              {hasTrace && !hasCover ? (
                <svg
                  className="lkdv-cv2x-cp-topo"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M-4 32 Q32 22 62 34 T106 26" className="lkdv-cv2x-cp-contour" />
                  <path d="M-4 66 Q36 54 68 68 T106 58" className="lkdv-cv2x-cp-contour" />
                  <path
                    d={buildRoutePath(event.routeTrace!)}
                    className="lkdv-cv2-ticket-route"
                    fill="none"
                    stroke="#17402C"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumbSrc} alt={event.title} loading="lazy" />
                  {hasTrace ? (
                    <svg
                      className="lkdv-cv2x-cp-trace-badge"
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d={buildRoutePath(event.routeTrace!)}
                        className="lkdv-cv2-ticket-route"
                        fill="none"
                        stroke="#FBFAF6"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : null}
                </>
              )}
            </span>
          </a>

          <div className="lkdv-cv2x-event-cta-wrap lkdv-cv2x-cp-cta-wrap">
            <EventActionButton
              event={event}
              status={status}
              spotsLeft={spotsLeft}
              busy={busy}
              onSignup={onSignup}
              variant="arrow"
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export default EventTicketV2;
