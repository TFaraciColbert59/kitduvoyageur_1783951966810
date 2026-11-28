'use client';

import { useId, useState } from 'react';
import {
  Backpack,
  BedDouble,
  Car,
  CheckCircle2,
  ChevronDown,
  Compass,
  CreditCard,
  Plane,
  ShieldCheck,
  Star,
} from 'lucide-react';
import type { CompasV6BookingOffer } from '../types';

const MONTHS_FR = [
  'JAN',
  'FÉV',
  'MAR',
  'AVR',
  'MAI',
  'JUN',
  'JUL',
  'AOÛ',
  'SEP',
  'OCT',
  'NOV',
  'DÉC',
] as const;

const FALLBACK_IMAGES: Record<CompasV6BookingOffer['vertical'], string> = {
  hotel: '/assets/images/journal-refuge.jpg',
  flight: '/assets/images/hero-editorial.jpg',
  car: '/assets/images/mountain-1.jpg',
  activity: '/assets/images/adventure-hiking.jpg',
  gear: '/assets/images/adventure-hiking.jpg',
};

function parseDateStamp(dateStr: string | null | undefined): { day: string; month: string } {
  if (!dateStr) return { day: '—', month: 'FLEX' };
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return { day: '—', month: 'FLEX' };
  const monthIdx = Number(match[2]) - 1;
  const day = match[3];
  const month = MONTHS_FR[monthIdx] ?? 'FLEX';
  return { day, month };
}

function VerticalIcon({ vertical }: { vertical: CompasV6BookingOffer['vertical'] }) {
  switch (vertical) {
    case 'flight':
      return <Plane size={14} aria-hidden="true" />;
    case 'hotel':
      return <BedDouble size={14} aria-hidden="true" />;
    case 'car':
      return <Car size={14} aria-hidden="true" />;
    case 'gear':
      return <Backpack size={14} aria-hidden="true" />;
    case 'activity':
    default:
      return <Compass size={14} aria-hidden="true" />;
  }
}

export interface CompasBookingTicketProps {
  offer: CompasV6BookingOffer;
  booked?: boolean;
  confirmationRef?: string | null;
  busy?: boolean;
  defaultExpanded?: boolean;
  onBook: (offer: CompasV6BookingOffer, amountEur: number) => void;
  onAmountChange?: (offerId: string, amountEur: number) => void;
  className?: string;
}

export function CompasBookingTicket({
  offer,
  booked = false,
  confirmationRef = null,
  busy = false,
  defaultExpanded = false,
  onBook,
  onAmountChange,
  className,
}: CompasBookingTicketProps) {
  const amountInputId = useId();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [amountDraft, setAmountDraft] = useState<string>(String(Math.round(offer.amountEur)));
  const [imgFailed, setImgFailed] = useState(false);

  const stamp = parseDateStamp(offer.date);
  const fallbackSrc = FALLBACK_IMAGES[offer.vertical] ?? FALLBACK_IMAGES.activity;
  const resolvedImgSrc =
    !imgFailed && offer.imageUrl && offer.imageUrl.trim().startsWith('https://')
      ? offer.imageUrl.trim()
      : fallbackSrc;

  const parsedAmount = Number(amountDraft);
  const effectiveAmount =
    Number.isFinite(parsedAmount) && parsedAmount > 0
      ? Math.round(parsedAmount)
      : Math.round(offer.amountEur);

  const morLabel = offer.morLabel?.trim() || 'Partenaire LKDV';
  const hasStars = typeof offer.stars === 'number' && offer.stars > 0;
  const hasRating = typeof offer.rating === 'number' && offer.rating > 0;

  const handleAmountChange = (raw: string) => {
    setAmountDraft(raw);
    const num = Number(raw);
    if (Number.isFinite(num) && num > 0) {
      onAmountChange?.(offer.id, Math.round(num));
    }
  };

  return (
    <article
      className={['cp6-ticket-card', booked ? 'is-booked' : '', expanded ? 'is-expanded' : '', className]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        className="cp6-ticket-main"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
      >
        {/* Left date stamp stub */}
        <span className="cp6-ticket-stub" aria-hidden="true">
          <span className="cp6-ticket-icon">
            <VerticalIcon vertical={offer.vertical} />
          </span>
          <span className="cp6-ticket-day">{stamp.day}</span>
          <span className="cp6-ticket-month">{stamp.month}</span>
        </span>

        {/* Perforated vertical divider with top & bottom notches */}
        <span className="cp6-ticket-perf" aria-hidden="true" />

        {/* Center body */}
        <span className="cp6-ticket-body">
          <span className="cp6-ticket-top">
            {booked ? (
              <span className="cp6-chip" data-tone="good">
                <CheckCircle2 size={12} aria-hidden="true" />
                {confirmationRef ? `Réservé · ${confirmationRef}` : 'Réservé'}
              </span>
            ) : (
              <span className="cp6-chip">
                <ShieldCheck size={12} aria-hidden="true" />
                Paiement sécurisé · {morLabel}
              </span>
            )}
          </span>

          <span className="cp6-ticket-title">{offer.title}</span>

          <span className="cp6-ticket-meta">
            {hasStars && (
              <span className="cp6-ticket-star">
                <Star size={11} fill="currentColor" aria-hidden="true" />
                {offer.stars}★
              </span>
            )}
            {hasRating && (
              <span className="cp6-ticket-rating">
                {offer.rating!.toFixed(1).replace('.', ',')}/10
              </span>
            )}
            {!hasStars && !hasRating && offer.subtitle && (
              <span className="cp6-ticket-sub">{offer.subtitle}</span>
            )}
          </span>

          <span className="cp6-ticket-price-row">
            <span className="cp6-ticket-price">{effectiveAmount} €</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={expanded ? 'cp6-ticket-chevron is-open' : 'cp6-ticket-chevron'}
            />
          </span>
        </span>

        {/* Right visual thumbnail (76x76 rounded 14px) */}
        <span className="cp6-ticket-thumb">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedImgSrc}
            alt={offer.title}
            loading="lazy"
            onError={() => {
              if (!imgFailed) setImgFailed(true);
            }}
          />
        </span>
      </button>

      {/* Expandable footer panel */}
      {expanded && (
        <div className="cp6-ticket-footer">
          <div className="cp6-ticket-footer-row">
            <label htmlFor={amountInputId} className="cp6-ticket-amount-label">
              <span>Montant (€)</span>
              <input
                id={amountInputId}
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                className="cp6-ticket-amount-input"
                value={amountDraft}
                disabled={busy || booked}
                onChange={(event) => handleAmountChange(event.target.value)}
              />
            </label>

            <span className="cp6-chip" data-tone={booked ? 'good' : undefined}>
              <ShieldCheck size={12} aria-hidden="true" />
              {morLabel}
            </span>
          </div>

          <div className="cp6-ticket-footer-actions">
            {offer.subtitle && (
              <span className="cp6-ticket-footer-note">{offer.subtitle}</span>
            )}
            <button
              type="button"
              className="cp6-btn-primary"
              disabled={busy || booked}
              onClick={() => onBook(offer, effectiveAmount)}
            >
              {booked ? (
                <>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Réservé
                </>
              ) : (
                <>
                  <CreditCard size={14} aria-hidden="true" />
                  {busy ? 'Ouverture…' : 'Réserver & payer'}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export function CompasBookingTicketSkeleton() {
  return (
    <div className="cp6-ticket-card cp6-ticket-skeleton" aria-hidden="true">
      <div className="cp6-ticket-main">
        <span className="cp6-ticket-stub">
          <span className="cp6-skeleton" style={{ width: 22, height: 14, borderRadius: 6 }} />
          <span className="cp6-skeleton" style={{ width: 28, height: 22, borderRadius: 8 }} />
          <span className="cp6-skeleton" style={{ width: 26, height: 11, borderRadius: 6 }} />
        </span>
        <span className="cp6-ticket-perf" />
        <span className="cp6-ticket-body">
          <span className="cp6-skeleton" style={{ width: '58%', height: 18, borderRadius: 999 }} />
          <span className="cp6-skeleton" style={{ width: '88%', height: 16, borderRadius: 8 }} />
          <span className="cp6-skeleton" style={{ width: '42%', height: 14, borderRadius: 8 }} />
          <span className="cp6-skeleton" style={{ width: 64, height: 18, borderRadius: 8 }} />
        </span>
        <span className="cp6-ticket-thumb">
          <span className="cp6-skeleton" style={{ width: '100%', height: '100%', borderRadius: 14 }} />
        </span>
      </div>
    </div>
  );
}
