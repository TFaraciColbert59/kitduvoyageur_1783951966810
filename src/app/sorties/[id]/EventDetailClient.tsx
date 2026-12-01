'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Compass } from 'lucide-react';
import { lkvConfirm } from '@/components/ui/dialogs';
import { cancelClubEventAction } from './cancelClubEventAction';
import HeaderBackButton from '@/components/ui/HeaderBackButton';
import { createClient } from '@/lib/supabase/client';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import { getValidatedRaceRegistrationUrl } from '@/features/clubs';
import type { SortiePerformanceEstimate } from '@/features/community/v2/create/sortie/sortiePerformanceEngine';

// MapLibre (~248 Ko gzip) chargé uniquement côté client quand un point de rendez-vous existe.
const PlaceMiniMap = dynamic(
  () => import('@/features/community/v2/shared/PlaceMiniMap').then((m) => m.PlaceMiniMap),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        style={{ height: 170, borderRadius: 14, background: 'rgba(23, 64, 44, 0.06)' }}
      />
    ),
  },
);
import {
  buildEventIcs,
  eventIcsFilename,
  formatDateFull,
  formatDateStamp,
  formatCountFr,
  formatDistanceKm,
  formatElevationM,
  formatKm,
  formatTime,
  formatWeightG,
  initialsFromName,
} from '@/features/community/v2/shared/format';

export interface EventDetailData {
  id: string;
  title: string;
  description: string | null;
  activity: string;
  emoji: string | null;
  eventDate: string;
  startsAt: string | null;
  endsAt: string | null;
  duration: string | null;
  location: string;
  meetingPoint: string | null;
  level: 'facile' | 'moyen' | 'difficile' | null;
  distanceKm: number | null;
  elevationGainM: number | null;
  lat: number | null;
  lng: number | null;
  meetingGeom: { type?: string; coordinates?: [number, number] } | null;
  coverImage: string | null;
  coverAlt: string;
  maxParticipants: number;
  currentParticipants: number;
  waitlistEnabled: boolean;
  status: string | null;
  past: boolean;
  cancelled: boolean;
  canCancelClubEvent?: boolean;
  recurrence: 'weekly' | 'monthly' | null;
  registrationUrl?: string | null;
  format?: string | null;
  safetyNotes: string | null;
  safetyChecklist: string[];
  organizer: { id: string; name: string; handle: string | null; avatarUrl: string | null } | null;
  participants: Array<{
    id: string;
    name: string;
    handle: string | null;
    avatarUrl: string | null;
    status: 'confirmed' | 'waitlist';
  }>;
  myStatus: 'none' | 'registered' | 'waitlist';
  registrationClubId?: string | null;
  club: { id: string; slug: string | null; name: string } | null;
  kit: { id: string; name: string; totalWeightG: number | null } | null;
}

const LEVEL_LABEL: Record<NonNullable<EventDetailData['level']>, string> = {
  facile: 'Facile',
  moyen: 'Moyen',
  difficile: 'Difficile',
};

const ACTIVITY_LABEL: Record<string, string> = {
  rando: 'Randonnée',
  trail: 'Trail',
  ski: 'Ski de rando',
  velo: 'Vélo',
  escalade: 'Escalade',
  autre: 'Autre',
};

function coords(event: EventDetailData): { lat: number; lng: number } | null {
  if (
    event.lat != null &&
    event.lng != null &&
    Number.isFinite(event.lat) &&
    Number.isFinite(event.lng)
  ) {
    return { lat: event.lat, lng: event.lng };
  }
  const coordinates = event.meetingGeom?.coordinates;
  if (Array.isArray(coordinates) && coordinates.length === 2) {
    const [lng, lat] = coordinates;
    if (Number.isFinite(lng) && Number.isFinite(lat)) return { lat, lng };
  }
  return null;
}

/**
 * Fiche sortie minimale (billet daté, méta, rendez-vous sur carte, participants,
 * inscription et `.ics`), au système `/compte`.
 */
const PERF_ESTIMATE_DEDUPE_MS = 3000;
const perfEstimateInFlight = new Map<
  string,
  { ts: number; promise: Promise<SortiePerformanceEstimate | null> }
>();

export default function EventDetailClient({
  event,
  signedIn,
  hubLink,
  routeProposal,
}: {
  event: EventDetailData;
  signedIn: boolean;
  hubLink?: React.ReactNode;
  routeProposal?: React.ReactNode;
}) {
  const router = useRouter();
  const { haptic } = useHapticFeedback();
  const [status, setStatus] = useState(event.myStatus);
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelledLocally, setCancelledLocally] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [groupEstimate, setGroupEstimate] = useState<SortiePerformanceEstimate | null>(null);
  const [liveDuration, setLiveDuration] = useState<string | null>(event.duration);

  const refreshGroupPerformance = useCallback(
    async (syncDb = false) => {
      if (event.registrationClubId) return;
      if ((event.distanceKm ?? 0) <= 0 && (event.elevationGainM ?? 0) <= 0) return;
      try {
        const fetchOnce = async (): Promise<SortiePerformanceEstimate | null> => {
          const res = await fetch(
            `/api/sorties/performance-estimate?eventId=${encodeURIComponent(event.id)}${syncDb ? '&sync=1' : ''}`,
          );
          if (!res.ok) return null;
          const payload = (await res.json()) as {
            ok?: boolean;
            estimate?: SortiePerformanceEstimate;
          };
          return payload?.ok && payload.estimate ? payload.estimate : null;
        };

        const canDedupe = !syncDb && process.env.NODE_ENV !== 'test';
        let estimate: SortiePerformanceEstimate | null;
        if (canDedupe) {
          const now = Date.now();
          let entry = perfEstimateInFlight.get(event.id);
          if (!entry || now - entry.ts >= PERF_ESTIMATE_DEDUPE_MS) {
            entry = { ts: now, promise: fetchOnce() };
            perfEstimateInFlight.set(event.id, entry);
          }
          estimate = await entry.promise;
        } else {
          estimate = await fetchOnce();
        }
        if (estimate) {
          setGroupEstimate(estimate);
          if (estimate.formattedDuration) {
            setLiveDuration(estimate.formattedDuration);
          }
        }
      } catch {
        /* ignore */
      }
    },
    [event.distanceKm, event.elevationGainM, event.id, event.registrationClubId],
  );

  useEffect(() => {
    void refreshGroupPerformance(false);
  }, [refreshGroupPerformance]);

  const stamp = formatDateStamp(event.startsAt ?? `${event.eventDate}T09:00:00+01:00`);
  const meeting = coords(event);
  const explorerHref = useMemo(() => {
    if (meeting) {
      return `/explorer?sortie=${encodeURIComponent(event.id)}&lat=${meeting.lat}&lng=${meeting.lng}&z=14`;
    }
    const query = event.location.trim();
    return query ? `/explorer?q=${encodeURIComponent(query)}` : null;
  }, [event.id, event.location, meeting]);
  const spotsLeft = Math.max(0, event.maxParticipants - event.currentParticipants);
  const full = event.maxParticipants > 0 && spotsLeft === 0;
  const cancelled = event.cancelled || cancelledLocally;
  const registrationClosed = event.past || cancelled || event.registrationClubId === null;

  const participants = useMemo(
    () => event.participants.filter((participant) => participant.status === 'confirmed'),
    [event.participants],
  );
  const waitlisted = useMemo(
    () => event.participants.filter((participant) => participant.status === 'waitlist'),
    [event.participants],
  );

  const downloadIcs = () => {
    const ics = buildEventIcs({
      id: event.id,
      title: event.title,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      eventDate: event.eventDate,
      location: event.location,
      meetingPoint: event.meetingPoint,
      description: event.description,
      url: typeof window !== 'undefined' ? window.location.href : null,
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = eventIcsFilename(event.title);
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    haptic('light');
    setNotice('Fichier .ics téléchargé.');
  };

  const toggleRegistration = async () => {
    if (!signedIn) {
      router.push(`/connexion?next=${encodeURIComponent(`/sorties/${event.id}`)}`);
      return;
    }
    if (busy || registrationClosed) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const previous = status;
    // Le flux des sorties de communauté conserve sa mise à jour optimiste.
    if (!event.registrationClubId) {
      setStatus(previous === 'none' ? (full && event.waitlistEnabled ? 'waitlist' : 'registered') : 'none');
    }
    try {
      let next: EventDetailData['myStatus'];
      if (event.registrationClubId) {
        const response = await fetch('/api/clubs/' + encodeURIComponent(event.registrationClubId) + '/events/' + encodeURIComponent(event.id), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: previous === 'none' ? 'register' : 'cancel' }),
        });
        const payload = await response.json() as { data?: { status?: string }; error?: string; message?: string };
        if (payload.error === 'event_cancelled') {
          setCancelledLocally(true);
          router.refresh();
          return;
        }
        if (!response.ok) throw new Error(payload.error === 'CAPACITY_FULL' ? 'Cette sortie est complète.' : payload.message ?? 'Inscription indisponible.');
        next = 'none';
        if (previous === 'none') {
          const confirmedStatus = payload.data?.status;
          if (confirmedStatus !== 'registered' && confirmedStatus !== 'waitlist') {
            throw new Error('Statut d’inscription indisponible.');
          }
          next = confirmedStatus;
        }
      } else {
        const rpc = previous === 'none' ? 'join_event' : 'leave_event';
        const { data, error: rpcError } = await createClient().rpc(rpc, { p_event_id: event.id });
        if (rpcError) throw rpcError;
        const payload = (data ?? {}) as { registered?: boolean; status?: string; waitlisted?: boolean };
        next = payload.registered ? payload.waitlisted || payload.status === 'waitlist' ? 'waitlist' : 'registered' : 'none';
      }
      setStatus(next);
      router.refresh();
      void refreshGroupPerformance(true);
      haptic(next === 'none' ? 'selection' : 'success');
      setNotice(
        next === 'none'
          ? 'Inscription annulée.'
          : next === 'waitlist'
            ? 'Tu es sur liste d’attente.'
            : 'Inscription confirmée.',
      );
    } catch (err) {
      setStatus(previous);
      haptic('error');
      const message =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message?: unknown }).message ?? '')
          : '';
      setError(
        message.includes('complet') && !event.waitlistEnabled
          ? 'Cette sortie est complète.'
          : message.includes('banned')
            ? 'Tu ne peux pas rejoindre cette sortie.'
            : 'Inscription impossible pour le moment. Réessaie.',
      );
    } finally {
      setBusy(false);
    }
  };

  async function cancelOuting() {
    if (!event.canCancelClubEvent || cancelled || busy || cancelling) return;
    setCancelling(true);
    try {
      const confirmed = await lkvConfirm({
        title: 'Annuler la sortie ?',
        message: 'Les inscriptions et les invitations seront fermées.',
        confirmLabel: 'Annuler la sortie',
        cancelLabel: 'Garder la sortie',
        variant: 'destructive',
      });
      if (!confirmed) return;

      setError(null);
      setNotice(null);
      const result = await cancelClubEventAction(event.id);
      if (!result.cancelledAt) {
        setError(result.error ?? 'Impossible d’annuler la sortie. Réessaie.');
        haptic('error');
        return;
      }
      setCancelledLocally(true);
      haptic('success');
      router.refresh();
    } catch {
      setError('Impossible d’annuler la sortie. Réessaie.');
      haptic('error');
    } finally {
      setCancelling(false);
    }
  }

  const registrationLabel = event.registrationClubId === null
    ? 'Inscription indisponible'
    : event.past
      ? 'Sortie passée'
      : status === 'registered'
        ? 'Inscrit ✓ — annuler'
        : status === 'waitlist'
          ? 'Sur liste d’attente — quitter'
          : full
            ? event.waitlistEnabled
              ? 'Rejoindre la liste d’attente'
              : 'Complet'
            : 'S’inscrire';

  return (
    <main className="lkdv-event-page" aria-labelledby="event-title">
      <div className="lkdv-event-top">
        <HeaderBackButton fallbackHref="/communaute?tab=evenements" />
        <span className="lkdv-event-top-label">
          {ACTIVITY_LABEL[event.activity] ?? event.activity}
        </span>
      </div>

      <header className="lkdv-event-hero">
        {event.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="lkdv-event-cover"
            src={event.coverImage}
            alt={event.coverAlt}
            fetchPriority="high"
          />
        ) : (
          <div className="lkdv-event-cover lkdv-event-cover--empty" aria-hidden="true" />
        )}
        <div className="lkdv-event-billet">
          <span className="lkdv-event-stamp">
            <b>{stamp.day}</b>
            <i>{stamp.month}</i>
          </span>
          <span className="lkdv-event-billet-text">
            <h1 id="event-title" className="lkdv-event-title">{event.title}</h1>
            <small>
              {formatDateFull(event.startsAt ?? `${event.eventDate}T09:00:00+01:00`)}
              {event.startsAt ? ` · ${formatTime(event.startsAt)}` : ''}
              {event.location ? ` · ${event.location}` : ''}
            </small>
          </span>
        </div>
      </header>

      <section className="lkdv-event-card" aria-label="Place et inscription">
        {cancelled ? (
          <p className="lkdv-event-notice" role="status">Sortie annulée</p>
        ) : (
          <>
            <div className="lkdv-event-capacity">
              <div className="lkdv-event-capacity-head">
                <b>
                  {event.maxParticipants > 0
                    ? `${event.currentParticipants} / ${event.maxParticipants} inscrit${event.currentParticipants > 1 ? 's' : ''}`
                    : `${event.currentParticipants} inscrit${event.currentParticipants > 1 ? 's' : ''}`}
                </b>
                {event.maxParticipants > 0 ? (
                  <span>{full ? 'Complet' : `${spotsLeft} place${spotsLeft > 1 ? 's' : ''} restante${spotsLeft > 1 ? 's' : ''}`}</span>
                ) : null}
              </div>
              {event.maxParticipants > 0 ? (
                <div
                  className="lkdv-event-gauge"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={event.maxParticipants}
                  aria-valuenow={event.currentParticipants}
                  aria-label={`${event.currentParticipants} inscrit(s) sur ${event.maxParticipants}`}
                >
                  <i
                    style={{
                      width: `${Math.min(100, Math.round((event.currentParticipants / event.maxParticipants) * 100))}%`,
                    }}
                  />
                </div>
              ) : null}
            </div>
            <div className="lkdv-event-actions">
              <button
                type="button"
                className="lkdv-event-primary"
                onClick={() => void toggleRegistration()}
                disabled={busy || cancelling || registrationClosed || (full && !event.waitlistEnabled && status === 'none')}
                aria-busy={busy}
              >
                {busy ? 'Envoi…' : registrationLabel}
              </button>
              <button type="button" className="lkdv-event-secondary" onClick={downloadIcs}>
                Ajouter au calendrier
              </button>
              {getValidatedRaceRegistrationUrl(event.registrationUrl) ? (
                <a
                  href={getValidatedRaceRegistrationUrl(event.registrationUrl)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lkdv-event-secondary"
                >
                  S’inscrire sur la page officielle
                </a>
              ) : null}
            </div>
            {waitlisted.length > 0 ? (
              <p className="lkdv-event-note">
                {waitlisted.length} personne{waitlisted.length > 1 ? 's' : ''} sur liste d’attente.
              </p>
            ) : null}
            {event.canCancelClubEvent && (
              <button type="button" className="lkdv-event-secondary" onClick={() => void cancelOuting()}
                disabled={busy || cancelling} aria-busy={cancelling}>
                Annuler la sortie
              </button>
            )}
          </>
        )}
        {error ? (
          <p className="lkdv-event-error" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="lkdv-event-notice" role="status">
            {notice}
          </p>
        ) : null}
      </section>

      {!cancelled && hubLink}
      {!cancelled && routeProposal}

      <section className="lkdv-event-meta" aria-label="Détails de la sortie">
        {event.level ? (
          <span className="lkdv-event-chip">
            <b>{LEVEL_LABEL[event.level]}</b>
          </span>
        ) : null}
        {event.distanceKm != null ? <span className="lkdv-event-chip">{formatKm(event.distanceKm)}</span> : null}
        {event.elevationGainM != null ? (
          <span className="lkdv-event-chip">{formatElevationM(event.elevationGainM)}</span>
        ) : null}
        {liveDuration ? <span className="lkdv-event-chip">{liveDuration}</span> : null}
        {groupEstimate && groupEstimate.durationHoursP50 > 0 ? (
          <span className="lkdv-event-chip" title="Ajusté selon la densité statistique des participants">
            Densité stat. {groupEstimate.collectiveStatDensityPct} %
            {groupEstimate.groupDeltaMinutes !== 0
              ? ` (${groupEstimate.groupDeltaMinutes > 0 ? '+' : ''}${groupEstimate.groupDeltaMinutes} min groupe)`
              : ''}
          </span>
        ) : null}
        {event.recurrence ? (
          <span className="lkdv-event-chip">
            {event.recurrence === 'weekly' ? 'Chaque semaine' : 'Chaque mois'}
          </span>
        ) : null}
      </section>

      {event.description ? (
        <section className="lkdv-event-card lkdv-event-section" aria-label="Programme">
          <h2 className="lkdv-event-h2">Programme</h2>
          <p className="lkdv-event-text">{event.description}</p>
        </section>
      ) : null}

      {meeting || event.meetingPoint || explorerHref ? (
        <section className="lkdv-event-card lkdv-event-section" aria-label="Rendez-vous">
          <h2 className="lkdv-event-h2">Rendez-vous</h2>
          {meeting ? (
            <PlaceMiniMap
              lat={meeting.lat}
              lng={meeting.lng}
              label={event.meetingPoint ?? event.location}
              interactive={false}
              itinerary
              height={170}
            />
          ) : null}
          {event.meetingPoint ? <p className="lkdv-event-text">{event.meetingPoint}</p> : null}
          <p className="lkdv-event-muted">
            {formatDateFull(event.startsAt ?? `${event.eventDate}T09:00:00+01:00`)}
            {event.startsAt ? ` · ${formatTime(event.startsAt)}` : ''}
            {event.location ? ` · ${event.location}` : ''}
          </p>
          {explorerHref ? (
            <div>
              <Link
                href={explorerHref}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  minHeight: 44,
                  padding: '0 15px',
                  borderRadius: 999,
                  background: 'var(--lkv-primary-subtle)',
                  boxShadow: 'var(--elevation-1, var(--drawer-card-shadow))',
                  color: 'var(--lkv-primary)',
                  font: '600 12.5px/1 var(--font-sans)',
                  textDecoration: 'none',
                }}
              >
                <Compass size={14} aria-hidden="true" />
                <span>Ouvrir dans Explorer</span>
              </Link>
            </div>
          ) : null}
        </section>
      ) : null}

      {event.organizer && (event.organizer.handle || (event.organizer.id && event.organizer.name !== 'Organisateur')) ? (
        <section className="lkdv-event-card lkdv-event-section" aria-label="Organisateur">
          <h2 className="lkdv-event-h2">Organisateur</h2>
          <a
            className="lkdv-event-organizer"
            href={`/profil/${event.organizer.handle || event.organizer.id}`}
          >
            <span className="lkdv-event-avatar" aria-hidden="true">
              {event.organizer.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={event.organizer.avatarUrl} alt="" />
              ) : (
                initialsFromName(event.organizer.name)
              )}
            </span>
            <span>
              <b>{event.organizer.name}</b>
              <small>{event.organizer.handle ? `@${event.organizer.handle}` : 'Organisateur'}</small>
            </span>
          </a>
        </section>
      ) : null}

      {!cancelled && (
        <section className="lkdv-event-card lkdv-event-section" aria-label="Participants">
          <h2 className="lkdv-event-h2">
            Participants
            <span className="lkdv-event-count">
              {formatCountFr(event.participants.length, 'inscrit')}
            </span>
          </h2>
          {participants.length > 0 ? (
            <ul className="lkdv-event-participants">
              {participants.slice(0, 12).map((participant) => (
                <li key={participant.id}>
                  <a href={`/profil/${participant.handle ?? participant.id}`}>
                    <span className="lkdv-event-avatar" aria-hidden="true">
                      {participant.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={participant.avatarUrl} alt="" />
                      ) : (
                        initialsFromName(participant.name)
                      )}
                    </span>
                    <span className="lkdv-event-participant-name">{participant.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="lkdv-event-muted">Aucun inscrit pour le moment.</p>
          )}
        </section>
      )}

      {event.safetyNotes || event.safetyChecklist.length > 0 ? (
        <section className="lkdv-event-card lkdv-event-section" aria-label="Sécurité">
          <h2 className="lkdv-event-h2">Sécurité</h2>
          {event.safetyChecklist.length > 0 ? (
            <ul className="lkdv-event-chips">
              {event.safetyChecklist.map((item) => (
                <li key={item} className="lkdv-event-chip">
                  {item}
                </li>
              ))}
            </ul>
          ) : null}
          {event.safetyNotes ? <p className="lkdv-event-text">{event.safetyNotes}</p> : null}
        </section>
      ) : null}

      {event.club || event.kit ? (
        <section className="lkdv-event-card lkdv-event-links" aria-label="Liens">
          {event.club ? (
            <a className="lkdv-event-link" href={`/clubs/${event.club.slug ?? event.club.id}`}>
              <b>{event.club.name}</b>
              <small>Club organisateur →</small>
            </a>
          ) : null}
          {event.kit ? (
            <div className="lkdv-event-link">
              <b>{event.kit.name}</b>
              <small>
                Kit prêté
                {event.kit.totalWeightG != null ? ` · ${formatWeightG(event.kit.totalWeightG)}` : ''}
              </small>
            </div>
          ) : null}
        </section>
      ) : null}

      <p className="lkdv-event-footnote">
        Les coordonnées de rendez-vous{event.distanceKm != null ? ` à ${formatDistanceKm(event.distanceKm)}` : ''} ne
        sont partagées qu’avec les personnes inscrites.
      </p>
    </main>
  );
}
