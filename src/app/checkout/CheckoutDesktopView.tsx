'use client';

import React from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Icon from '@/components/ui/AppIcon';
import { Button, Card } from '@/components/ui';
import type { CartItem } from '@/lib/cart';

export type CheckoutStep = 'livraison' | 'paiement' | 'confirmation';
export type CheckoutPaymentMethod = 'card' | 'paypal' | 'apple_pay' | 'google_pay' | 'virement';

export interface CheckoutShippingState {
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  adresse: string;
  complement: string;
  codePostal: string;
  ville: string;
  pays: string;
}

export interface CheckoutPaymentOption {
  id: CheckoutPaymentMethod;
  label: string;
  icon: string;
  desc: string;
  badge?: string;
  disabled: boolean;
  note?: string;
}

export interface CheckoutDesktopViewProps {
  step: CheckoutStep;
  items: CartItem[];
  shipping: CheckoutShippingState;
  setShipping: React.Dispatch<React.SetStateAction<CheckoutShippingState>>;
  errors: Record<string, string>;
  shippingOption: string;
  setShippingOption: (value: string) => void;
  paymentMethod: CheckoutPaymentMethod;
  setPaymentMethod: (value: CheckoutPaymentMethod) => void;
  paymentMethods: CheckoutPaymentOption[];
  error: string | null;
  processing: boolean;
  orderNumber: string;
  totalPriceEur: number;
  shippingEur: number;
  grandTotal: number;
  formatPriceEur: (val: number) => string;
  onShippingSubmit: (e: React.FormEvent) => void;
  onStripeCheckout: () => Promise<void>;
}

const FIELD_CLASS =
  'w-full rounded-[var(--lkv-radius-md)] border border-[color:var(--lkv-border)] bg-[color:var(--lkv-field-bg)] px-[var(--space-3)] py-[var(--space-2)] text-[length:var(--lkv-text-caption)] text-[color:var(--lkv-text-primary)] placeholder:text-[color:var(--lkv-text-muted)] focus:outline-none focus:ring-2 focus:ring-[color:var(--lkv-focus-ring)]';

const LABEL_CLASS =
  'mb-[var(--space-2)] block text-[length:var(--lkv-text-caption-2)] font-semibold uppercase tracking-[var(--tracking-wide)] text-[color:var(--lkv-text-muted)]';

export default function CheckoutDesktopView({
  step,
  items,
  shipping,
  setShipping,
  errors,
  shippingOption,
  setShippingOption,
  paymentMethod,
  setPaymentMethod,
  paymentMethods,
  error,
  processing,
  orderNumber,
  totalPriceEur,
  shippingEur,
  grandTotal,
  formatPriceEur,
  onShippingSubmit,
  onStripeCheckout,
}: CheckoutDesktopViewProps) {
  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-transparent">
      <Header />

      <div className="min-h-0 w-full flex-1 overflow-y-auto pb-6 pt-24">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          {step !== 'confirmation' && (
            <h1 className="mb-[var(--space-8)] font-display text-[length:var(--lkv-text-title-lg)] font-extrabold text-[color:var(--lkv-text-primary)]">
              Presque <em className="font-normal italic text-[color:var(--lkv-secondary-ink)]">parti.</em>
            </h1>
          )}

          <div className="grid grid-cols-1 gap-[var(--space-6)] lg:grid-cols-12">
            <div className="lg:col-span-7 xl:col-span-8">
              {step !== 'confirmation' ? (
                <div className="space-y-[var(--space-6)]">
                  <Card className={`p-[var(--space-8)] transition-opacity ${step !== 'livraison' ? 'pointer-events-none opacity-50' : ''}`}>
                    <div className="mb-[var(--space-6)] flex items-center justify-between">
                      <h2 className="flex items-center gap-[var(--space-3)] font-display text-[length:var(--lkv-text-headline)] font-bold text-[color:var(--lkv-text-primary)]">
                        <span className="font-normal italic text-[color:var(--lkv-text-secondary)]">01</span> Vos coordonnées
                      </h2>
                      <Button variant="secondary" size="sm">Se connecter</Button>
                    </div>

                    <div className="space-y-[var(--space-4)]">
                      <div>
                        <label htmlFor="checkout-email" className={LABEL_CLASS}>Email</label>
                        <input
                          id="checkout-email"
                          type="email"
                          autoComplete="email"
                          value={shipping.email}
                          onChange={(e) => setShipping((prev) => ({ ...prev, email: e.target.value }))}
                          className={`${FIELD_CLASS} ${errors.email ? 'ring-1 ring-[color:var(--lkv-danger)]' : ''}`}
                        />
                      </div>
                      <label className="mt-[var(--space-2)] flex cursor-pointer items-center gap-[var(--space-3)]">
                        <span aria-hidden="true" className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-[color:var(--btn-glass-border)] bg-[color:var(--btn-tint)] text-[color:var(--lkv-text-primary)]">
                          <Icon name="CheckIcon" size={10} />
                        </span>
                        <span className="text-[length:var(--lkv-text-caption)] text-[color:var(--lkv-text-primary)]">
                          Recevoir le journal du Kit — un envoi par saison, refuges et sentiers uniquement.
                        </span>
                      </label>
                    </div>
                  </Card>

                  <Card className={`p-[var(--space-8)] transition-opacity ${step !== 'livraison' ? 'pointer-events-none opacity-50' : ''}`}>
                    <h2 className="mb-[var(--space-6)] flex items-center gap-[var(--space-3)] font-display text-[length:var(--lkv-text-headline)] font-bold text-[color:var(--lkv-text-primary)]">
                      <span className="font-normal italic text-[color:var(--lkv-text-secondary)]">02</span> Livraison
                    </h2>

                    <div className="mb-[var(--space-8)] grid grid-cols-2 gap-[var(--space-4)]">
                      <div>
                        <label htmlFor="checkout-prenom" className={LABEL_CLASS}>Prénom</label>
                        <input
                          id="checkout-prenom"
                          type="text"
                          autoComplete="given-name"
                          value={shipping.prenom}
                          onChange={(e) => setShipping((prev) => ({ ...prev, prenom: e.target.value }))}
                          className={`${FIELD_CLASS} ${errors.prenom ? 'ring-1 ring-[color:var(--lkv-danger)]' : ''}`}
                        />
                      </div>
                      <div>
                        <label htmlFor="checkout-nom" className={LABEL_CLASS}>Nom</label>
                        <input
                          id="checkout-nom"
                          type="text"
                          autoComplete="family-name"
                          value={shipping.nom}
                          onChange={(e) => setShipping((prev) => ({ ...prev, nom: e.target.value }))}
                          className={`${FIELD_CLASS} ${errors.nom ? 'ring-1 ring-[color:var(--lkv-danger)]' : ''}`}
                        />
                      </div>
                      <div className="col-span-2">
                        <label htmlFor="checkout-adresse" className={LABEL_CLASS}>Adresse</label>
                        <input
                          id="checkout-adresse"
                          type="text"
                          autoComplete="street-address"
                          value={shipping.adresse}
                          onChange={(e) => setShipping((prev) => ({ ...prev, adresse: e.target.value }))}
                          className={`${FIELD_CLASS} ${errors.adresse ? 'ring-1 ring-[color:var(--lkv-danger)]' : ''}`}
                        />
                      </div>
                      <div className="col-span-2">
                        <label htmlFor="checkout-complement" className={LABEL_CLASS}>Complément (Optionnel)</label>
                        <input
                          id="checkout-complement"
                          type="text"
                          autoComplete="address-line2"
                          value={shipping.complement}
                          onChange={(e) => setShipping((prev) => ({ ...prev, complement: e.target.value }))}
                          placeholder="Bâtiment - étage - digicode"
                          className={FIELD_CLASS}
                        />
                      </div>
                      <div>
                        <label htmlFor="checkout-code-postal" className={LABEL_CLASS}>Code postal</label>
                        <input
                          id="checkout-code-postal"
                          type="text"
                          autoComplete="postal-code"
                          inputMode="numeric"
                          value={shipping.codePostal}
                          onChange={(e) => setShipping((prev) => ({ ...prev, codePostal: e.target.value }))}
                          className={`${FIELD_CLASS} ${errors.codePostal ? 'ring-1 ring-[color:var(--lkv-danger)]' : ''}`}
                        />
                      </div>
                      <div>
                        <label htmlFor="checkout-ville" className={LABEL_CLASS}>Ville</label>
                        <input
                          id="checkout-ville"
                          type="text"
                          autoComplete="address-level2"
                          value={shipping.ville}
                          onChange={(e) => setShipping((prev) => ({ ...prev, ville: e.target.value }))}
                          className={`${FIELD_CLASS} ${errors.ville ? 'ring-1 ring-[color:var(--lkv-danger)]' : ''}`}
                        />
                      </div>
                      <div>
                        <label htmlFor="checkout-pays" className={LABEL_CLASS}>Pays</label>
                        <select
                          id="checkout-pays"
                          autoComplete="country"
                          value={shipping.pays}
                          onChange={(e) => setShipping((prev) => ({ ...prev, pays: e.target.value }))}
                          className={`${FIELD_CLASS} appearance-none`}
                        >
                          <option>France</option>
                          <option>Belgique</option>
                          <option>Suisse</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="checkout-telephone" className={LABEL_CLASS}>Téléphone</label>
                        <input
                          id="checkout-telephone"
                          type="tel"
                          autoComplete="tel"
                          value={shipping.telephone}
                          onChange={(e) => setShipping((prev) => ({ ...prev, telephone: e.target.value }))}
                          placeholder="+33 6 12 34 56 78"
                          className={FIELD_CLASS}
                        />
                      </div>
                    </div>

                    <div>
                      <span className={`${LABEL_CLASS} mb-[var(--space-3)]`}>Mode d&apos;expédition</span>
                      <div className="space-y-[var(--space-3)]">
                        {[
                          { id: 'standard', label: 'Livraison suivie', desc: 'Colis relais ou domicile - 3 à 5 jours ouvrés - CO2 compensé', price: totalPriceEur >= 99 ? 'Offerte' : '5,90 €' },
                          { id: 'express', label: 'Express 48h', desc: 'Livré à domicile en 48 h - sur créneau choisi', price: '14 €' },
                          { id: 'relay', label: 'Retrait en atelier', desc: 'Manosque, Alpes-de-Haute-Provence - disponible dès demain', price: 'Offerte' },
                        ].map((opt) => (
                          <label
                            key={opt.id}
                            onClick={() => setShippingOption(opt.id)}
                            className={`flex cursor-pointer items-center justify-between rounded-[var(--lkv-radius-md)] border bg-[color:var(--glass-bg-medium)] p-[var(--space-4)] transition-colors ${shippingOption === opt.id ? 'border-[color:var(--lkv-secondary)]' : 'border-[color:var(--glass-border)]'}`}
                          >
                            <div className="flex items-center gap-[var(--space-4)]">
                              <span className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border ${shippingOption === opt.id ? 'border-[color:var(--lkv-primary)]' : 'border-[color:var(--lkv-text-secondary)]'}`}>
                                {shippingOption === opt.id && <span className="h-2 w-2 rounded-full bg-[color:var(--lkv-primary)]" />}
                              </span>
                              <div>
                                <p className="text-[length:var(--lkv-text-body-sm)] font-semibold text-[color:var(--lkv-text-primary)]">{opt.label}</p>
                                <p className="mt-0.5 text-[length:var(--lkv-text-caption-2)] text-[color:var(--lkv-text-muted)]">{opt.desc}</p>
                              </div>
                            </div>
                            <span className="font-mono text-[length:var(--lkv-text-body-sm)] font-bold text-[color:var(--lkv-text-primary)]">{opt.price}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {step === 'livraison' && (
                      <Button onClick={onShippingSubmit} variant="primary" size="lg" fullWidth className="mt-[var(--space-8)]">
                        Continuer vers le paiement →
                      </Button>
                    )}
                  </Card>

                  <Card className={`p-[var(--space-8)] transition-opacity ${step !== 'paiement' ? 'pointer-events-none opacity-50' : ''}`}>
                    <h2 className="mb-[var(--space-6)] flex items-center gap-[var(--space-3)] font-display text-[length:var(--lkv-text-headline)] font-bold text-[color:var(--lkv-text-primary)]">
                      <span className="font-normal italic text-[color:var(--lkv-text-secondary)]">03</span> Paiement
                    </h2>

                    {step === 'paiement' && (
                      <>
                        {error && (
                          <div role="alert" className="mb-[var(--space-8)] rounded-[var(--lkv-radius-md)] border border-[color:var(--lkv-danger)] bg-[color:var(--lkv-danger-bg)] p-[var(--space-4)] text-[length:var(--lkv-text-body-sm)] leading-[var(--leading-relaxed)] text-[color:var(--lkv-danger-dark)]">
                            {error}
                          </div>
                        )}
                        <div role="radiogroup" aria-label="Moyen de paiement" className="mb-[var(--space-8)] grid grid-cols-2 gap-[var(--space-2)] sm:grid-cols-4">
                          {paymentMethods.map((method) => {
                            const isSelected = paymentMethod === method.id;
                            return (
                              <button
                                key={method.id}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                disabled={method.disabled}
                                onClick={() => !method.disabled && setPaymentMethod(method.id)}
                                className={`group relative flex h-auto flex-col items-center justify-center gap-[var(--space-1)] rounded-[var(--lkv-radius-md)] border p-[var(--space-3)] text-center transition-all ${
                                  isSelected
                                    ? 'border-[color:var(--glass-rim)] bg-[color:var(--g3-bg)] text-[color:var(--g3-text)] shadow-md'
                                    : method.disabled
                                      ? 'cursor-not-allowed border-[color:var(--glass-border)] bg-[color:var(--glass-bg-subtle)] opacity-40'
                                      : 'border-[color:var(--glass-border)] bg-[color:var(--glass-bg-medium)] text-[color:var(--glass-label)] hover:bg-[color:var(--lkv-hover-surface)]'
                                }`}
                              >
                                <span className="text-[20px]">{method.icon}</span>
                                <span className="font-mono text-[length:var(--lkv-text-caption-2)] font-semibold uppercase tracking-[var(--tracking-caps)]">
                                  {method.label}
                                </span>
                                {method.note && (
                                  <span className="mt-0.5 text-[9px] leading-tight opacity-75">
                                    {method.note}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="space-y-[var(--space-4)]">
                          <div>
                            <label htmlFor="checkout-card-number" className={LABEL_CLASS}>Numéro de carte</label>
                            <input id="checkout-card-number" type="text" autoComplete="cc-number" inputMode="numeric" placeholder="1234 1234 1234 1234" className={`${FIELD_CLASS} font-mono`} />
                          </div>
                          <div className="grid grid-cols-2 gap-[var(--space-4)]">
                            <div>
                              <label htmlFor="checkout-card-exp" className={LABEL_CLASS}>Expiration</label>
                              <input id="checkout-card-exp" type="text" autoComplete="cc-exp" placeholder="MM / AA" className={`${FIELD_CLASS} font-mono`} />
                            </div>
                            <div>
                              <label htmlFor="checkout-card-cvc" className={LABEL_CLASS}>Cryptogramme</label>
                              <input id="checkout-card-cvc" type="text" autoComplete="cc-csc" inputMode="numeric" placeholder="CVC" className={`${FIELD_CLASS} font-mono`} />
                            </div>
                          </div>
                          <div>
                            <label htmlFor="checkout-card-name" className={LABEL_CLASS}>Nom du titulaire</label>
                            <input id="checkout-card-name" type="text" autoComplete="cc-name" placeholder="Comme écrit sur la carte" className={`${FIELD_CLASS} uppercase`} />
                          </div>

                          <label className="mb-[var(--space-6)] mt-[var(--space-4)] flex cursor-pointer items-center gap-[var(--space-3)]">
                            <span aria-hidden="true" className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-[color:var(--btn-glass-border)] bg-[color:var(--btn-tint)] text-[color:var(--lkv-text-primary)]">
                              <Icon name="CheckIcon" size={10} />
                            </span>
                            <span className="text-[length:var(--lkv-text-caption)] text-[color:var(--lkv-text-muted)]">
                              Enregistrer cette carte pour un futur achat (chiffrée par Stripe).
                            </span>
                          </label>
                        </div>

                        <Button
                          onClick={onStripeCheckout}
                          disabled={processing}
                          loading={processing}
                          variant="primary"
                          size="lg"
                          fullWidth
                          icon={<Icon name="LockClosedIcon" size={18} />}
                        >
                          Payer {formatPriceEur(grandTotal)}
                        </Button>
                      </>
                    )}
                  </Card>
                </div>
              ) : (
                <Card className="flex h-full min-h-[420px] flex-col items-center justify-center p-[var(--space-12)] text-center">
                  <div className="mb-[var(--space-6)] flex h-20 w-20 items-center justify-center rounded-full bg-[color:var(--lkv-success-bg)]">
                    <Icon name="CheckIcon" size={32} className="text-[color:var(--lkv-text-primary)]" />
                  </div>
                  <h1 className="mb-[var(--space-4)] font-display text-[length:var(--lkv-text-title-sm)] font-extrabold text-[color:var(--lkv-text-primary)]">
                    {orderNumber ? 'Commande enregistrée — en attente de paiement.' : 'Commande confirmée.'}
                  </h1>
                  <p className="mb-[var(--space-2)] text-[color:var(--lkv-text-muted)]">
                    {orderNumber ? (
                      <>Numéro de commande : <span className="font-mono font-semibold text-[color:var(--lkv-text-primary)]">{orderNumber}</span></>
                    ) : (
                      'Votre numéro de commande vous sera envoyé par email.'
                    )}
                  </p>
                  <p className="mx-auto mb-[var(--space-8)] max-w-sm text-[length:var(--lkv-text-body-sm)] leading-[var(--leading-relaxed)] text-[color:var(--lkv-text-muted)]">
                    {orderNumber
                      ? 'Votre commande sera confirmée dès réception de votre virement. Préparez-vous pour l’aventure.'
                      : 'Merci ! Un email de confirmation vous a été envoyé. Préparez-vous pour l’aventure.'}
                  </p>
                  <Link
                    href="/explorer"
                    className="inline-flex min-h-[var(--control-height-md)] items-center justify-center rounded-full border border-[color:var(--glass-border)] bg-[color:var(--card-tint-strong)] px-[var(--space-6)] text-[length:var(--lkv-text-subheadline)] font-semibold text-[color:var(--card-content)] transition-colors hover:bg-[color:var(--lkv-hover-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lkv-focus-ring)]"
                  >
                    Voir les aventures
                  </Link>
                </Card>
              )}
            </div>

            <div className="lg:col-span-5 xl:col-span-4">
              <Card className="p-[var(--space-8)]">
                <h3 className="mb-[var(--space-6)] font-display text-[length:var(--lkv-text-headline)] font-bold text-[color:var(--lkv-text-primary)]">Votre commande</h3>
                <div className="mb-[var(--space-6)] space-y-[var(--space-4)]">
                  {items.map((item) => (
                    <div key={item.slug} className="flex items-center gap-[var(--space-4)]">
                      <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-[var(--lkv-radius-md)] border border-[color:var(--glass-border)] bg-[color:var(--glass-bg-medium)]">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[color:var(--glass-bg-medium)]">
                            <Icon name="PhotoIcon" size={16} className="text-[color:var(--lkv-text-muted)]" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate pr-[var(--space-2)] text-[length:var(--lkv-text-caption)] font-semibold text-[color:var(--lkv-text-primary)]">{item.name}</p>
                        <p className="mt-0.5 text-[length:var(--lkv-text-caption-2)] text-[color:var(--lkv-text-muted)]">Quantité : {item.quantity}</p>
                      </div>
                      <p className="whitespace-nowrap font-mono text-[length:var(--lkv-text-caption)] font-bold text-[color:var(--lkv-text-primary)]">
                        {formatPriceEur(item.priceEur * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mb-[var(--space-5)] space-y-[var(--space-2)] border-t border-[color:var(--lkv-border)] pt-[var(--space-5)]">
                  <div className="flex justify-between text-[length:var(--lkv-text-caption)]">
                    <span className="text-[color:var(--lkv-text-muted)]">Sous-total</span>
                    <span className="font-mono font-bold text-[color:var(--lkv-text-primary)]">{formatPriceEur(totalPriceEur)}</span>
                  </div>
                  <div className="flex justify-between text-[length:var(--lkv-text-caption)]">
                    <span className="text-[color:var(--lkv-text-muted)]">Livraison suivie</span>
                    <span className="font-mono font-bold text-[color:var(--lkv-text-primary)]">{shippingEur === 0 ? 'Offerte' : formatPriceEur(shippingEur)}</span>
                  </div>
                  <div className="flex justify-between text-[length:var(--lkv-text-caption)]">
                    <span className="text-[color:var(--lkv-text-muted)]">TVA (20 %, incluse)</span>
                    <span className="font-mono font-bold text-[color:var(--lkv-text-primary)]">{formatPriceEur(totalPriceEur * 0.2)}</span>
                  </div>
                </div>

                <div className="flex items-end justify-between border-t border-[color:var(--lkv-border)] pt-[var(--space-5)] font-display text-[length:var(--lkv-text-title-sm)] font-extrabold">
                  <span className="text-[length:var(--lkv-text-headline)] text-[color:var(--lkv-text-primary)]">Total</span>
                  <span className="font-mono font-bold text-[color:var(--lkv-text-primary)]">{formatPriceEur(grandTotal)}</span>
                </div>

                {step === 'livraison' && (
                  <Button onClick={onShippingSubmit} fullWidth className="mt-[var(--space-6)]" icon={<Icon name="LockClosedIcon" size={16} />}>
                    Payer {formatPriceEur(grandTotal)} par carte
                  </Button>
                )}
                {step === 'paiement' && (
                  <Button onClick={onStripeCheckout} disabled={processing} loading={processing} fullWidth className="mt-[var(--space-6)]" icon={<Icon name="LockClosedIcon" size={16} />}>
                    {processing ? 'Traitement...' : `Payer ${formatPriceEur(grandTotal)} par carte`}
                  </Button>
                )}

                <p className="mx-auto mt-[var(--space-4)] max-w-[250px] text-center text-[length:var(--lkv-text-caption-2)] leading-[var(--leading-relaxed)] text-[color:var(--lkv-text-muted)]">
                  En passant commande, vous acceptez les <Link href="/cgv" target="_blank" className="underline">CGV</Link> et notre{' '}
                  <Link href="/politique-confidentialite" target="_blank" className="underline">politique de retour</Link>. Vous ne serez débité qu&apos;à l&apos;expédition.
                </p>
              </Card>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
