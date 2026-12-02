'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Star,
  X,
} from 'lucide-react';
import { resolveGearProductImage } from '@/lib/materiel/gearProductImage';

/** Rôle du propriétaire du profil sur ce prêt. */
export type LoanRole = 'lender' | 'borrower';

/** Les six statuts réels de `materiel_loans` (et leurs alias d'affichage). */
export type LoanStatus =
  | 'en_attente'
  | 'en_cours'
  | 'rendu'
  | 'en_retard'
  | 'litige'
  | 'annule'
  | (string & {});

export type LoanAction = 'accept' | 'decline' | 'remind' | 'return' | 'rate' | 'dispute';

export type LoanViewer = 'owner' | 'visitor';

/** Résultat d'une action : `ok: false` garde le picker ouvert et permet le retry. */
export interface LoanActionOutcome {
  ok: boolean;
  reason?: string;
}

/** Forme exacte produite par `mapLoans` dans le bootstrap du Compte. */
export interface LoanRecord {
  id: string;
  itemName: string;
  counterpart: string;
  role: LoanRole;
  status: LoanStatus;
  loanedAt: string;
  dueDate: string;
  returnedAt: string;
  rating: number | null;
  imageUrl?: string | null;
}

export type LoanActionHandler = (
  action: LoanAction,
  loan: LoanRecord,
  rating?: number
) => void | LoanActionOutcome | Promise<void | LoanActionOutcome>;

export interface LoanCardProps {
  loan: LoanRecord;
  /** Visiteur : la personne est toujours désignée par « Membre ». */
  viewer?: LoanViewer;
  onAction?: LoanActionHandler;
}

const MONTHS_SHORT = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

const STATUS_LABEL: Record<string, string> = {
  en_attente: 'En attente',
  en_cours: 'En cours',
  en_retard: 'En retard',
  rendu: 'Rendu',
  litige: 'Litige',
  annule: 'Annulé',
};

const RATING_HINTS = ['Difficile', 'Moyen', 'Correct', 'Très bien', 'Impeccable'];

/** Date ISO (`AAAA-MM-JJ`) → « 21 oct. » ; l'année n'apparaît que si utile. */
export function formatShortDate(value: string, currentYear = new Date().getFullYear()): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return '';
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) return '';
  const year = Number(match[1]);
  const suffix = year === currentYear ? '' : ` ${year}`;
  return `${Number(match[3])} ${MONTHS_SHORT[month]}${suffix}`;
}

export function loanStatusLabel(status: string): string {
  return STATUS_LABEL[status] ?? status;
}

export function isLoanActive(loan: Pick<LoanRecord, 'status'>): boolean {
  return loan.status === 'en_cours' || loan.status === 'en_retard';
}

/** Retard réel : jamais vrai dès qu'un retour est enregistré. */
export function isLoanOverdue(
  loan: Pick<LoanRecord, 'status' | 'dueDate' | 'returnedAt'>,
  today = new Date().toISOString().slice(0, 10)
): boolean {
  if (loan.returnedAt) return false;
  if (loan.status === 'en_retard') return true;
  if (!isLoanActive(loan) || !loan.dueDate) return false;
  return loan.dueDate < today;
}

function normalizeRole(role: unknown): LoanRole {
  return role === 'borrower' || role === 'borrow' ? 'borrower' : 'lender';
}

function parseIsoUtc(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function computeDeltaBadge(
  loan: LoanRecord,
  active: boolean,
  overdue: boolean
): { text: string; tone: 'ok' | 'warn' | 'danger' | 'muted' } | null {
  const todayIso = new Date().toISOString().slice(0, 10);
  const todayMs = parseIsoUtc(todayIso);
  if (todayMs === null) return null;

  if (loan.returnedAt && loan.loanedAt) {
    const start = parseIsoUtc(loan.loanedAt);
    const end = parseIsoUtc(loan.returnedAt);
    if (start !== null && end !== null && end >= start) {
      const days = Math.max(1, Math.round((end - start) / 86_400_000));
      return { text: `${days} j`, tone: 'muted' };
    }
    return null;
  }

  if (active && loan.dueDate) {
    const dueMs = parseIsoUtc(loan.dueDate);
    if (dueMs === null) return null;
    const diffDays = Math.round((dueMs - todayMs) / 86_400_000);
    if (overdue || diffDays < 0) {
      const lateDays = Math.max(1, Math.abs(diffDays));
      return { text: `Retard ${lateDays} j`, tone: 'danger' };
    }
    if (diffDays === 0) return { text: 'Aujourd’hui', tone: 'warn' };
    if (diffDays <= 3) return { text: `J-${diffDays}`, tone: 'warn' };
    return { text: `J-${diffDays}`, tone: 'ok' };
  }

  return null;
}

function lifecycleStep(status: string): number {
  if (status === 'en_attente') return 1;
  if (status === 'en_cours' || status === 'en_retard' || status === 'litige') return 2;
  if (status === 'rendu') return 3;
  return 0;
}

/**
 * Carte d'un prêt — Design System Apple Liquid Glass LKDV.
 *
 * - Photo produit réelle (`resolveGearProductImage`), personne + rôle, statut,
 *   compte à rebours d'échéance et barre de progression 3 étapes ;
 * - Hiérarchie d'actions claire : CTA principal vert forêt sur les prêts actifs,
 *   étoiles visuelles sur les prêts notés, signalement discret ;
 * - Visiteur : personne masquée en « Membre », zéro action mutante.
 */
export function LoanCard({ loan, viewer = 'owner', onAction }: LoanCardProps) {
  const [ratingOpen, setRatingOpen] = useState(false);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [ratedLocally, setRatedLocally] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'info' | 'error'; text: string } | null>(
    null
  );

  const role = normalizeRole(loan.role);
  const canAct = viewer !== 'visitor';
  const title = loan.itemName?.trim() || 'Objet';
  const person = viewer === 'visitor' ? 'Membre' : loan.counterpart?.trim() || 'Contact';
  const active = isLoanActive(loan);
  const returned = loan.status === 'rendu';
  const disputed = loan.status === 'litige';
  const overdue = isLoanOverdue(loan);
  const effectiveRating = loan.rating ?? ratedLocally;
  const canRate = returned && effectiveRating === null;
  const currentYear = new Date().getFullYear();
  const titleId = `lkdv-loan-title-${loan.id}`;
  const thumbSrc = resolveGearProductImage(title, '', loan.imageUrl ?? undefined);
  const delta = computeDeltaBadge(loan, active, overdue);
  const step = lifecycleStep(loan.status);

  const dates: string[] = [];
  if (loan.loanedAt) dates.push(`Prêté le ${formatShortDate(loan.loanedAt, currentYear)}`);
  if (loan.returnedAt) dates.push(`Rendu le ${formatShortDate(loan.returnedAt, currentYear)}`);
  if (!loan.returnedAt && loan.dueDate) {
    dates.push(`Échéance ${formatShortDate(loan.dueDate, currentYear)}`);
  }

  const submit = async (action: LoanAction, rating?: number) => {
    if (action === 'remind') {
      setFeedback({ tone: 'info', text: 'Rappel non envoyé : canal à venir.' });
      void Promise.resolve()
        .then(() => onAction?.(action, loan))
        .catch(() => {});
      return;
    }
    if (pending) return;

    setPending(true);
    setFeedback(null);
    try {
      const outcome = await onAction?.(action, loan, rating);
      if (outcome && outcome.ok === false) {
        throw new Error(outcome.reason || 'loan_action_failed');
      }
      if (rating !== undefined) {
        setRatedLocally(rating);
        setRatingOpen(false);
        setFeedback({ tone: 'info', text: 'Note enregistrée.' });
      } else if (action === 'accept') {
        setFeedback({ tone: 'info', text: 'Demande acceptée.' });
      } else if (action === 'decline') {
        setFeedback({
          tone: 'info',
          text: role === 'borrower' ? 'Demande refusée.' : 'Demande annulée.',
        });
      } else if (action === 'return') {
        setFeedback({ tone: 'info', text: 'Prêt marqué rendu.' });
      } else if (action === 'dispute') {
        setFeedback({ tone: 'info', text: 'Litige signalé.' });
      }
    } catch {
      if (rating !== undefined) {
        setRatingOpen(true);
        setFeedback({ tone: 'error', text: 'Note non enregistrée. Réessaie.' });
      } else {
        setFeedback({ tone: 'error', text: 'Action impossible pour le moment.' });
      }
    } finally {
      setPending(false);
    }
  };

  const actionButton = (
    label: string,
    action: LoanAction,
    options: {
      disabled?: boolean;
      variant?: 'primary' | 'soft' | 'warm' | 'danger' | 'ghost';
      icon?: React.ReactNode;
      title?: string;
      opensRating?: boolean;
    } = {}
  ) => {
    const variantClass =
      options.variant === 'primary'
        ? ' is-primary'
        : options.variant === 'warm'
          ? ' is-warm'
          : options.variant === 'danger'
            ? ' is-danger'
            : options.variant === 'ghost'
              ? ' is-ghost'
              : '';
    return (
      <button
        key={`${label}-${action}`}
        type="button"
        className={`lkdv-loan-action${variantClass}`}
        aria-label={`${label} · ${title}`}
        disabled={options.disabled || pending}
        title={options.disabled ? options.title : undefined}
        onClick={() => {
          if (options.opensRating) {
            setFeedback(null);
            setRatingOpen((open) => !open);
            return;
          }
          void submit(action);
        }}
      >
        {options.icon ? <span className="lkdv-loan-act-ic" aria-hidden="true">{options.icon}</span> : null}
        <span>{label}</span>
      </button>
    );
  };

  const actions: React.ReactNode[] = [];
  if (canAct && loan.status === 'en_attente') {
    if (role === 'borrower') {
      actions.push(
        actionButton('Accepter', 'accept', {
          variant: 'primary',
          icon: <Check size={14} strokeWidth={2.2} />,
        })
      );
      actions.push(
        actionButton('Refuser', 'decline', {
          variant: 'danger',
          icon: <X size={14} strokeWidth={2} />,
        })
      );
    } else {
      actions.push(
        actionButton('Annuler la demande', 'decline', {
          variant: 'ghost',
          icon: <X size={13} strokeWidth={2} />,
        })
      );
    }
  } else if (canAct && role === 'lender' && active) {
    actions.push(
      actionButton('Marquer rendu', 'return', {
        variant: 'primary',
        icon: <CheckCircle2 size={14} strokeWidth={2} />,
      })
    );
    actions.push(
      actionButton('Rappeler', 'remind', {
        variant: 'soft',
        icon: <Bell size={13} strokeWidth={2} />,
      })
    );
    actions.push(
      actionButton('Noter', 'rate', {
        disabled: true,
        variant: 'ghost',
        title: 'Disponible après le retour',
        opensRating: true,
        icon: <Star size={13} strokeWidth={1.9} />,
      })
    );
    actions.push(
      actionButton('Signaler', 'dispute', {
        variant: 'ghost',
        icon: <Flag size={13} strokeWidth={1.9} />,
      })
    );
  } else if (canAct && role === 'borrower' && active) {
    actions.push(
      actionButton('Rendre', 'return', {
        variant: 'primary',
        icon: <CheckCircle2 size={14} strokeWidth={2} />,
      })
    );
    actions.push(
      actionButton('Noter', 'rate', {
        disabled: true,
        variant: 'ghost',
        title: 'Disponible après le retour',
        opensRating: true,
        icon: <Star size={13} strokeWidth={1.9} />,
      })
    );
    actions.push(
      actionButton('Signaler', 'dispute', {
        variant: 'ghost',
        icon: <Flag size={13} strokeWidth={1.9} />,
      })
    );
  } else if (canAct && returned) {
    if (canRate) {
      actions.push(
        actionButton('Noter', 'rate', {
          variant: 'warm',
          opensRating: true,
          icon: <Star size={14} strokeWidth={2} />,
        })
      );
    }
    actions.push(
      actionButton('Signaler', 'dispute', {
        variant: 'ghost',
        icon: <Flag size={12.5} strokeWidth={1.8} />,
      })
    );
  }

  return (
    <article
      className={`lkdv-loan-card${returned ? ' is-history' : ''}${overdue ? ' is-overdue' : ''}`}
      data-testid={`loan-card-${loan.id}`}
      data-role={role}
      data-status={loan.status}
      data-overdue={overdue ? 'true' : undefined}
      aria-labelledby={titleId}
      aria-busy={pending ? 'true' : undefined}
    >
      <div className="lkdv-loan-thumb-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="lkdv-loan-thumb" src={thumbSrc} alt="" loading="lazy" />
        <span className={`lkdv-loan-thumb-dot is-${loan.status}`} aria-hidden="true" />
      </div>

      <div className="lkdv-loan-main">
        <div className="lkdv-loan-head">
          <h3 className="lkdv-loan-item" id={titleId}>
            {title}
          </h3>
          <span className={`lkdv-loan-status is-${loan.status}`}>
            {overdue ? (
              <AlertTriangle size={11} strokeWidth={2.2} aria-hidden="true" />
            ) : returned ? (
              <Check size={11} strokeWidth={2.4} aria-hidden="true" />
            ) : loan.status === 'en_attente' ? (
              <Clock size={11} strokeWidth={2.2} aria-hidden="true" />
            ) : null}
            <span>{loanStatusLabel(loan.status)}</span>
          </span>
        </div>

        <div className="lkdv-loan-person">
          <span className="lkdv-loan-person-av" aria-hidden="true">
            {person.charAt(0).toUpperCase()}
          </span>
          <span className="lkdv-loan-person-name">{person}</span>
          <span className="lkdv-loan-person-role">
            {role === 'lender' ? 'emprunteur' : 'prêteur'}
          </span>
          {delta ? (
            <span className={`lkdv-loan-delta is-${delta.tone}`}>{delta.text}</span>
          ) : null}
        </div>

        {dates.length ? <p className="lkdv-loan-dates">{dates.join(' · ')}</p> : null}

        {step > 0 ? (
          <div className="lkdv-loan-steps" aria-hidden="true">
            <span className={step >= 1 ? 'on' : ''} />
            <span className={step >= 2 ? (overdue ? 'warn' : 'on') : ''} />
            <span className={step >= 3 ? 'on' : ''} />
          </div>
        ) : null}

        {effectiveRating != null ? (
          <div className="lkdv-loan-rate-row">
            <span className="lkdv-loan-rate-stars" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((i) => (
                <span key={i} className={i <= Math.round(effectiveRating) ? 'on' : ''}>
                  ★
                </span>
              ))}
            </span>
            <p className="lkdv-loan-rate">Note {effectiveRating} / 5</p>
          </div>
        ) : null}
      </div>

      {actions.length ? (
        <div
          className={`lkdv-loan-actions${returned && !canRate ? ' is-calm' : ''}`}
          data-hscroll="true"
          role="group"
          aria-label={`Actions pour ${title}`}
        >
          {actions}
        </div>
      ) : null}

      {canAct && ratingOpen ? (
        <div className="lkdv-loan-rate-picker">
          <div className="lkdv-loan-rate-picker-head">
            <p className="lkdv-loan-rate-label">
              {hoverRating ? `${hoverRating}/5 · ${RATING_HINTS[hoverRating - 1]}` : 'Choisir une note'}
            </p>
            <button
              type="button"
              className="lkdv-loan-rate-close"
              aria-label="Fermer la notation"
              onClick={() => setRatingOpen(false)}
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
          <div className="lkdv-loan-stars" role="group" aria-label={`Note pour ${title}`}>
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                className={`lkdv-loan-star${hoverRating && value <= hoverRating ? ' is-lit' : ''}`}
                aria-label={`${value} sur 5`}
                disabled={pending}
                onMouseEnter={() => setHoverRating(value)}
                onMouseLeave={() => setHoverRating(null)}
                onClick={() => void submit('rate', value)}
              >
                ★
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {canAct && feedback ? (
        <p
          className={`lkdv-loan-feedback is-${feedback.tone}`}
          role={feedback.tone === 'error' ? 'alert' : 'status'}
        >
          {feedback.text}
        </p>
      ) : null}

      {disputed ? (
        <p className="lkdv-loan-dispute" role="note">
          Litige en cours.
        </p>
      ) : null}
    </article>
  );
}

export default LoanCard;
