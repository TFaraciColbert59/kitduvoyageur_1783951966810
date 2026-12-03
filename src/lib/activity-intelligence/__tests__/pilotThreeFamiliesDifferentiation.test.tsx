// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { listActivityProfiles } from '@/features/explorer-v2/specs/resolveActivityProfile';
import { ExplorerPreFlightSheet } from '@/features/explorer-v2/redesign/ExplorerPreFlightSheet';
import { resolvePolymorphicActivitySlots } from '@/lib/activity-intelligence';

vi.mock('@number-flow/react', () => ({
  default: ({ value, prefix, suffix }: { value: number; prefix?: string; suffix?: string }) => (
    <span>
      {prefix ?? ''}
      {value}
      {suffix ?? ''}
    </span>
  ),
  NumberFlowGroup: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@/components/carnet/v2/CarnetDrawerMotion', () => ({
  StackSlideView: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AnimatedNumber: ({ value, prefix, suffix }: { value: number; prefix?: string; suffix?: string }) => (
    <span>
      {prefix ?? ''}
      {value}
      {suffix ?? ''}
    </span>
  ),
}));

const PILOT_FAMILIES = ['snow_winter', 'running_trail', 'cycling_mobility'] as const;

describe('Garde-Fou Anti-Uniformité — 3 Familles Pilotes (Neige, Course/Trail, Vélo = 25 disciplines)', () => {
  afterEach(() => {
    cleanup();
  });

  it('aucune des 25 disciplines ne retombe sur le fallback générique et chacune possède une empreinte unique', () => {
    const profiles = PILOT_FAMILIES.flatMap((fam) => listActivityProfiles({ familyId: fam }));
    expect(profiles.length).toBe(25);

    const seenFingerprints = new Map<string, string>();
    const seenBadges = new Map<string, string>();

    for (const p of profiles) {
      const slug = p.identity.slugId;
      const b = resolvePolymorphicActivitySlots(slug, {});

      // 1. Zéro fallback météo générique, zéro `undefined` / `NaN`, zéro sac rando par défaut
      const serialized = JSON.stringify(b);
      expect(serialized, `${slug} contient undefined`).not.toContain('undefined');
      expect(serialized, `${slug} contient NaN`).not.toContain('NaN');
      expect(b.spotConditionBadge.labelFr).not.toBe('15 °C · Vent 12 km/h');
      expect(b.gearOfTheDayPill.taxonomyItemId).not.toBe('sac_a_dos_journee');

      // 2. Plus jamais de raquettes recommandées pour Ski Alpin, Snowboard ou Ski de Fond
      if (slug === 'alpine_ski' || slug === 'snowboard' || slug === 'nordic_ski') {
        expect(b.gearOfTheDayPill.taxonomyItemId).not.toBe('raquettes_a_neige_pulka');
      }

      // 3. Instrument SVG dédié + 4 tuiles sur-mesure + contexte spécialisé obligatoire
      expect(b.instrumentKind).toBeDefined();
      expect(b.instrumentKind).not.toBe('generic_radial');
      expect(b.preflightTiles).toHaveLength(4);
      expect(b.specialtyContext).toBeDefined();
      expect(b.specialtyContext?.safetyChecklistFr.length).toBeGreaterThanOrEqual(3);
      expect(b.liveEyePreview.specialMode).toBeDefined();

      // 4. Empreinte globale 100 % unique entre deux disciplines (badge + tuiles + pulse + gear)
      const tileSig = b.preflightTiles!.map((t) => `${t.titleFr}|${t.subtitleFr}`).join('||');
      const fingerprint = `${b.spotConditionBadge.labelFr}##${b.gearOfTheDayPill.detailFr}##${tileSig}##${b.communitySpotPulse.join(',')}`;
      expect(seenFingerprints.has(fingerprint), `Doublon détecté entre ${slug} et ${seenFingerprints.get(fingerprint)}`).toBe(false);
      seenFingerprints.set(fingerprint, slug);

      expect(seenBadges.has(b.spotConditionBadge.labelFr), `Badge identique entre ${slug} et ${seenBadges.get(b.spotConditionBadge.labelFr)}`).toBe(false);
      seenBadges.set(b.spotConditionBadge.labelFr, slug);
    }
  });

  it('affiche 3 instruments SVG et 3 calculateurs de sous-drawer radicalement différents entre Ski Rando, Course Route et Vélo Gravel', async () => {
    // 1. Ski de rando -> Rose BERA + Simulateur BERA × Pente Munter
    render(
      <ExplorerPreFlightSheet
        sport="ski"
        catalogSlug="ski_touring"
        onChangeSport={vi.fn()}
        gpsReady
        onLaunch={vi.fn()}
        onBack={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId('xp20-visual-condition-dial').getAttribute('data-instrument-kind')).toBe('snow_bera_rose');
    expect(screen.getByTestId('xp20-tile-devices').textContent).toContain('DVA');
    fireEvent.click(screen.getByTestId('xp20-tile-conditions'));
    await waitFor(() => {
      expect(screen.getByTestId('xp20-snow-bera-widget')).toBeTruthy();
    });

    // 2. Course sur route -> Jauge WBGT + Calculateur Allure WBGT & Hydratation
    cleanup();
    render(
      <ExplorerPreFlightSheet
        sport="course"
        catalogSlug="running"
        onChangeSport={vi.fn()}
        gpsReady
        onLaunch={vi.fn()}
        onBack={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId('xp20-visual-condition-dial').getAttribute('data-instrument-kind')).toBe('running_wbgt_pace');
    expect(screen.getByTestId('xp20-tile-gear').textContent).toContain('Rotation Chaussures');
    fireEvent.click(screen.getByTestId('xp20-tile-conditions'));
    await waitFor(() => {
      expect(screen.getByTestId('xp20-running-wbgt-widget')).toBeTruthy();
    });

    // 3. Gravel -> Compas Aéro & Pression AV/AR + Calculateur SILCA/Hookless
    cleanup();
    render(
      <ExplorerPreFlightSheet
        sport="velo"
        catalogSlug="gravel_cycling"
        onChangeSport={vi.fn()}
        gpsReady
        onLaunch={vi.fn()}
        onBack={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId('xp20-visual-condition-dial').getAttribute('data-instrument-kind')).toBe('cycling_aero_tire');
    expect(screen.getByTestId('xp20-tile-gear').textContent).toContain('Tubeless 42');
    fireEvent.click(screen.getByTestId('xp20-tile-conditions'));
    await waitFor(() => {
      expect(screen.getByTestId('xp20-cycling-pressure-widget')).toBeTruthy();
    });
  });
});
