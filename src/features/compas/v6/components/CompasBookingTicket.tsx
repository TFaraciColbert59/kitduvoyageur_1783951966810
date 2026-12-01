'use client';

import { useId, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  RESERVATION_VERTICAL_THEMES,
  detectTransportSubMode,
} from '@/features/booking/ui/reservationVisuals';
import { ReservationVerticalIcon } from './reservation-sheets/ReservationVerticalView';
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
  hotel: '/assets/images/hero-editorial.jpg',
  bivouac: '/assets/images/adventure-bivouac.jpg',
  flight: '/assets/images/hero-editorial.jpg',
  car: '/assets/images/mountain-1.jpg',
  activity: '/assets/images/adventure-hiking.jpg',
  gear: '/assets/images/product-backpack.jpg',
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

function VerticalIcon({
  vertical,
  title,
  subtitle,
}: {
  vertical: CompasV6BookingOffer['vertical'];
  title: string;
  subtitle?: string | null;
}) {
  const transportMode =
    vertical === 'flight' ? detectTransportSubMode(title, subtitle) : undefined;
  return (
    <ReservationVerticalIcon
      vertical={vertical}
      transportMode={transportMode}
      size={14}
    />
  );
}

export interface CompasBookingTicketProps {
  offer: CompasV6BookingOffer;
  booked?: boolean;
  confirmationRef?: string | null;
  busy?: boolean;
  defaultExpanded?: boolean;
  onBook: (offer: CompasV6BookingOffer, amountEur: number) => void;
  onAmountChange?: (offerId: string, amountEur: number) => void;
  onSelectAlternative?: (offerId: string, alternativeId: string) => void;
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
  onSelectAlternative,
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
    offer.amountEur === 0
      ? 0
      : Number.isFinite(parsedAmount) && parsedAmount >= 0
        ? Math.round(parsedAmount)
        : Math.round(offer.amountEur);
  const hasAlternatives = Array.isArray(offer.alternatives) && offer.alternatives.length > 1;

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

  const theme = RESERVATION_VERTICAL_THEMES[offer.vertical];

  return (
    <article
      data-vertical={offer.vertical}
      className={['cp6-ticket-card', booked ? 'is-booked' : '', expanded ? 'is-expanded' : '', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        role="button"
        tabIndex={0}
        className="cp6-ticket-main"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded((prev) => !prev);
          }
        }}
      >
        {/* Left date stamp stub */}
        <span className="cp6-ticket-stub" aria-hidden="true">
          <span className="cp6-ticket-icon">
            <VerticalIcon vertical={offer.vertical} title={offer.title} subtitle={offer.subtitle} />
          </span>
          <span className="cp6-ticket-day">{stamp.day}</span>
          <span className="cp6-ticket-month">{stamp.month}</span>
        </span>

        {/* Perforated vertical divider with top & bottom notches */}
        <span className="cp6-ticket-perf" aria-hidden="true" />

        {/* Center body */}
        <span className="cp6-ticket-body">
          <span className="cp6-ticket-top">
            <span className="cp6-ticket-kind-tag">{theme.label}</span>
            {booked ? (
              <span className="cp6-chip" data-tone="good">
                <CheckCircle2 size={12} aria-hidden="true" />
                {confirmationRef ? `Réservé · ${confirmationRef}` : 'Réservé'}
              </span>
            ) : (
              <span className="cp6-chip">
                <ShieldCheck size={12} aria-hidden="true" />
                {offer.vertical === 'bivouac' ? 'Spot terrain · 0 €' : morLabel}
              </span>
            )}
            {offer.provenanceBadge && (
              <span
                className="cp6-chip"
                data-tone="good"
                style={{ fontSize: 10, padding: '2px 7px' }}
              >
                <Sparkles size={10} aria-hidden="true" />
                {offer.provenanceBadge}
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
            <span className="cp6-ticket-price">
              {effectiveAmount === 0 ? 'Gratuit · 0 €' : `${effectiveAmount} €`}
            </span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={expanded ? 'cp6-ticket-chevron is-open' : 'cp6-ticket-chevron'}
            />
          </span>

          {hasAlternatives && onSelectAlternative && (
            <span
              role="group"
              aria-label={`Alternatives pour ${offer.title}`}
              onClick={(e) => e.stopPropagation()}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 4,
                marginTop: 5,
              }}
            >
              {offer.alternatives!.map((alt) => {
                const isSelected =
                  offer.selectedAlternativeId === alt.id ||
                  (!offer.selectedAlternativeId && alt.amountEur === offer.amountEur);
                return (
                  <button
                    key={alt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={(e) => {
                      e.stopPropagation();
                      setAmountDraft(String(Math.round(alt.amountEur)));
                      onSelectAlternative(offer.id, alt.id);
                    }}
                    style={{
                      border: isSelected
                        ? '1px solid #17402C'
                        : '1px solid rgba(23, 64, 44, 0.16)',
                      borderRadius: 9999,
                      padding: '2px 8px',
                      fontSize: 10.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: isSelected ? '#17402C' : 'rgba(23, 64, 44, 0.06)',
                      color: isSelected ? '#ffffff' : '#17402C',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {alt.label} · {Math.round(alt.amountEur)} €
                  </button>
                );
              })}
            </span>
          )}
        </span>

        {/* Right visual thumbnail + slim full-height Framer Motion reveal arrow button */}
        <span
          className="cp6-ticket-visual-group"
          style={{
            position: 'relative',
            display: 'inline-flex',
            alignItems: 'stretch',
            gap: 6,
            flexShrink: 0,
            alignSelf: 'center',
            height: 68,
          }}
        >
          <motion.span
            className="cp6-ticket-thumb"
            initial={{ x: 26 }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 250, damping: 24, delay: 0.14 }}
            style={{
              position: 'relative',
              zIndex: 2,
              width: 68,
              height: 68,
              flexShrink: 0,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvedImgSrc}
              alt={offer.title}
              loading="lazy"
              onError={() => {
                if (!imgFailed) setImgFailed(true);
              }}
            />
          </motion.span>
          <motion.button
            type="button"
            className={['cp6-ticket-arrow-btn', booked ? 'is-booked' : ''].filter(Boolean).join(' ')}
            disabled={busy}
            aria-label={booked ? `${offer.title} réservé` : `Réserver ${offer.title}`}
            title={booked ? 'Réservé' : `Réserver (${effectiveAmount} €)`}
            initial={{ x: -28, opacity: 0, scaleY: 0.9 }}
            animate={{ x: 0, opacity: 1, scaleY: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 22, delay: 0.18 }}
            whileHover={{ x: 1.5 }}
            whileTap={{ scale: 0.94 }}
            style={{
              position: 'relative',
              zIndex: 1,
              width: 24,
              height: 68,
              border: 0,
              borderRadius: 10,
              background: booked ? 'rgba(34, 97, 72, 0.14)' : '#17402C',
              color: booked ? '#17402C' : '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: 0,
              flexShrink: 0,
              boxShadow: booked ? 'none' : '0 4px 12px rgba(23, 64, 44, 0.24)',
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (booked) {
                setExpanded((prev) => !prev);
              } else {
                onBook?.(offer, effectiveAmount);
              }
            }}
          >
            {booked ? <CheckCircle2 size={13} aria-hidden="true" /> : <ChevronRight size={15} aria-hidden="true" />}
          </motion.button>
        </span>
      </div>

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
