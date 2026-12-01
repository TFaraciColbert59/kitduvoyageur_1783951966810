'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  ArrowBigDown,
  ArrowBigUp,
  Backpack,
  CheckCircle2,
  Clock,
  Compass,
  Edit3,
  ExternalLink,
  Globe,
  History,
  MapPin,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { getGearItemById } from '@/lib/materiel/taxonomy';
import {
  DISCOVERY_ACTIVITY_TYPES,
  DISCOVERY_EDITABLE_FIELDS,
  activityTypeLabel,
  type DiscoveryActivity,
  type DiscoveryActivityRevision,
  type DiscoveryEditableField,
} from '../types';
import './discovery-activities.css';

export interface DiscoveryActivityDrawerProps {
  open: boolean;
  activityId: string | null;
  initialActivity?: DiscoveryActivity | null;
  onClose: () => void;
  onUpdated?: (activity: DiscoveryActivity) => void;
}

type DrawerTab = 'fiche' | 'wiki' | 'history';

function fieldValueForActivity(
  act: DiscoveryActivity | null,
  field: DiscoveryEditableField,
): string {
  if (!act) return '';
  switch (field) {
    case 'name':
      return act.name;
    case 'activity_type':
      return act.activityType;
    case 'description':
      return act.description;
    case 'location_label':
      return act.locationLabel;
    case 'price_label':
      return act.priceLabel;
    case 'price_eur':
      return act.priceEur != null ? String(act.priceEur) : '';
    case 'opening_hours':
      return act.openingHours;
    case 'website_url':
      return act.websiteUrl ?? '';
    case 'phone':
      return act.phone ?? '';
    case 'access_notes':
      return act.accessNotes;
    case 'duration_min':
      return act.durationMin != null ? String(act.durationMin) : '';
    case 'trust_status':
      return act.trustStatus;
    default:
      return '';
  }
}

export function DiscoveryActivityDrawer({
  open,
  activityId,
  initialActivity = null,
  onClose,
  onUpdated,
}: DiscoveryActivityDrawerProps) {
  const verifiedInitial =
    initialActivity && activityId && initialActivity.id === activityId ? initialActivity : null;

  const [tab, setTab] = useState<DrawerTab>('fiche');
  const [rawActivity, setActivity] = useState<DiscoveryActivity | null>(verifiedInitial);
  const activity =
    rawActivity && activityId && rawActivity.id === activityId ? rawActivity : null;
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Formulaire édition Wiki champ par champ
  const [editField, setEditField] = useState<DiscoveryEditableField>('price_label');
  const [editValue, setEditValue] = useState(() => verifiedInitial?.priceLabel ?? '');
  const [editReason, setEditReason] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [votingBusy, setVotingBusy] = useState(false);

  const onUpdatedRef = useRef(onUpdated);
  onUpdatedRef.current = onUpdated;
  const initialActivityRef = useRef(initialActivity);
  initialActivityRef.current = initialActivity;
  const activeActivityIdRef = useRef<string | null>(activityId);
  activeActivityIdRef.current = activityId;
  const requestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const mutationAbortRef = useRef<AbortController | null>(null);

  const loadFull = useCallback(async (id: string, notifyParent = false) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const reqId = ++requestIdRef.current;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/discovery-activities/${encodeURIComponent(id)}`, {
        signal: controller.signal,
      });
      if (
        controller.signal.aborted ||
        reqId !== requestIdRef.current ||
        activeActivityIdRef.current !== id
      ) {
        return;
      }
      const json = (await res.json().catch(() => null)) as {
        activity?: DiscoveryActivity;
        error?: string;
      } | null;
      if (
        controller.signal.aborted ||
        reqId !== requestIdRef.current ||
        activeActivityIdRef.current !== id
      ) {
        return;
      }
      if (!res.ok || !json?.activity) {
        setError(json?.error ?? 'Impossible de charger cette activité.');
      } else if (json.activity.id === id) {
        setActivity(json.activity);
        if (notifyParent) onUpdatedRef.current?.(json.activity);
      }
    } catch (caught) {
      if (
        controller.signal.aborted ||
        reqId !== requestIdRef.current ||
        activeActivityIdRef.current !== id ||
        (caught instanceof Error && caught.name === 'AbortError')
      ) {
        return;
      }
      setError('Erreur réseau lors du chargement.');
    } finally {
      if (!controller.signal.aborted && reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!open || !activityId) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      mutationAbortRef.current?.abort();
      mutationAbortRef.current = null;
      requestIdRef.current += 1;
      if (!activityId) {
        setActivity(null);
      }
      return;
    }

    mutationAbortRef.current?.abort();
    mutationAbortRef.current = null;

    const seed = initialActivityRef.current;
    const matchingSeed = seed && seed.id === activityId ? seed : null;

    setTab('fiche');
    setFeedback(null);
    setError(null);
    setVotingBusy(false);
    setSubmittingEdit(false);
    setActivity(matchingSeed);
    setEditField('price_label');
    setEditValue(matchingSeed?.priceLabel ?? '');
    setEditReason('');

    void loadFull(activityId, false);

    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      mutationAbortRef.current?.abort();
      mutationAbortRef.current = null;
      requestIdRef.current += 1;
    };
  }, [open, activityId, loadFull]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    document.body.classList.add('lkdv-dialog-open');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('lkdv-dialog-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const verifiedActivity = activity;

  const startEditField = (field: DiscoveryEditableField, currentVal: string) => {
    setEditField(field);
    setEditValue(currentVal);
    setEditReason('');
    setFeedback(null);
    setError(null);
    setTab('wiki');
  };

  const handleVoteActivity = async (targetVote: -1 | 1) => {
    if (!verifiedActivity || votingBusy) return;
    const targetId = verifiedActivity.id;
    const reqId = requestIdRef.current;
    const nextVote: -1 | 0 | 1 = verifiedActivity.userVote === targetVote ? 0 : targetVote;
    mutationAbortRef.current?.abort();
    const controller = new AbortController();
    mutationAbortRef.current = controller;
    setVotingBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/discovery-activities/${encodeURIComponent(targetId)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vote: nextVote }),
        signal: controller.signal,
      });
      if (
        controller.signal.aborted ||
        activeActivityIdRef.current !== targetId ||
        requestIdRef.current !== reqId
      ) {
        return;
      }
      const json = (await res.json().catch(() => null)) as {
        score?: number;
        upvotesCount?: number;
        downvotesCount?: number;
        trustStatus?: DiscoveryActivity['trustStatus'];
        userVote?: -1 | 0 | 1;
        error?: string;
      } | null;
      if (
        controller.signal.aborted ||
        activeActivityIdRef.current !== targetId ||
        requestIdRef.current !== reqId
      ) {
        return;
      }
      if (!res.ok) {
        setError(json?.error ?? 'Connectez-vous pour voter.');
        return;
      }
      const next: DiscoveryActivity = {
        ...verifiedActivity,
        score: json?.score ?? verifiedActivity.score,
        upvotesCount: json?.upvotesCount ?? verifiedActivity.upvotesCount,
        downvotesCount: json?.downvotesCount ?? verifiedActivity.downvotesCount,
        trustStatus: json?.trustStatus ?? verifiedActivity.trustStatus,
        userVote: json?.userVote ?? nextVote,
      };
      setActivity(next);
      onUpdatedRef.current?.(next);
    } catch (caught) {
      if (
        controller.signal.aborted ||
        activeActivityIdRef.current !== targetId ||
        requestIdRef.current !== reqId ||
        (caught instanceof Error && caught.name === 'AbortError')
      ) {
        return;
      }
      setError('Impossible d’enregistrer votre vote.');
    } finally {
      if (
        !controller.signal.aborted &&
        activeActivityIdRef.current === targetId &&
        requestIdRef.current === reqId
      ) {
        setVotingBusy(false);
      }
    }
  };

  const handleSubmitRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedActivity || submittingEdit) return;
    const targetId = verifiedActivity.id;
    const reqId = requestIdRef.current;
    mutationAbortRef.current?.abort();
    const controller = new AbortController();
    mutationAbortRef.current = controller;
    setSubmittingEdit(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/discovery-activities/${encodeURIComponent(targetId)}/revisions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fieldName: editField,
            newValue: editValue,
            reason: editReason,
          }),
          signal: controller.signal,
        }
      );
      if (
        controller.signal.aborted ||
        activeActivityIdRef.current !== targetId ||
        requestIdRef.current !== reqId
      ) {
        return;
      }
      const json = (await res.json().catch(() => null)) as {
        appliedImmediately?: boolean;
        error?: string;
      } | null;
      if (
        controller.signal.aborted ||
        activeActivityIdRef.current !== targetId ||
        requestIdRef.current !== reqId
      ) {
        return;
      }
      if (!res.ok) {
        setError(json?.error ?? 'Modification refusée.');
        return;
      }
      setFeedback(
        json?.appliedImmediately
          ? 'Modification appliquée en direct (mode Wiki) et enregistrée dans l’historique.'
          : 'Proposition enregistrée ! Elle sera appliquée automatiquement dès +2 votes communauté.'
      );
      setEditReason('');
      await loadFull(targetId, true);
      if (!controller.signal.aborted && activeActivityIdRef.current === targetId) {
        setTab('history');
      }
    } catch (caught) {
      if (
        controller.signal.aborted ||
        activeActivityIdRef.current !== targetId ||
        (caught instanceof Error && caught.name === 'AbortError')
      ) {
        return;
      }
      setError('Erreur réseau lors de l’enregistrement.');
    } finally {
      if (!controller.signal.aborted && activeActivityIdRef.current === targetId) {
        setSubmittingEdit(false);
      }
    }
  };

  const handleVoteRevision = async (rev: DiscoveryActivityRevision, target: -1 | 1) => {
    if (!verifiedActivity) return;
    const targetId = verifiedActivity.id;
    const reqId = requestIdRef.current;
    const nextVote: -1 | 0 | 1 = rev.userVote === target ? 0 : target;
    mutationAbortRef.current?.abort();
    const controller = new AbortController();
    mutationAbortRef.current = controller;
    setError(null);
    try {
      const res = await fetch(
        `/api/discovery-activities/${encodeURIComponent(targetId)}/revisions/${encodeURIComponent(rev.id)}/vote`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vote: nextVote }),
          signal: controller.signal,
        }
      );
      if (
        controller.signal.aborted ||
        activeActivityIdRef.current !== targetId ||
        requestIdRef.current !== reqId
      ) {
        return;
      }
      const json = (await res.json().catch(() => null)) as {
        activityPatched?: boolean;
        error?: string;
      } | null;
      if (
        controller.signal.aborted ||
        activeActivityIdRef.current !== targetId ||
        requestIdRef.current !== reqId
      ) {
        return;
      }
      if (!res.ok) {
        setError(json?.error ?? 'Connectez-vous pour voter sur une révision.');
        return;
      }
      if (json?.activityPatched) {
        setFeedback('Consensus atteint : la fiche principale a été mise à jour automatiquement !');
      }
      await loadFull(targetId, true);
    } catch (caught) {
      if (
        controller.signal.aborted ||
        activeActivityIdRef.current !== targetId ||
        (caught instanceof Error && caught.name === 'AbortError')
      ) {
        return;
      }
      setError('Erreur réseau lors du vote.');
    }
  };

  if (!open || typeof document === 'undefined') return null;

  const displayActivity = verifiedActivity;
  const revisions = displayActivity?.revisions ?? [];
  const proposedCount = revisions.filter((r) => r.status === 'proposed').length;
  const fieldMeta = DISCOVERY_EDITABLE_FIELDS.find((f) => f.id === editField);

  const content = (
    <div
      className="lkdv-disc-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={activity?.name ?? 'Activité découverte'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lkdv-disc-sheet" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="lkdv-disc-grabber-hit"
          aria-label="Fermer la fiche activité"
          onClick={onClose}
        >
          <span className="lkdv-disc-grabber" />
        </button>

        <div className="lkdv-disc-header">
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 className="lkdv-disc-title">{activity?.name ?? 'Chargement…'}</h2>
            {activity && (
              <div className="lkdv-disc-sub">
                <span className="lkdv-disc-badge">{activityTypeLabel(activity.activityType)}</span>
                <span
                  className="lkdv-disc-badge"
                  data-tone={
                    activity.trustStatus === 'verifie_communaute'
                      ? 'verified'
                      : activity.trustStatus === 'conteste' || activity.trustStatus === 'ferme'
                        ? 'warn'
                        : undefined
                  }
                >
                  <CheckCircle2 size={12} aria-hidden="true" />
                  {activity.trustStatus === 'verifie_communaute'
                    ? 'Vérifié communauté'
                    : activity.trustStatus === 'conteste'
                      ? 'Infos contestées'
                      : activity.trustStatus === 'ferme'
                        ? 'Fermé / Indisponible'
                        : 'Nouveau spot Wiki'}
                </span>
              </div>
            )}
          </div>

          {activity && (
            <div className="lkdv-disc-vote-bar" aria-label="Votes communauté">
              <button
                type="button"
                className="lkdv-disc-vote-btn"
                data-active={activity.userVote === 1 ? 'up' : undefined}
                aria-label="Voter pour (infos utiles et fiables)"
                disabled={votingBusy}
                onClick={() => void handleVoteActivity(1)}
              >
                <ArrowBigUp size={18} />
              </button>
              <span className="lkdv-disc-vote-score">
                {activity.score > 0 ? `+${activity.score}` : activity.score}
              </span>
              <button
                type="button"
                className="lkdv-disc-vote-btn"
                data-active={activity.userVote === -1 ? 'down' : undefined}
                aria-label="Voter contre (infos erronées)"
                disabled={votingBusy}
                onClick={() => void handleVoteActivity(-1)}
              >
                <ArrowBigDown size={18} />
              </button>
            </div>
          )}
        </div>

        <div className="lkdv-disc-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'fiche'}
            className="lkdv-disc-tab"
            data-active={tab === 'fiche'}
            onClick={() => setTab('fiche')}
          >
            <Sparkles size={14} /> Fiche
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'wiki'}
            className="lkdv-disc-tab"
            data-active={tab === 'wiki'}
            onClick={() => setTab('wiki')}
          >
            <Edit3 size={14} /> Modifier
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            className="lkdv-disc-tab"
            data-active={tab === 'history'}
            onClick={() => setTab('history')}
          >
            <History size={14} /> Votes & Wiki{proposedCount > 0 ? ` (${proposedCount})` : ''}
          </button>
        </div>

        <div className="lkdv-disc-body">
          {error && (
            <div
              className="lkdv-disc-card"
              style={{ borderColor: 'rgba(180,83,9,0.35)', color: '#92400e', fontSize: 13 }}
            >
              {error}
            </div>
          )}
          {feedback && (
            <div
              className="lkdv-disc-card"
              style={{ borderColor: 'rgba(34,97,72,0.35)', color: '#17402c', fontSize: 13 }}
            >
              {feedback}
            </div>
          )}

          {loading && !activity ? (
            <div className="lkdv-disc-card" style={{ fontSize: 13, color: '#496057' }}>
              Chargement de la fiche collaborative…
            </div>
          ) : null}

          {activity && tab === 'fiche' && (
            <>
              <div style={{ fontSize: 12.5, color: '#496057', display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={14} color="#17402c" />
                <span>
                  {activity.locationLabel || `${activity.lat.toFixed(4)}, ${activity.lon.toFixed(4)}`}
                </span>
                <span style={{ opacity: 0.6 }}>· {activity.revisionCount} révision(s)</span>
              </div>

              {/* Grille d'infos cliquables pour modifier champ par champ façon Wikipédia */}
              <div className="lkdv-disc-info-grid">
                <button
                  type="button"
                  className="lkdv-disc-info-cell"
                  onClick={() => startEditField('price_label', activity.priceLabel)}
                >
                  <span className="lkdv-disc-info-cell-head">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Wallet size={12} /> Prix
                    </span>
                    <Edit3 size={11} />
                  </span>
                  <span className="lkdv-disc-info-cell-val">{activity.priceLabel}</span>
                </button>

                <button
                  type="button"
                  className="lkdv-disc-info-cell"
                  onClick={() => startEditField('opening_hours', activity.openingHours)}
                >
                  <span className="lkdv-disc-info-cell-head">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={12} /> Horaires
                    </span>
                    <Edit3 size={11} />
                  </span>
                  <span className="lkdv-disc-info-cell-val">{activity.openingHours}</span>
                </button>

                <button
                  type="button"
                  className="lkdv-disc-info-cell"
                  onClick={() => startEditField('activity_type', activity.activityType)}
                >
                  <span className="lkdv-disc-info-cell-head">
                    <span>Type</span>
                    <Edit3 size={11} />
                  </span>
                  <span className="lkdv-disc-info-cell-val">{activityTypeLabel(activity.activityType)}</span>
                </button>

                <button
                  type="button"
                  className="lkdv-disc-info-cell"
                  onClick={() =>
                    startEditField('duration_min', activity.durationMin ? String(activity.durationMin) : '')
                  }
                >
                  <span className="lkdv-disc-info-cell-head">
                    <span>Durée</span>
                    <Edit3 size={11} />
                  </span>
                  <span className="lkdv-disc-info-cell-val">
                    {activity.durationMin ? `~${activity.durationMin} min` : 'Non renseignée'}
                  </span>
                </button>
              </div>

              {/* Site internet */}
              <div className="lkdv-disc-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#496057', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Globe size={13} /> Site internet / réservation
                  </span>
                  <button
                    type="button"
                    className="lkdv-disc-btn-ghost"
                    style={{ minHeight: 28, padding: '0 10px', fontSize: 11.5 }}
                    onClick={() => startEditField('website_url', activity.websiteUrl ?? '')}
                  >
                    <Edit3 size={11} /> Modifier
                  </button>
                </div>
                {activity.websiteUrl ? (
                  <a
                    href={activity.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontSize: 13, fontWeight: 700, color: '#17402c', display: 'inline-flex', alignItems: 'center', gap: 5, wordBreak: 'break-all' }}
                  >
                    {activity.websiteUrl.replace(/^https?:\/\//, '')}
                    <ExternalLink size={12} />
                  </a>
                ) : (
                  <span style={{ fontSize: 12.5, color: '#6b7f76' }}>Aucun site ajouté — cliquez pour contribuer.</span>
                )}
              </div>

              {/* Description & Accès */}
              <div className="lkdv-disc-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <strong style={{ fontSize: 13, color: '#17402c' }}>Description & conseils terrain</strong>
                  <button
                    type="button"
                    className="lkdv-disc-btn-ghost"
                    style={{ minHeight: 28, padding: '0 10px', fontSize: 11.5 }}
                    onClick={() => startEditField('description', activity.description)}
                  >
                    <Edit3 size={11} /> Éditer
                  </button>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: '#172b24' }}>
                  {activity.description || 'Pas encore de description terrain. Soyez le premier à enrichir cette fiche !'}
                </p>
                {activity.accessNotes && (
                  <div style={{ paddingTop: 6, borderTop: '1px solid rgba(23,64,44,0.08)', fontSize: 12.5, color: '#3b5249' }}>
                    <strong>Accès :</strong> {activity.accessNotes}
                  </div>
                )}
              </div>

              {/* Matériel recommandé issu de la taxonomie canonique LKDV */}
              {activity.recommendedGearIds.length > 0 && (
                <div className="lkdv-disc-card">
                  <strong style={{ fontSize: 12.5, color: '#17402c', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Backpack size={13} /> Équipement conseillé (Taxonomie LKDV)
                  </strong>
                  <div className="lkdv-disc-chip-row">
                    {activity.recommendedGearIds.map((gid) => {
                      const item = getGearItemById(gid);
                      return (
                        <span key={gid} className="lkdv-disc-badge">
                          {item?.label ?? gid}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Actions écosystème : Explorer + Compas IA */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Link
                  href={`/explorer?lat=${activity.lat.toFixed(5)}&lng=${activity.lon.toFixed(5)}&zoom=13&discoveryActivity=${activity.id}`}
                  className="lkdv-disc-btn-ghost"
                  style={{ flex: 1 }}
                  onClick={onClose}
                >
                  <MapPin size={14} /> Voir sur la carte
                </Link>
                <Link
                  href={`/explorer?compas=1&prompt=${encodeURIComponent(
                    `Organise une sortie autour de ${activity.name} (${activity.locationLabel || `${activity.lat.toFixed(3)}, ${activity.lon.toFixed(3)}`})`
                  )}`}
                  className="lkdv-disc-btn-primary"
                  style={{ flex: 1, textDecoration: 'none' }}
                  onClick={onClose}
                >
                  <Compass size={14} /> Préparer au Compas
                </Link>
              </div>
            </>
          )}

          {activity && tab === 'wiki' && (
            <form className="lkdv-disc-card" onSubmit={(e) => void handleSubmitRevision(e)}>
              <p style={{ margin: 0, fontSize: 12.5, color: '#3b5249', lineHeight: 1.45 }}>
                <strong>Mode Wikipédia × Reddit :</strong> chaque champ est modifiable par la communauté.
                Sur un champ vide ou nouveau, la mise à jour est immédiate ; sur une fiche vérifiée, elle passe au vote communautaire (+2 net = appliquée automatiquement).
              </p>

              <div>
                <label className="lkdv-disc-field-label" htmlFor="lkdv-wiki-field">
                  Information à modifier
                </label>
                <select
                  id="lkdv-wiki-field"
                  className="lkdv-disc-select"
                  value={editField}
                  onChange={(e) => {
                    const nextField = e.target.value as DiscoveryEditableField;
                    setEditField(nextField);
                    setEditValue(fieldValueForActivity(activity, nextField));
                  }}
                >
                  {DISCOVERY_EDITABLE_FIELDS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="lkdv-disc-field-label" htmlFor="lkdv-wiki-val">
                  Nouvelle valeur ({fieldMeta?.label})
                </label>
                {editField === 'activity_type' ? (
                  <select
                    id="lkdv-wiki-val"
                    className="lkdv-disc-select"
                    value={editValue || activity.activityType}
                    onChange={(e) => setEditValue(e.target.value)}
                  >
                    {DISCOVERY_ACTIVITY_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                ) : editField === 'description' || editField === 'access_notes' ? (
                  <textarea
                    id="lkdv-wiki-val"
                    className="lkdv-disc-textarea"
                    rows={4}
                    placeholder={fieldMeta?.placeholder}
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    required
                  />
                ) : (
                  <input
                    id="lkdv-wiki-val"
                    type="text"
                    className="lkdv-disc-input"
                    placeholder={fieldMeta?.placeholder}
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    required
                  />
                )}
              </div>

              <div>
                <label className="lkdv-disc-field-label" htmlFor="lkdv-wiki-reason">
                  Source / justification terrain (optionnel)
                </label>
                <input
                  id="lkdv-wiki-reason"
                  type="text"
                  className="lkdv-disc-input"
                  placeholder="Ex. Passé sur place ce week-end, tarif passé à 12 €"
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="lkdv-disc-btn-primary"
                disabled={submittingEdit || !editValue.trim()}
              >
                <Edit3 size={14} />
                {submittingEdit ? 'Enregistrement…' : 'Soumettre cette modification Wiki'}
              </button>
            </form>
          )}

          {activity && tab === 'history' && (
            <>
              {revisions.length === 0 ? (
                <div className="lkdv-disc-card" style={{ fontSize: 13, color: '#496057' }}>
                  Aucune révision supplémentaire enregistrée pour l’instant. Cliquez sur « Modifier » pour enrichir une info (prix, horaires, site web…).
                </div>
              ) : (
                revisions.map((rev) => {
                  const fl = DISCOVERY_EDITABLE_FIELDS.find((f) => f.id === rev.fieldName)?.label ?? rev.fieldName;
                  return (
                    <div key={rev.id} className="lkdv-disc-rev-item">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ fontSize: 12.5, color: '#17402c' }}>{fl}</strong>
                          <span style={{ fontSize: 11.5, color: '#496057', marginLeft: 6 }}>
                            par {rev.authorName}
                          </span>
                        </div>
                        <span
                          className="lkdv-disc-badge"
                          data-tone={
                            rev.status === 'applied'
                              ? 'verified'
                              : rev.status === 'reverted'
                                ? 'warn'
                                : undefined
                          }
                        >
                          {rev.status === 'applied'
                            ? 'Appliquée'
                            : rev.status === 'reverted'
                              ? 'Rejetée'
                              : 'En vote (+2 requis)'}
                        </span>
                      </div>
                      <div style={{ fontSize: 12.5, lineHeight: 1.4 }}>
                        {rev.oldValue ? (
                          <div style={{ color: '#6b7f76', textDecoration: 'line-through' }}>
                            {rev.oldValue}
                          </div>
                        ) : null}
                        <div style={{ color: '#172b24', fontWeight: 700 }}>{rev.newValue}</div>
                        {rev.reason ? (
                          <div style={{ color: '#496057', fontSize: 11.5, marginTop: 3 }}>
                            « {rev.reason} »
                          </div>
                        ) : null}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 11, color: '#6b7f76' }}>
                          {new Date(rev.createdAt).toLocaleDateString('fr-FR')}
                        </span>
                        <div className="lkdv-disc-vote-bar">
                          <button
                            type="button"
                            className="lkdv-disc-vote-btn"
                            data-active={rev.userVote === 1 ? 'up' : undefined}
                            aria-label="Confirmer cette modification"
                            onClick={() => void handleVoteRevision(rev, 1)}
                          >
                            <ArrowBigUp size={16} />
                          </button>
                          <span className="lkdv-disc-vote-score">
                            {rev.score > 0 ? `+${rev.score}` : rev.score}
                          </span>
                          <button
                            type="button"
                            className="lkdv-disc-vote-btn"
                            data-active={rev.userVote === -1 ? 'down' : undefined}
                            aria-label="Contester cette modification"
                            onClick={() => void handleVoteRevision(rev, -1)}
                          >
                            <ArrowBigDown size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
