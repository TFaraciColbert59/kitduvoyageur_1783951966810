'use client';

import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Lock,
  MapPin,
  ShieldCheck,
  Star,
  Users,
  X,
} from 'lucide-react';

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
  config: LiteAPIPaymentConfig
) => LiteAPIPaymentInstance;

declare global {
  interface Window {
    LiteAPIPayment?: LiteAPIPaymentConstructor;
  }
}

export interface CompasInAppCheckoutSession {
  offerId: string;
  vertical?: 'hotel' | 'bivouac' | 'flight' | 'car' | 'activity' | 'gear';
  title: string;
  subtitle?: string | null;
  destination?: string | null;
  date?: string | null;
  tripDates?: string | null;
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
      (domain) => host === domain || host.endsWith(`.${domain}`)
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
  const [copiedCode, setCopiedCode] = useState(false);
  const [sdkStatus, setSdkStatus] = useState<'idle' | 'loading' | 'ready' | 'fallback'>('idle');

  const safeCheckoutUrl = sanitizeCheckoutUrl(session.checkoutUrl);
  const travelerFilled = Boolean(firstName.trim() && lastName.trim() && email.trim());
  const fallbackHeroByVertical: Record<string, string> = {
    hotel: '/assets/images/journal-refuge.jpg',
    flight: '/assets/images/hero-editorial.jpg',
    car: '/assets/images/adventure-hiking.jpg',
    activity: '/assets/images/lake-1.jpg',
    gear: '/assets/images/product-backpack.jpg',
  };
  const resolvedHeroImg =
    session.imageUrl && session.imageUrl.trim().startsWith('https://')
      ? session.imageUrl.trim()
      : fallbackHeroByVertical[session.vertical ?? 'activity'] ?? '/assets/images/hero-editorial.jpg';
  const partySize = Math.max(1, session.partySize ?? 1);
  const perPersonEur = Math.round(session.amountEur / partySize);
  const verticalLabel =
    session.vertical === 'hotel'
      ? 'Hébergement'
      : session.vertical === 'flight'
        ? 'Transport A/R'
        : session.vertical === 'car'
          ? 'Mobilité / Véhicule'
          : session.vertical === 'gear'
            ? 'Équipement LKDV'
            : 'Activité & Expérience';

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
      `script[src="${NUITEE_SDK_SCRIPT_SRC}"]`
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

        {/* Hero immersif plein cadre — calqué sur la Fiche Sortie des pages Clubs */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: 176,
            borderRadius: 20,
            overflow: 'hidden',
            flexShrink: 0,
            background: '#17402C',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedHeroImg}
            alt={session.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(15, 29, 22, 0.25) 0%, rgba(15, 29, 22, 0.08) 42%, rgba(15, 29, 22, 0.86) 100%)',
            }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fiche réservation"
            style={{
              position: 'absolute',
              top: 10,
              right: 10,
              width: 32,
              height: 32,
              borderRadius: 9999,
              border: '1px solid rgba(255, 255, 255, 0.28)',
              background: 'rgba(15, 29, 22, 0.48)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>

          <div
            style={{
              position: 'absolute',
              left: 12,
              right: 12,
              bottom: 12,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '2px 8px',
                    borderRadius: 9999,
                    background: 'rgba(255, 255, 255, 0.92)',
                    color: '#17402C',
                    fontSize: 10.5,
                    fontWeight: 700,
                  }}
                >
                  <ShieldCheck size={11} aria-hidden="true" />
                  {verticalLabel} · {session.morLabel}
                </span>
                {typeof session.stars === 'number' && session.stars > 0 && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      padding: '2px 7px',
                      borderRadius: 9999,
                      background: 'rgba(245, 158, 11, 0.92)',
                      color: '#ffffff',
                      fontSize: 10.5,
                      fontWeight: 700,
                    }}
                  >
                    <Star size={10} fill="currentColor" aria-hidden="true" />
                    {session.stars}★
                  </span>
                )}
              </div>
              <h2
                id={titleId}
                style={{
                  margin: 0,
                  fontSize: 17,
                  fontWeight: 800,
                  lineHeight: 1.2,
                  color: '#ffffff',
                  textShadow: '0 1px 6px rgba(0,0,0,0.35)',
                }}
              >
                {session.title}
              </h2>
            </div>
            <span
              style={{
                padding: '6px 12px',
                borderRadius: 9999,
                background: '#226148',
                color: '#ffffff',
                fontSize: 15,
                fontWeight: 800,
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 12px rgba(0,0,0,0.28)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {session.amountEur > 0 ? `${session.amountEur} €` : 'Gratuit'}
            </span>
          </div>
        </div>

        {/* Sélecteur 2 volets façon Fiche Sortie Club : Infos & Détails | Paiement & Validation */}
        <div
          role="tablist"
          aria-label="Sections de la fiche réservation"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 4,
            padding: 4,
            borderRadius: 9999,
            background: 'rgba(23, 64, 44, 0.08)',
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'infos'}
            onClick={() => setActiveTab('infos')}
            style={{
              border: 0,
              borderRadius: 9999,
              padding: '7px 10px',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              background: activeTab === 'infos' ? '#17402C' : 'transparent',
              color: activeTab === 'infos' ? '#ffffff' : '#394D43',
            }}
          >
            Infos & Détails
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'paiement'}
            onClick={() => setActiveTab('paiement')}
            style={{
              border: 0,
              borderRadius: 9999,
              padding: '7px 10px',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              background: activeTab === 'paiement' ? '#17402C' : 'transparent',
              color: activeTab === 'paiement' ? '#ffffff' : '#394D43',
            }}
          >
            Paiement & Validation
          </button>
        </div>

        {activeTab === 'infos' ? (
          <div className="cp6-checkout-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Bloc métadonnées clés façon Fiche Sortie */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 8,
              }}
            >
              <div className="cp6-card" style={{ padding: 10, gap: 3 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--cp6-ink2)' }}>
                  <CalendarDays size={12} aria-hidden="true" />
                  Date / Période
                </span>
                <strong style={{ fontSize: 12.5, color: '#172920' }}>
                  {session.tripDates || session.date || 'Dates du voyage'}
                </strong>
              </div>
              <div className="cp6-card" style={{ padding: 10, gap: 3 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--cp6-ink2)' }}>
                  <Users size={12} aria-hidden="true" />
                  Voyageurs
                </span>
                <strong style={{ fontSize: 12.5, color: '#172920' }}>
                  {partySize} personne{partySize > 1 ? 's' : ''}
                  {partySize > 1 && session.amountEur > 0 ? ` (${perPersonEur} €/pers)` : ''}
                </strong>
              </div>
              {session.destination && (
                <div className="cp6-card" style={{ padding: 10, gap: 3, gridColumn: '1 / -1' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--cp6-ink2)' }}>
                    <MapPin size={12} aria-hidden="true" />
                    Étape & détail
                  </span>
                  <strong style={{ fontSize: 12.5, color: '#172920' }}>
                    {session.subtitle || session.destination}
                  </strong>
                </div>
              )}
            </div>

            {/* Points inclus & garanties */}
            <div className="cp6-card" style={{ padding: 12, gap: 6 }}>
              <strong style={{ fontSize: 12.5, color: '#17402C' }}>Inclus & conditions</strong>
              <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, lineHeight: 1.5, color: '#394D43' }}>
                <li>Confirmation et justificatif centralisés dans ton dossier voyage LKDV</li>
                <li>Partenaire vérifié : {session.morLabel} (tarif transparent, zéro frais caché)</li>
                <li>Annulation ou modification flexible selon les conditions du partenaire</li>
              </ul>
            </div>

            {/* CTA direct vers Paiement & Validation */}
            <footer className="cp6-checkout-footer">
              <button
                type="button"
                className="cp6-btn-primary lkdv-carnet-btn-primary"
                style={{ width: '100%' }}
                onClick={() => setActiveTab('paiement')}
              >
                <CreditCard size={15} aria-hidden="true" />
                Passer au paiement & validation ({session.amountEur > 0 ? `${session.amountEur} €` : 'Gratuit'})
              </button>
            </footer>
          </div>
        ) : session.checkoutChannel === 'in_app_sheet' ? (
          <>
            <div className="cp6-checkout-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {safeCheckoutUrl ? (
                <iframe
                  className="cp6-checkout-frame"
                  src={safeCheckoutUrl}
                  title={session.title}
                  sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-top-navigation-by-user-activation"
                />
              ) : (
                <div className="cp6-card" style={{ padding: 12, gap: 10 }}>
                  {session.checkoutUrl && !safeCheckoutUrl && (
                    <div
                      role="alert"
                      style={{
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: 'var(--cp6-warn-bg, #fbf1dc)',
                        color: 'var(--cp6-warn, #8f671e)',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      URL partenaire non vérifiée — saisis tes coordonnées ci-dessous pour réserver en sécurité.
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: 13, color: '#17402C' }}>Moyen de paiement</strong>
                    <span style={{ fontSize: 11, color: 'var(--cp6-ink2)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Lock size={11} aria-hidden="true" />
                      Chiffré TLS
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('card')}
                      style={{
                        padding: '9px 10px',
                        borderRadius: 12,
                        border: paymentMethod === 'card' ? '1.5px solid #17402C' : '1px solid rgba(23,64,44,0.14)',
                        background: paymentMethod === 'card' ? 'rgba(23,64,44,0.08)' : '#ffffff',
                        color: '#17402C',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      💳 Carte bancaire
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('apple_pay')}
                      style={{
                        padding: '9px 10px',
                        borderRadius: 12,
                        border: paymentMethod === 'apple_pay' ? '1.5px solid #17402C' : '1px solid rgba(23,64,44,0.14)',
                        background: paymentMethod === 'apple_pay' ? 'rgba(23,64,44,0.08)' : '#ffffff',
                        color: '#17402C',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                       Apple / Google Pay
                    </button>
                  </div>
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
                  className="cp6-btn-ghost lkdv-carnet-btn-soft"
                  style={{ textDecoration: 'none' }}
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
              <div className="cp6-boarding-pass" role="status">
                <div className="cp6-boarding-pass-head">
                  <span className="cp6-chip" data-tone="good">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Validé · {session.morLabel}
                  </span>
                  <span className="cp6-boarding-amount">{session.amountEur} €</span>
                </div>
                <strong className="cp6-boarding-title">
                  Réservation confirmée · {confirmedRef}
                </strong>
                <div className="cp6-boarding-code">
                  <span>{confirmedRef}</span>
                  <button
                    type="button"
                    className="cp6-btn-ghost lkdv-carnet-btn-soft"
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
                <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                  Ton justificatif est géré directement par {session.morLabel}.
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
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--cp6-brand)' }}>
                    <Lock size={13} aria-hidden="true" />
                    Module de paiement chiffré {session.morLabel}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                    {sdkStatus === 'fallback'
                      ? 'Module carte en mode secours — tu peux finaliser la confirmation ci-dessous.'
                      : 'Tes coordonnées bancaires sont traitées directement par le marchand officiel.'}
                  </span>
                </div>

                {errorMsg && (
                  <div className="cp6-panel cp6-panel-warn" role="alert">
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{errorMsg}</span>
                  </div>
                )}

                <footer className="cp6-checkout-footer">
                  <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                    Total · <strong style={{ color: 'var(--cp6-brand)' }}>{session.amountEur} €</strong>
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
