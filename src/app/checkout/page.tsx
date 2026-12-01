'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Icon from '@/components/ui/AppIcon';
import { Badge, Button, Card, Divider, LoadingState } from '@/components/ui';
import { getCart, getCartTotals, type CartItem } from '@/lib/cart';
import AppShell from '@/components/shell/AppShell';
import type {
  CheckoutPaymentMethod,
  CheckoutPaymentOption,
  CheckoutShippingState,
  CheckoutStep,
} from './CheckoutDesktopView';

const CheckoutDesktopView = dynamic(() => import('./CheckoutDesktopView'), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-transparent">
      <h1 className="sr-only">Commande</h1>
      <LoadingState label="Chargement de la commande…" />
    </div>
  ),
});

const PAYMENT_METHODS: CheckoutPaymentOption[] = [
  {
    id: 'card',
    label: 'Carte bancaire',
    icon: '💳',
    desc: 'Visa, Mastercard, Amex — paiement sécurisé Stripe',
    badge: 'Recommandé',
    disabled: false,
  },
  {
    id: 'apple_pay',
    label: 'Apple Pay',
    icon: '🍎',
    desc: 'Paiement express avec Touch ID / Face ID',
    badge: 'Safari iOS',
    disabled: true,
    note: 'Disponible sur Safari iOS avec appareil compatible',
  },
  {
    id: 'paypal',
    label: 'PayPal',
    icon: '🅿️',
    desc: 'Paiement sécurisé via votre compte PayPal',
    disabled: false,
  },
  {
    id: 'virement',
    label: 'Virement bancaire',
    icon: '🏦',
    desc: 'Délai 2–3 jours ouvrés — validation manuelle',
    disabled: false,
  },
];

const FLAT_CARD_CLASS =
  'mx-[var(--space-4)] mb-[var(--space-3)] p-[var(--space-4)] !bg-[color:var(--lkv-surface-card)] ![backdrop-filter:none] ![-webkit-backdrop-filter:none]';

export default function CheckoutPage() {
  const [step, setStep] = useState<CheckoutStep>('livraison');
  const [items, setItems] = useState<CartItem[]>([]);
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>('card');
  const [orderNumber, setOrderNumber] = useState('');
  const [shippingOption, setShippingOption] = useState('standard');
  const [error, setError] = useState<string | null>(null);

  const [shipping, setShipping] = useState<CheckoutShippingState>({
    prenom: '', nom: '', email: '', telephone: '',
    adresse: '', complement: '', codePostal: '', ville: '', pays: 'France',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setItems(getCart());
    const mq = window.matchMedia('(min-width: 768px)');
    setIsDesktop(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    mq.addEventListener('change', onChange);
    setMounted(true);

    const params = new URLSearchParams(window.location.search);
    if (params.get('success') === 'true') {
      setStep('confirmation');
      setOrderNumber('');
    }
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const { totalPriceEur } = getCartTotals(items);
  const shippingCosts: Record<string, number> = {
    standard: totalPriceEur >= 99 ? 0 : 5.9,
    express: 9.9,
    relay: 3.9,
  };
  const shippingEur = items.length === 0 ? 0 : (shippingCosts[shippingOption] ?? 5.9);
  const grandTotal = totalPriceEur + shippingEur;

  const validateShipping = () => {
    const newErrors: Record<string, string> = {};
    if (!shipping.prenom.trim()) newErrors.prenom = 'Requis';
    if (!shipping.nom.trim()) newErrors.nom = 'Requis';
    if (!shipping.email.trim() || !/\S+@\S+\.\S+/.test(shipping.email)) newErrors.email = 'Email invalide';
    if (!shipping.adresse.trim()) newErrors.adresse = 'Requis';
    if (!shipping.codePostal.trim()) newErrors.codePostal = 'Requis';
    if (!shipping.ville.trim()) newErrors.ville = 'Requis';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleShippingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateShipping()) return;
    setStep('paiement');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStripeCheckout = async () => {
    setProcessing(true);
    try {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({
            name: i.name,
            priceEur: i.priceEur,
            quantity: i.quantity,
            image: i.image,
          })),
          successUrl: `${siteUrl}/checkout?success=true`,
          cancelUrl: `${siteUrl}/panier`,
        }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      throw new Error('No redirect URL from Stripe');
    } catch (err) {
      setProcessing(false);
      setError(
        err instanceof Error && err.message === 'No redirect URL from Stripe'
          ? "Le paiement n'a pas pu être initié. Vérifiez votre commande et réessayez."
          : 'Impossible de contacter le service de paiement. Veuillez réessayer dans un instant.'
      );
    }
  };

  const formatPriceEur = (val: number): string =>
    val.toLocaleString('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + ' €';

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-transparent">
        <h1 className="sr-only">Commande</h1>
        <LoadingState label="Chargement de la commande…" />
      </div>
    );
  }

  if (isDesktop) {
    return (
      <CheckoutDesktopView
        step={step}
        items={items}
        shipping={shipping}
        setShipping={setShipping}
        errors={errors}
        shippingOption={shippingOption}
        setShippingOption={setShippingOption}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        paymentMethods={PAYMENT_METHODS}
        error={error}
        processing={processing}
        orderNumber={orderNumber}
        totalPriceEur={totalPriceEur}
        shippingEur={shippingEur}
        grandTotal={grandTotal}
        formatPriceEur={formatPriceEur}
        onShippingSubmit={handleShippingSubmit}
        onStripeCheckout={handleStripeCheckout}
      />
    );
  }

  return (
    <AppShell background="transparent" hasBottomNav={false}>
      <div className="px-[var(--space-4)] pb-[var(--space-5)] pt-[calc(env(safe-area-inset-top,0px)+var(--space-3))]">
        <div className="mb-[var(--space-4)] flex gap-[6px]">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-[3px] flex-1 rounded-full ${i < 2 ? 'bg-[color:var(--lkv-secondary-subtle)]' : i === 2 ? 'bg-[color:var(--glass-label)]' : 'bg-[color:var(--lkv-border)]'}`}
            />
          ))}
        </div>
        <div className="text-[length:var(--lkv-text-caption-2)] uppercase tracking-[var(--tracking-caps)] text-[color:var(--lkv-text-muted)]">
          Étape 3 sur 4 · Paiement
        </div>
        <h1 className="m-0 text-[length:var(--lkv-text-title-sm)] tracking-[var(--lkv-tracking-title)] text-[color:var(--lkv-text-primary)]">
          Un dernier <em className="font-normal italic text-[color:var(--lkv-secondary-ink)]">geste.</em>
        </h1>
      </div>

      <Card variant="compact" className={FLAT_CARD_CLASS}>
        <div className="flex items-center gap-[var(--space-3)]">
          <div className="flex h-9 w-9 items-center justify-center rounded-[var(--lkv-radius-md)] bg-[color:var(--glass-bg-medium)]">
            <Icon name="MapPinIcon" size={16} variant="outline" className="text-[color:var(--glass-label)]" />
          </div>
          <div className="flex-1">
            <div className="text-[length:var(--lkv-text-footnote)] font-medium text-[color:var(--lkv-text-primary)]">
              {[shipping.prenom, shipping.nom].filter(Boolean).join(' ') || 'Destinataire à renseigner'}
            </div>
            <div className="text-[length:var(--lkv-text-caption)] text-[color:var(--lkv-text-muted)]">
              {shipping.adresse ? `${shipping.adresse} · ${shipping.codePostal} ${shipping.ville}` : 'Adresse de livraison à compléter'}
            </div>
          </div>
          <Badge tone="stone" className="uppercase">Maison</Badge>
        </div>
      </Card>

      <Card variant="compact" className={FLAT_CARD_CLASS}>
        <div className="mb-[var(--space-2)] text-[length:var(--lkv-text-caption)] font-medium text-[color:var(--lkv-text-primary)]">
          Mode d&apos;expédition
        </div>
        {[
          { id: 'standard', label: 'Livraison suivie', price: 'Offerte', desc: '3-5 jours ouvrés' },
          { id: 'express', label: 'Express 48h', price: '9,90 €', desc: 'Livré à domicile' },
        ].map((opt) => (
          <label
            key={opt.id}
            onClick={() => setShippingOption(opt.id)}
            className="flex min-h-[44px] cursor-pointer items-center gap-[var(--space-3)] border-t border-[color:var(--lkv-border-subtle)] py-[var(--space-3)]"
          >
            <span className={`flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full border-[1.5px] ${shippingOption === opt.id ? 'border-[color:var(--glass-label)]' : 'border-[color:var(--lkv-secondary-subtle)]'}`}>
              {shippingOption === opt.id && <span className="h-[10px] w-[10px] rounded-full bg-[color:var(--glass-label)]" />}
            </span>
            <span className="flex-1">
              <span className="block text-[length:var(--lkv-text-footnote)] font-medium text-[color:var(--lkv-text-primary)]">{opt.label}</span>
              <span className="block text-[length:var(--lkv-text-caption-2)] text-[color:var(--lkv-text-muted)]">{opt.desc}</span>
            </span>
            <span className="font-mono text-[length:var(--lkv-text-footnote)] font-bold text-[color:var(--lkv-text-primary)]">{opt.price}</span>
          </label>
        ))}
      </Card>

      <Card variant="compact" className={FLAT_CARD_CLASS}>
        <div className="mb-[var(--space-3)] text-[length:var(--lkv-text-caption)] font-semibold text-[color:var(--glass-label)]">
          Moyen de paiement
        </div>
        <div role="radiogroup" aria-label="Moyen de paiement" className="space-y-[var(--space-2)]">
          {PAYMENT_METHODS.map((m) => {
            const isSelected = paymentMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={m.disabled}
                onClick={() => !m.disabled && setPaymentMethod(m.id)}
                className={`flex min-h-[44px] w-full items-center justify-between rounded-[var(--lkv-radius-md)] border p-[var(--space-3)] text-left transition-all ${
                  isSelected
                    ? 'border-[color:var(--glass-rim)] bg-[color:var(--g3-bg)] text-[color:var(--g3-text)] shadow-md'
                    : m.disabled
                      ? 'cursor-not-allowed border-[color:var(--glass-border)] bg-[color:var(--glass-bg-subtle)] opacity-45'
                      : 'border-[color:var(--glass-border)] bg-[color:var(--glass-bg-medium)] text-[color:var(--glass-label)] active:scale-[0.99]'
                }`}
              >
                <div className="flex items-center gap-[var(--space-3)]">
                  <span
                    className={`flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full border-[1.5px] ${
                      isSelected ? 'border-current' : 'border-[color:var(--glass-label-secondary)]'
                    }`}
                  >
                    {isSelected && <span className="h-[9px] w-[9px] rounded-full bg-current" />}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5 text-[length:var(--lkv-text-footnote)] font-medium">
                      <span>{m.icon}</span>
                      <span>{m.label}</span>
                      {m.badge && (
                        <span className="rounded-full border border-current/20 px-1.5 py-0.5 text-[9px] uppercase tracking-wide opacity-80">
                          {m.badge}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[10px] opacity-75">{m.note ?? m.desc}</div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {error && (
        <div role="alert" className="mx-[var(--space-4)] mb-[var(--space-3)] rounded-[var(--lkv-radius-md)] border border-[color:var(--lkv-danger)] bg-[color:var(--lkv-danger-bg)] p-[var(--space-3)] text-[length:var(--lkv-text-caption)] leading-[var(--leading-relaxed)] text-[color:var(--lkv-danger-dark)]">
          {error}
        </div>
      )}

      <Card className="mx-[var(--space-4)] mb-[calc(env(safe-area-inset-bottom,0px)+var(--space-6))] mt-[var(--space-3)] p-[var(--space-4)]">
        <div className="mb-[var(--space-3)] text-[length:var(--lkv-text-caption)] font-medium text-[color:var(--lkv-text-primary)]">Récapitulatif</div>
        <div className="mb-[var(--space-2)] flex justify-between text-[length:var(--lkv-text-caption)]">
          <span className="text-[color:var(--lkv-text-muted)]">Sous-total</span>
          <span className="font-mono font-bold text-[color:var(--lkv-text-primary)]">{formatPriceEur(totalPriceEur)}</span>
        </div>
        <div className="mb-[var(--space-3)] flex justify-between text-[length:var(--lkv-text-caption)]">
          <span className="text-[color:var(--lkv-text-muted)]">Livraison</span>
          <span className="font-mono font-bold text-[color:var(--lkv-text-primary)]">{shippingEur === 0 ? 'Offerte' : formatPriceEur(shippingEur)}</span>
        </div>
        <Divider spacing="sm" />
        <div className="mb-[var(--space-4)] flex justify-between">
          <span className="text-[length:var(--lkv-text-subheadline)] font-bold text-[color:var(--lkv-text-primary)]">Total</span>
          <span className="font-mono text-[length:var(--lkv-text-subheadline)] font-bold text-[color:var(--lkv-text-primary)]">{formatPriceEur(grandTotal)}</span>
        </div>
        <Button onClick={handleStripeCheckout} disabled={processing} loading={processing} fullWidth icon={<Icon name="LockClosedIcon" size={16} />}>
          Payer {formatPriceEur(grandTotal)}
        </Button>
      </Card>
    </AppShell>
  );
}
