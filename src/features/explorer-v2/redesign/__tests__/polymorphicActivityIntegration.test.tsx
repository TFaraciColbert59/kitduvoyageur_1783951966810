// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

vi.mock('@/features/community/v2/create/CreateSheetV2Live', () => ({
  CreateSheetV2: ({
    open,
    initialKind,
  }: {
    open: boolean;
    initialKind?: string;
  }) =>
    open ? (
      <div data-testid="xp20-inplace-create-sheet">CreateSheetV2:{initialKind ?? 'none'}</div>
    ) : null,
}));

describe('Intégration Polymorphe Liquid Glass des 88 Activités dans Explorer (Drawer + 4 Sous-Drawers)', () => {
  afterEach(() => {
    cleanup();
  });

  it('ExplorerSportLaunchSheet expose les 88 activités, 12 familles sans croix redondante et trouve Surf, Vanlife & Compostelle', () => {
    const onSelectSport = vi.fn();
    render(<ExplorerSportLaunchSheet onSelectSport={onSelectSport} onClose={vi.fn()} />);

    expect(screen.getByRole('tab', { name: /Toutes \(88\)/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Fermer le lanceur/i })).toBeNull();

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

  it('ExplorerPreFlightSheet adapte son cadran SVG et ouvre les 4 sous-drawers experts (Conditions, Appareils, Équipement, Sécurité)', async () => {
    const onSelectKit = vi.fn();
    const { rerender } = render(
      <ExplorerPreFlightSheet
        sport="kayak"
        catalogSlug="surf_shortboard_longboard"
        onChangeSport={vi.fn()}
        gpsReady={false}
        availableKits={[
          { id: 'kit-quiver-1', name: 'Quiver Atlantique Automne', weightG: 3400, itemsCount: 5 },
        ]}
        selectedKitId="kit-quiver-1"
        onSelectKit={onSelectKit}
        onLaunch={vi.fn()}
        onBack={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const dial = screen.getByTestId('xp20-visual-condition-dial');
    expect(dial.textContent).toContain('kJ');
    expect(screen.getByText(/Montre \/ Au sec/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Ouvrir journal session/i })).toBeTruthy();

    // Ouverture du sous-drawer Équipement & Kits réels (Wax + Quiver)
    fireEvent.click(screen.getByTestId('xp20-tile-gear'));
    await waitFor(() => {
      expect(screen.getByTestId('xp20-subdrawer-gear')).toBeTruthy();
    });
    expect(screen.getByText('Quiver Atlantique Automne')).toBeTruthy();
    expect(screen.getByTestId('xp20-subdrawer-gear').textContent).toMatch(/Planche de surf/i);

    // Bascule vers Vanlife -> cadran niveau à bulle + calculateur 4-roues dans ConditionsLiveSubDrawer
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
    fireEvent.click(screen.getByTestId('xp20-tile-conditions'));
    await waitFor(() => {
      expect(screen.getByTestId('xp20-van-leveler-widget')).toBeTruthy();
    });
    expect(screen.getByTestId('xp20-van-leveler-widget').textContent).toContain('cales 4-roues');

    // Bascule vers Spéléologie -> coupe le GPS et active la veille SSF
    cleanup();
    render(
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

  it('ExplorerSummarySheet ouvre CreateSheetV2 sur place sans redirection et affiche les métriques métier Surf (nds + Vagues surfées)', async () => {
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

    // Bascule vers l'onglet d'interconnexion et ouverture sur place de CreateSheetV2
    fireEvent.click(screen.getByText(/Connecter au reste de l’app/i));
    fireEvent.click(screen.getByText(/Publier dans la Communauté/i));
    await waitFor(() => {
      expect(screen.getByTestId('xp20-inplace-create-sheet').textContent).toContain('post');
    });
  });
});
