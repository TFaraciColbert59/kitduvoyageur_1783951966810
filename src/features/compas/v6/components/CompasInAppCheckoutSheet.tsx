'use client';

import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, CheckCircle2, Copy, ExternalLink, Lock, ShieldCheck, Star } from 'lucide-react';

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
  title: string;
  amountEur: number;
  currency: string;
  provider: string;
  morLabel: string;
  checkoutChannel: 'nuitee_sdk' | 'in_app_sheet';
  checkoutUrl: string | null;
  imageUrl?: string | null;
  stars?: number | null;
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

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [sdkStatus, setSdkStatus] = useState<'idle' | 'loading' | 'ready' | 'fallback'>('idle');

  const safeCheckoutUrl = sanitizeCheckoutUrl(session.checkoutUrl);
  const travelerFilled = Boolean(firstName.trim() && lastName.trim() && email.trim());
  const safeImageUrl =
    session.imageUrl && session.imageUrl.trim().startsWith('https://')
      ? session.imageUrl.trim()
      : null;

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

        <header className="cp6-checkout-header">
          {safeImageUrl && (
            <div className="cp6-checkout-thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={safeImageUrl} alt={session.title} />
            </div>
          )}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span className="cp6-chip" data-tone="good">
                <ShieldCheck size={13} aria-hidden="true" />
                Paiement sécurisé · {session.morLabel}
              </span>
              {typeof session.stars === 'number' && session.stars > 0 && (
                <span className="cp6-checkout-stars">
                  <Star size={11} fill="currentColor" aria-hidden="true" />
                  {session.stars}★
                </span>
              )}
            </div>
            <h2 id={titleId} className="cp6-checkout-title">
              {session.title}
            </h2>
          </div>
          <span className="cp6-checkout-price">{session.amountEur} €</span>
        </header>

        {session.checkoutChannel === 'in_app_sheet' ? (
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
                <div className="cp6-panel cp6-panel-warn">
                  <span style={{ fontSize: 13, fontWeight: 600 }}>
                    URL partenaire non vérifiée : paiement intégré bloqué par sécurité.
                  </span>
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
                onClick={() => onBooked(session.offerId)}
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                J’ai terminé ma réservation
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
