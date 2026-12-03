// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CortexSurfaceRibbon } from '../proposals/CortexSurfaceRibbon';

afterEach(cleanup);

describe('CortexSurfaceRibbon — UI Liquid Glass 1-Tap & Garde-fous', () => {
  it('affiche le badge nominal discret quand tout est OK et showNominalBadge=true', () => {
    render(
      <CortexSurfaceRibbon
        trigger="live_gps"
        surface="explorer"
        hydrateFromDb={false}
        showNominalBadge
        nominalLabel="Cortex SOS actif · veille offline"
      />
    );

    expect(screen.getByText(/Cortex SOS actif · veille offline/i)).toBeTruthy();
  });

  it('affiche le bandeau de veto Garde-fou Cortex sur violation legality EPZ', () => {
    render(
      <CortexSurfaceRibbon
        trigger="story_draft"
        surface="carnet"
        hydrateFromDb={false}
        context={{
          trustCheck: {
            proposedPublicSpot: {
              kind: 'bivouac',
              lat: 45.1885,
              lon: 5.7245,
              insideUserPrivacyZone: true,
            },
          },
        }}
      />
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText(/Garde-fou Cortex activé/i)).toBeTruthy();
  });

  it('affiche une pilule 1-tap IATA et montre le toast contextuel après clic Appliquer', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 })
    );
    const onApplyPatch = vi.fn();

    render(
      <CortexSurfaceRibbon
        trigger="trip_check"
        surface="hub"
        hydrateFromDb={false}
        onApplyPatch={onApplyPatch}
        context={{
          regulations: {
            transportMode: 'flight',
            packedGearNames: ['cartouche de gaz'],
          },
        }}
      />
    );

    expect(screen.getByText(/Alerte cabine avion/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Appliquer/i }));

    await waitFor(() => {
      expect(onApplyPatch).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/Rappel sécurité enregistré/i)).toBeTruthy();
    });

    fetchSpy.mockRestore();
  });
});
