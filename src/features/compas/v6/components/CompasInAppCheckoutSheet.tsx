'use client';

import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Tent,
} from 'lucide-react';
import {
  RESERVATION_VERTICAL_THEMES,
  detectTransportSubMode,
  inferReservationVertical,
  type ReservationVertical,
} from '@/features/booking/ui/reservationVisuals';
import {
  ReservationVerticalIcon,
  ReservationVerticalView,
} from './reservation-sheets/ReservationVerticalView';
import { ReservationConfirmedPass } from './reservation-sheets/ReservationConfirmedPass';

interface LiteAPIPaymentConfig {
  publicKey: 'sandbox' | 'live';
  secretKey: string;
  targetElement: string;
  returnUrl: string;
  appearance?: Record<string, unknown>;
}

interface LiteAPIPaymentInstance {
  handlePayment?: () => void;
}

type LiteAPIPaymentConstructor = new (
  config: LiteAPIPaymentConfig,
) => LiteAPIPaymentInstance;

declare global {
  interface Window {
    LiteAPIPayment?: LiteAPIPaymentConstructor;
  }
}

export interface CompasInAppCheckoutSession {
  offerId: string;
  vertical?: ReservationVertical;
  title: string;
  subtitle?: string | null;
  origin?: string | null;
  destination?: string | null;
  date?: string | null;
  tripDates?: string | null;
  durationDays?: number | null;
  dayNumber?: number | null;
  partySize?: number;
  amountEur: number;
  currency: string;
  provider: string;
  morLabel: string;
  checkoutChannel: 'nuitee_sdk' | 'in_app_sheet';
  checkoutUrl: string | null;
  imageUrl?: string | null;
  stars?: number | null;
  rating?: number | null;
  provenanceBadge?: string | null;
  paymentSdk?: {
    provider: 'nuitee';
    prebookId: string;
    secretKey: string;
    transactionId: string;
    environment: 'sandbox' | 'live';
    amount: number;
    currency: string;
  } | null;
}

const ALLOWLISTED_IFRAME_HOSTS = [
  'routestack.ai',
  'stripe.com',
  'viator.com',
  'nuitee.com',
  'liteapi.travel',
] as const;

const NUITEE_SDK_SCRIPT_SRC = 'https://payment-wrapper.liteapi.travel/dist/liteAPIPayment.js';

function sanitizeCheckoutUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    const allowed = ALLOWLISTED_IFRAME_HOSTS.some(
      (domain) => host === domain || host.endsWith(`.${domain}`),
    );
    return allowed ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function CompasInAppCheckoutSheet({
  session,
  onClose,
  onBooked,
}: {
  session: CompasInAppCheckoutSession;
  onClose: () => void;
  onBooked: (offerId: string, confirmationRef?: string | null) => void;
}) {
  const titleId = useId();
  const firstNameId = useId();
  const lastNameId = useId();
  const emailId = useId();

  const [activeTab, setActiveTab] = useState<'infos' | 'paiement'>('infos');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'apple_pay'>('card');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);
  const [sdkStatus, setSdkStatus] = useState<'idle' | 'loading' | 'ready' | 'fallback'>('idle');
  const [heroFailed, setHeroFailed] = useState(false);

  const vertical = inferReservationVertical({
    vertical: session.vertical,
    title: session.title,
    subtitle: session.subtitle,
  });
  const theme = RESERVATION_VERTICAL_THEMES[vertical];
  const transportMode =
    vertical === 'flight'
      ? detectTransportSubMode(session.title, session.subtitle)
      : undefined;

  const safeCheckoutUrl = sanitizeCheckoutUrl(session.checkoutUrl);
  const travelerFilled = Boolean(firstName.trim() && lastName.trim() && email.trim());
  const resolvedHeroImg =
    !heroFailed && session.imageUrl && session.imageUrl.trim().startsWith('https://')
      ? session.imageUrl.trim()
      : theme.fallbackHero;
  const partySize = Math.max(1, session.partySize ?? 1);
  const isFreeBivouac = vertical === 'bivouac' && session.amountEur <= 0;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.classList.add('lkdv-dialog-open');
    return () => {
      document.body.classList.remove('lkdv-dialog-open');
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const sdkConfig = session.paymentSdk;
    if (session.checkoutChannel !== 'nuitee_sdk' || !sdkConfig) return;
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    let cancelled = false;

    const mountSdk = () => {
      if (cancelled) return;
      const Ctor = window.LiteAPIPayment;
      if (typeof Ctor !== 'function') {
        setSdkStatus('fallback');
        return;
      }
      try {
        const instance = new Ctor({
          publicKey: sdkConfig.environment,
          secretKey: sdkConfig.secretKey,
          targetElement: '#nuitee-payment-sdk-mount',
          returnUrl: window.location.href,
        });
        instance.handlePayment?.();
        setSdkStatus('ready');
      } catch {
        setSdkStatus('fallback');
      }
    };

    const handleError = () => {
      if (!cancelled) setSdkStatus('fallback');
    };

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${NUITEE_SDK_SCRIPT_SRC}"]`,
    );
    if (existing) {
      if (typeof window.LiteAPIPayment === 'function') {
        mountSdk();
        return () => {
          cancelled = true;
        };
      }
      setSdkStatus('loading');
      existing.addEventListener('load', mountSdk);
      existing.addEventListener('error', handleError);
      return () => {
        cancelled = true;
        existing.removeEventListener('load', mountSdk);
        existing.removeEventListener('error', handleError);
      };
    }

    setSdkStatus('loading');
    try {
      const script = document.createElement('script');
      script.src = NUITEE_SDK_SCRIPT_SRC;
      script.async = true;
      script.addEventListener('load', mountSdk);
      script.addEventListener('error', handleError);
      document.head.appendChild(script);
      return () => {
        cancelled = true;
        script.removeEventListener('load', mountSdk);
        script.removeEventListener('error', handleError);
      };
    } catch {
      setSdkStatus('fallback');
      return () => {
        cancelled = true;
      };
    }
  }, [session.checkoutChannel, session.paymentSdk]);

  const handleConfirmNuitee = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!session.paymentSdk) {
      setErrorMsg('Session Nuitée Connect incomplète.');
      return;
    }
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanEmail = email.trim();
    if (!cleanFirst || !cleanLast || !cleanEmail) {
      setErrorMsg('Renseigne ton prénom, ton nom et ton email pour confirmer.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/compas/checkout/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prebookId: session.paymentSdk.prebookId,
          transactionId: session.paymentSdk.transactionId,
          firstName: cleanFirst,
          lastName: cleanLast,
          email: cleanEmail,
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        bookingId?: string;
        hotelConfirmationCode?: string | null;
        error?: string;
      };
      if (!res.ok || !json.success) {
        setErrorMsg(json.error ?? 'Impossible de confirmer la réservation.');
        return;
      }
      const ref = json.hotelConfirmationCode ?? json.bookingId ?? 'Confirmé';
      setConfirmedRef(ref);
      onBooked(session.offerId, ref);
    } catch {
      setErrorMsg('Erreur réseau lors de la confirmation.');
    } finally {
      setSubmitting(false);
    }
  };

  const sheetNode = (
    <div className="cp6-root cp6-checkout-portal">
      <div
        className="cp6-checkout-scrim"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          className="cp6-checkout-sheet lkdv-club-carnet-drawer lkdv-carnet-drawer"
          data-vertical={vertical}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          {/* Poignée centrale Bible Design — zéro croix × */}
          <button
            type="button"
            className="lkdv-mgrab cp6-sheet-handle"
            aria-label="Fermer le paiement"
            onClick={onClose}
          >
            <span aria-hidden="true" />
          </button>

          {/* Hero immersif Liquid Glass calibré par verticale */}
          <div className="cp6-resa-hero-wrap">
            <div className="cp6-resa-hero" data-vertical={vertical}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolvedHeroImg}
                alt={session.title}
                className="cp6-resa-hero-img"
                onError={() => {
                  if (!heroFailed) setHeroFailed(true);
                }}
              />
              <div aria-hidden="true" className="cp6-resa-hero-scrim" />

              <div className="cp6-resa-hero-top">
                <span className="cp6-resa-hero-pill" data-vertical={vertical}>
                  <ReservationVerticalIcon
                    vertical={vertical}
                    transportMode={transportMode}
                    size={12}
                  />
                  <span>
                    {theme.label} · {session.morLabel}
                  </span>
                </span>

                <div className="cp6-resa-hero-badges">
                  {session.provenanceBadge && (
                    <span className="cp6-resa-hero-spark">
                      <Sparkles size={10} aria-hidden="true" />
                      {session.provenanceBadge}
                    </span>
                  )}
                  {typeof session.stars === 'number' && session.stars > 0 && (
                    <span className="cp6-resa-hero-star">
                      <Star size={10} fill="currentColor" aria-hidden="true" />
                      {session.stars}★
                    </span>
                  )}
                  {typeof session.rating === 'number' && session.rating > 0 && (
                    <span className="cp6-resa-hero-rating">
                      {session.rating.toFixed(1).replace('.', ',')}/10
                    </span>
                  )}
                </div>
              </div>

              <div className="cp6-resa-hero-bottom">
                <div className="cp6-resa-hero-copy">
                  <span className="cp6-resa-hero-eyebrow">{theme.sheetKind}</span>
                  <h2 id={titleId} className="cp6-resa-hero-title">
                    {session.title}
                  </h2>
                </div>
                <span className="cp6-resa-price-pill" data-free={session.amountEur <= 0 ? 'true' : undefined}>
                  {session.amountEur > 0 ? `${session.amountEur} €` : 'Gratuit'}
                </span>
              </div>
            </div>
          </div>

          {/* Sélecteur 2 volets Liquid Glass (44px tap target) */}
          <div className="cp6-resa-tabs-wrap">
            <div
              role="tablist"
              aria-label="Sections de la fiche réservation"
              className="cp6-resa-tabs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'infos'}
                className="cp6-resa-tab"
                onClick={() => setActiveTab('infos')}
              >
                Infos & Détails
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'paiement'}
                className="cp6-resa-tab"
                onClick={() => setActiveTab('paiement')}
              >
                {isFreeBivouac ? 'Validation terrain' : 'Paiement & Validation'}
              </button>
            </div>
          </div>

          {activeTab === 'infos' ? (
            <>
              <div className="cp6-checkout-body">
                <ReservationVerticalView
                  data={{
                    vertical,
                    title: session.title,
                    subtitle: session.subtitle,
                    origin: session.origin,
                    destination: session.destination,
                    date: session.date,
                    tripDates: session.tripDates,
                    durationDays: session.durationDays,
                    dayNumber: session.dayNumber,
                    partySize,
                    amountEur: session.amountEur,
                    morLabel: session.morLabel,
                    stars: session.stars,
                    rating: session.rating,
                    provenanceBadge: session.provenanceBadge,
                  }}
                />
              </div>

              <footer className="cp6-checkout-footer">
                <button
                  type="button"
                  className="cp6-btn-primary lkdv-carnet-btn-primary cp6-resa-full-btn"
                  onClick={() => setActiveTab('paiement')}
                >
                  {isFreeBivouac ? (
                    <Tent size={15} aria-hidden="true" />
                  ) : (
                    <CreditCard size={15} aria-hidden="true" />
                  )}
                  {isFreeBivouac
                    ? 'Passer au paiement & validation (Gratuit · 0 €)'
                    : `Passer au paiement & validation (${session.amountEur > 0 ? `${session.amountEur} €` : 'Gratuit'})`}
                </button>
              </footer>
            </>
          ) : session.checkoutChannel === 'in_app_sheet' ? (
            <>
              <div className="cp6-checkout-body">
                {safeCheckoutUrl ? (
                  <iframe
                    className="cp6-checkout-frame"
                    src={safeCheckoutUrl}
                    title={session.title}
                    sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-top-navigation-by-user-activation"
                  />
                ) : (
                  <div className="cp6-resa-pay-card">
                    {session.checkoutUrl && !safeCheckoutUrl && (
                      <div role="alert" className="cp6-resa-alert">
                        URL partenaire non vérifiée — saisis tes coordonnées ci-dessous pour réserver en sécurité.
                      </div>
                    )}

                    {isFreeBivouac ? (
                      <div className="cp6-resa-bivouac-confirm-intro">
                        <span className="cp6-resa-kind-pill" data-vertical="bivouac">
                          <ShieldCheck size={12} aria-hidden="true" />
                          Spot gratuit · 0 €
                        </span>
                        <p>
                          Aucune carte bancaire requise. Ajoute tes coordonnées si tu veux recevoir le récapitulatif terrain par email, puis valide pour épingler ce spot à ton voyage.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="cp6-resa-pay-head">
                          <strong>Moyen de paiement</strong>
                          <span className="cp6-resa-tls-pill">
                            <Lock size={11} aria-hidden="true" />
                            Chiffré TLS
                          </span>
                        </div>
                        <div className="cp6-resa-pay-methods" role="group" aria-label="Choix du moyen de paiement">
                          <button
                            type="button"
                            className="cp6-resa-pay-method"
                            aria-pressed={paymentMethod === 'card'}
                            onClick={() => setPaymentMethod('card')}
                          >
                            <CreditCard size={15} aria-hidden="true" />
                            <span>Carte bancaire</span>
                          </button>
                          <button
                            type="button"
                            className="cp6-resa-pay-method"
                            aria-pressed={paymentMethod === 'apple_pay'}
                            onClick={() => setPaymentMethod('apple_pay')}
                          >
                            <Smartphone size={15} aria-hidden="true" />
                            <span>Apple / Google Pay</span>
                          </button>
                        </div>
                      </>
                    )}

                    <div className="cp6-field-grid">
                      <div className="cp6-field">
                        <label htmlFor={firstNameId}>Prénom</label>
                        <input
                          id={firstNameId}
                          type="text"
                          autoComplete="given-name"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="Camille"
                        />
                      </div>
                      <div className="cp6-field">
                        <label htmlFor={lastNameId}>Nom</label>
                        <input
                          id={lastNameId}
                          type="text"
                          autoComplete="family-name"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Dupont"
                        />
                      </div>
                    </div>
                    <div className="cp6-field">
                      <label htmlFor={emailId}>Email de confirmation</label>
                      <input
                        id={emailId}
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="camille@exemple.fr"
                      />
                    </div>
                  </div>
                )}
              </div>

              <footer className="cp6-checkout-footer">
                {safeCheckoutUrl && (
                  <a
                    href={safeCheckoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cp6-btn-ghost lkdv-carnet-btn-soft cp6-resa-ext-link"
                  >
                    <ExternalLink size={14} aria-hidden="true" />
                    Ouvrir en plein écran
                  </a>
                )}
                <button
                  type="button"
                  className="cp6-btn-primary lkdv-carnet-btn-primary"
                  onClick={() => {
                    const ref = `LKDV-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
                    onBooked(session.offerId, ref);
                  }}
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                  Valider & confirmer ({session.amountEur > 0 ? `${session.amountEur} €` : 'Gratuit'})
                </button>
              </footer>
            </>
          ) : (
            <form className="cp6-checkout-body" onSubmit={(e) => void handleConfirmNuitee(e)}>
              {confirmedRef ? (
                <ReservationConfirmedPass
                  vertical={vertical}
                  title={session.title}
                  morLabel={session.morLabel}
                  amountEur={session.amountEur}
                  date={session.date}
                  partySize={partySize}
                  confirmedRef={confirmedRef}
                  onClose={onClose}
                />
              ) : (
                <>
                  <div className="cp6-checkout-steps" aria-label="Étapes du paiement">
                    <span className="cp6-checkout-step" data-state={travelerFilled ? 'done' : 'active'}>
                      1. Voyageur
                    </span>
                    <span className="cp6-checkout-step-sep" aria-hidden="true">→</span>
                    <span
                      className="cp6-checkout-step"
                      data-state={travelerFilled || sdkStatus === 'ready' ? 'active' : 'pending'}
                    >
                      2. Carte chiffrée
                    </span>
                  </div>

                  <div className="cp6-field-grid">
                    <div className="cp6-field">
                      <label htmlFor={firstNameId}>Prénom</label>
                      <input
                        id={firstNameId}
                        type="text"
                        required
                        autoComplete="given-name"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Camille"
                      />
                    </div>
                    <div className="cp6-field">
                      <label htmlFor={lastNameId}>Nom</label>
                      <input
                        id={lastNameId}
                        type="text"
                        required
                        autoComplete="family-name"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Laurent"
                      />
                    </div>
                  </div>

                  <div className="cp6-field">
                    <label htmlFor={emailId}>Email</label>
                    <input
                      id={emailId}
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="camille@exemple.fr"
                    />
                  </div>

                  <div
                    id="nuitee-payment-sdk-mount"
                    className="cp6-nuitee-sdk-box"
                    data-env={session.paymentSdk?.environment ?? 'sandbox'}
                    data-sdk-status={sdkStatus}
                  >
                    <span className="cp6-resa-sdk-title">
                      <Lock size={13} aria-hidden="true" />
                      Module de paiement chiffré {session.morLabel}
                    </span>
                    <span className="cp6-resa-sdk-sub">
                      {sdkStatus === 'fallback'
                        ? 'Module carte en mode secours — tu peux finaliser la confirmation ci-dessous.'
                        : 'Tes coordonnées bancaires sont traitées directement par le marchand officiel.'}
                    </span>
                  </div>

                  {errorMsg && (
                    <div className="cp6-panel cp6-panel-warn" role="alert">
                      <span className="cp6-resa-error-text">{errorMsg}</span>
                    </div>
                  )}

                  <footer className="cp6-checkout-footer">
                    <span className="cp6-resa-footer-total">
                      Total · <strong>{session.amountEur} €</strong>
                    </span>
                    <button
                      type="submit"
                      className="cp6-btn-primary lkdv-carnet-btn-primary"
                      disabled={submitting}
                    >
                      <Lock size={14} aria-hidden="true" />
                      {submitting ? 'Confirmation…' : 'Confirmer la réservation'}
                    </button>
                  </footer>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(sheetNode, document.body) : sheetNode;
}
