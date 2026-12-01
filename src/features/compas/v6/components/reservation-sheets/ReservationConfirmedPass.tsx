'use client';

import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Copy } from 'lucide-react';
import {
  RESERVATION_VERTICAL_THEMES,
  buildBarcodeBars,
  formatShortFrenchDate,
  type ReservationVertical,
} from '@/features/booking/ui/reservationVisuals';
import { ReservationVerticalIcon } from './ReservationVerticalView';

export function ReservationConfirmedPass({
  vertical,
  title,
  morLabel,
  amountEur,
  date,
  partySize,
  confirmedRef,
  onClose,
}: {
  vertical: ReservationVertical;
  title: string;
  morLabel: string;
  amountEur: number;
  date?: string | null;
  partySize: number;
  confirmedRef: string;
  onClose: () => void;
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const theme = RESERVATION_VERTICAL_THEMES[vertical];
  const bars = useMemo(() => buildBarcodeBars(`${confirmedRef}-${title}`, 30), [confirmedRef, title]);
  const totalBarcodeWidth = useMemo(() => {
    const last = bars[bars.length - 1];
    return last ? last.x + last.w : 100;
  }, [bars]);

  const dateLabel = formatShortFrenchDate(date) ?? 'Selon itinéraire';

  return (
    <div className="cp6-boarding-pass" role="status" data-vertical={vertical}>
      <div className="cp6-boarding-pass-head">
        <span className="cp6-chip" data-tone="good">
          <CheckCircle2 size={14} aria-hidden="true" />
          Validé · {morLabel}
        </span>
        <span className="cp6-boarding-amount">
          {amountEur > 0 ? `${amountEur} €` : 'Gratuit · 0 €'}
        </span>
      </div>

      <div className="cp6-boarding-meta-row">
        <span className="cp6-resa-kind-pill" data-vertical={vertical}>
          <ReservationVerticalIcon vertical={vertical} size={12} />
          {theme.sheetKind}
        </span>
        <span className="cp6-boarding-sub">
          {dateLabel} · {partySize} pers.
        </span>
      </div>

      <strong className="cp6-boarding-title">
        Réservation confirmée · {confirmedRef}
      </strong>
      <span className="cp6-boarding-offer-name">{title}</span>

      <div className="cp6-resa-perf" aria-hidden="true" />

      <div className="cp6-boarding-code">
        <span className="cp6-boarding-code-value">{confirmedRef}</span>
        <button
          type="button"
          className="cp6-btn-ghost lkdv-carnet-btn-soft cp6-boarding-copy-btn"
          onClick={() => {
            void navigator.clipboard?.writeText(confirmedRef);
            setCopiedCode(true);
            window.setTimeout(() => setCopiedCode(false), 2000);
          }}
        >
          {copiedCode ? (
            <>
              <Check size={13} aria-hidden="true" />
              Copié
            </>
          ) : (
            <>
              <Copy size={13} aria-hidden="true" />
              Copier le code
            </>
          )}
        </button>
      </div>

      <svg
        className="cp6-boarding-barcode"
        viewBox={`0 0 ${totalBarcodeWidth} 26`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {bars.map((bar, idx) => (
          <rect
            key={`${bar.x}-${idx}`}
            x={bar.x}
            y={0}
            width={bar.w}
            height={26}
            rx={0.5}
            fill="currentColor"
          />
        ))}
      </svg>

      <span className="cp6-boarding-footnote">
        Ton justificatif est géré directement par {morLabel} et synchronisé dans ton Hub Voyage.
      </span>

      <div className="cp6-boarding-actions">
        <button
          type="button"
          className="cp6-btn-primary lkdv-carnet-btn-primary"
          onClick={onClose}
        >
          Retour au voyage
        </button>
      </div>
    </div>
  );
}
