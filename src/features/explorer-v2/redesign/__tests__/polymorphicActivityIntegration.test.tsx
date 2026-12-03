// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ExplorerSportLaunchSheet } from '../ExplorerSportLaunchSheet';
import { ExplorerPreFlightSheet } from '../ExplorerPreFlightSheet';
import { ExplorerSummarySheet } from '../ExplorerSummarySheet';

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

describe('Intégration Polymorphe Liquid Glass des 88 Activités dans Explorer', () => {
  afterEach(() => {
    cleanup();
  });

  it('ExplorerSportLaunchSheet expose les 88 activités, 12 familles et trouve Surf, Vanlife & Compostelle', () => {
    const onSelectSport = vi.fn();
    render(<ExplorerSportLaunchSheet onSelectSport={onSelectSport} onClose={vi.fn()} />);

    expect(screen.getByRole('tab', { name: /Toutes \(88\)/i })).toBeTruthy();

    const input = screen.getByRole('searchbox', { name: /Rechercher une activité/i });
    fireEvent.change(input, { target: { value: 'compostelle' } });
    expect(screen.getByText('Pèlerinage')).toBeTruthy();

    fireEvent.change(input, { target: { value: 'vanlife' } });
    fireEvent.click(screen.getByText('Vanlife & Camp'));
    expect(onSelectSport).toHaveBeenCalledWith(
      'bivouac',
      expect.objectContaining({ catalogSlug: 'vanlife_camper' }),
    );
  });

  it('ExplorerPreFlightSheet adapte ses blocs pour Surf (Étoiles kJ + Zéro téléphone eau), Vanlife (Niveau 4-roues) et Spéléo (Sans GPS)', () => {
    const { rerender } = render(
      <ExplorerPreFlightSheet
        sport="kayak"
        catalogSlug="surf_shortboard_longboard"
        onChangeSport={vi.fn()}
        gpsReady={false}
        onLaunch={vi.fn()}
        onBack={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const card = screen.getByTestId('xp20-polymorphic-briefing-card');
    expect(card.textContent).toContain('kJ');
    expect(card.textContent).toContain('Wax');
    expect(screen.getByText(/Montre \/ Au sec/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Ouvrir journal session/i })).toBeTruthy();

    // Bascule vers Vanlife -> affiche le calculateur de cales 4-roues
    rerender(
      <ExplorerPreFlightSheet
        sport="bivouac"
        catalogSlug="vanlife_camper"
        onChangeSport={vi.fn()}
        gpsReady
        onLaunch={vi.fn()}
        onBack={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId('xp20-van-leveler-widget').textContent).toContain('Cales requises');

    // Bascule vers Spéléologie -> coupe le GPS et active la veille SSF
    rerender(
      <ExplorerPreFlightSheet
        sport="escalade"
        catalogSlug="speleologie"
        onChangeSport={vi.fn()}
        gpsReady={false}
        onLaunch={vi.fn()}
        onBack={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/Coupé auto \(cavité\)/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Démarrer veille sous-terre/i })).toBeTruthy();
  });

  it('ExplorerSummarySheet remplace le D+ trompeur par la métrique métier sur Surf (nds + Vagues surfées)', () => {
    render(
      <ExplorerSummarySheet
        summary={{
          sport: 'kayak',
          startedAt: Date.now() - 3_600_000,
          endedAt: Date.now(),
          paused: false,
          autoPaused: false,
          distanceM: 7408,
          elevGainM: 0,
          movingS: 3600,
          selection: {
            sport: 'kayak',
            variantId: 'surf-bodyboard',
            variantLabel: 'Surf',
            catalogSlug: 'surf_shortboard_longboard',
            environment: 'outdoor',
            metrics: ['distance', 'duration'],
          },
        }}
        units="metric"
        activityTrack={null}
        onRetrySync={vi.fn()}
        onDone={vi.fn()}
      />,
    );

    const sheetText = screen.getByTestId('xp20-summary-sheet').textContent ?? '';
    expect(sheetText).toContain('nds');
    expect(sheetText).toContain('Vagues surfées');
    expect(sheetText).not.toContain('Dénivelé D+');
  });
});
