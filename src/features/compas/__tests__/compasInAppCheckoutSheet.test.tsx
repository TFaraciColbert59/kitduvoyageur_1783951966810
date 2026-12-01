// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  CompasInAppCheckoutSheet,
  type CompasInAppCheckoutSession,
} from '../v6/components/CompasInAppCheckoutSheet';

describe('CompasInAppCheckoutSheet', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    global.fetch = originalFetch;
  });

  it('renders in_app_sheet mode with MoR badge, HTTPS iframe, central handle (no ×), fallback link, and calls onBooked', () => {
    const onClose = vi.fn();
    const onBooked = vi.fn();
    const session: CompasInAppCheckoutSession = {
      offerId: 'offer-rs-1',
      title: 'Vol Paris → Chamonix',
      amountEur: 185,
      currency: 'EUR',
      provider: 'routestack',
      morLabel: 'RouteStack',
      checkoutChannel: 'in_app_sheet',
      checkoutUrl: 'https://checkout.routestack.ai/session/abc123',
      paymentSdk: null,
    };

    render(
      <CompasInAppCheckoutSheet
        session={session}
        onClose={onClose}
        onBooked={onBooked}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');

    // MoR badge & price on Infos & Détails tab
    expect(screen.getAllByText(/RouteStack/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('185 €')).toBeTruthy();

    // Central drag handle pill, NO literal × text button
    const handle = screen.getByRole('button', { name: 'Fermer le paiement' });
    expect(handle.className).toContain('cp6-sheet-handle');
    expect(screen.queryByText('×')).toBeNull();
    expect(screen.queryByText('✕')).toBeNull();

    // Switch to Paiement & Validation tab
    fireEvent.click(screen.getByRole('button', { name: /Passer au paiement & validation/i }));

    // Iframe pointing to verified HTTPS checkoutUrl
    const iframe = dialog.querySelector('iframe.cp6-checkout-frame') as HTMLIFrameElement | null;
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('src')).toBe('https://checkout.routestack.ai/session/abc123');
    expect(iframe?.getAttribute('title')).toBe('Vol Paris → Chamonix');

    // Fallback link
    const fallbackLink = screen.getByRole('link', { name: /Ouvrir en plein écran/i });
    expect(fallbackLink.getAttribute('href')).toBe('https://checkout.routestack.ai/session/abc123');
    expect(fallbackLink.getAttribute('target')).toBe('_blank');
    expect(fallbackLink.getAttribute('rel')).toContain('noopener');

    // Mark booked
    fireEvent.click(screen.getByRole('button', { name: /Valider & confirmer/i }));
    expect(onBooked).toHaveBeenCalledTimes(1);
    expect(onBooked.mock.calls[0][0]).toBe('offer-rs-1');

    // Dismiss via handle
    fireEvent.click(handle);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders nuitee_sdk mode with guest form + SDK container, confirms via API, shows confirmation code and calls onBooked', async () => {
    const onClose = vi.fn();
    const onBooked = vi.fn();
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        success: true,
        bookingId: 'bk-nuitee-42',
        status: 'CONFIRMED',
        hotelConfirmationCode: 'HTL-9988',
      }),
    }));
    global.fetch = fetchMock as unknown as typeof fetch;

    const session: CompasInAppCheckoutSession = {
      offerId: 'offer-nuitee-1',
      title: 'Refuge & Hôtel Mont-Blanc',
      amountEur: 240,
      currency: 'EUR',
      provider: 'nuitee',
      morLabel: 'Nuitée Connect',
      checkoutChannel: 'nuitee_sdk',
      checkoutUrl: null,
      paymentSdk: {
        provider: 'nuitee',
        prebookId: 'prebook-123',
        secretKey: 'pk_sandbox_secret',
        transactionId: 'tx-456',
        environment: 'sandbox',
        amount: 240,
        currency: 'EUR',
      },
    };

    render(
      <CompasInAppCheckoutSheet
        session={session}
        onClose={onClose}
        onBooked={onBooked}
      />
    );

    expect(screen.getAllByText(/Nuitée Connect/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('×')).toBeNull();

    // Switch to Paiement & Validation tab
    fireEvent.click(screen.getByRole('button', { name: /Passer au paiement & validation/i }));

    expect(document.getElementById('nuitee-payment-sdk-mount')).not.toBeNull();

    fireEvent.change(screen.getByLabelText(/Prénom/i), { target: { value: 'Camille' } });
    fireEvent.change(screen.getByLabelText(/^Nom$/i), { target: { value: 'Laurent' } });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'camille@example.com' } });

    fireEvent.click(screen.getByRole('button', { name: /Confirmer la réservation/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/compas/checkout/confirm');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({
      prebookId: 'prebook-123',
      transactionId: 'tx-456',
      firstName: 'Camille',
      lastName: 'Laurent',
      email: 'camille@example.com',
    });

    await waitFor(() => {
      expect(screen.getByText(/Réservation confirmée · HTL-9988/i)).toBeTruthy();
    });
    expect(onBooked).toHaveBeenCalledWith('offer-nuitee-1', 'HTL-9988');

    fireEvent.click(screen.getByRole('button', { name: /Retour au voyage/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    'http://checkout.routestack.ai/pay',
    'javascript:alert(1)',
    'https://user:pass@checkout.routestack.ai/pay',
    'https://evil.com/routestack.ai',
  ])(
    'blocks unsafe or non-allowlisted checkoutUrl (%s) from iframe and fallback link',
    (unsafeUrl) => {
      const session: CompasInAppCheckoutSession = {
        offerId: 'offer-unsafe',
        title: 'Offre non vérifiée',
        amountEur: 99,
        currency: 'EUR',
        provider: 'routestack',
        morLabel: 'RouteStack',
        checkoutChannel: 'in_app_sheet',
        checkoutUrl: unsafeUrl,
        paymentSdk: null,
      };

      render(
        <CompasInAppCheckoutSheet
          session={session}
          onClose={vi.fn()}
          onBooked={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /Passer au paiement & validation/i }));

      const dialog = screen.getByRole('dialog');
      expect(dialog.querySelector('iframe.cp6-checkout-frame')).toBeNull();
      expect(screen.queryByRole('link', { name: /Ouvrir en plein écran/i })).toBeNull();
      expect(screen.getByText(/URL partenaire non vérifiée/i)).toBeTruthy();
    }
  );
});
