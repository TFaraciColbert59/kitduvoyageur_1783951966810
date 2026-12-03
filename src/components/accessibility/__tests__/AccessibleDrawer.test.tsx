// @vitest-environment jsdom
import React, { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { getSharedAnnouncer } from '@/features/accessibility';
import { overlayStack } from '@/lib/ui/overlayStack';
import { OverlaySheet } from '@/components/compte/overlay/OverlaySheet';
import { CommunitySheetShell } from '@/features/community/v2/shared/CommunitySheetShell';
import { DiscoveryActivitiesHubDrawer } from '@/features/discovery-activities/components/DiscoveryActivitiesHubDrawer';
import { AccessibleDrawer } from '../AccessibleDrawer';

afterEach(() => {
  cleanup();
  overlayStack.resetForTest();
  document.body.classList.remove('lkdv-dialog-open');
  document.body.style.overflow = '';
  getSharedAnnouncer().destroy();
});

interface HarnessProps {
  modal?: boolean;
  announceOnOpen?: boolean;
  onEscape?: () => void;
  withCustomInitialFocus?: boolean;
}

function Harness({
  modal = true,
  announceOnOpen = true,
  onEscape,
  withCustomInitialFocus = false,
}: HarnessProps) {
  const [open, setOpen] = useState(false);
  const actionBRef = useRef<HTMLButtonElement | null>(null);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Ouvrir la couverture
      </button>
      <AccessibleDrawer
        open={open}
        onClose={() => setOpen(false)}
        title="Couverture géographique"
        description="Choisissez la région gratuite ou le Pack Monde."
        modal={modal}
        announceOnOpen={announceOnOpen}
        onEscape={onEscape}
        initialFocusRef={withCustomInitialFocus ? actionBRef : undefined}
      >
        <button type="button">Action A</button>
        <button ref={actionBRef} type="button">
          Action B
        </button>
      </AccessibleDrawer>
    </>
  );
}

describe('AccessibleDrawer — dialogue, piège de focus et restauration', () => {
  it('rend un dialogue nommé, décrit, et focalise le bouton Fermer', () => {
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Ouvrir la couverture' });
    opener.focus();
    fireEvent.click(opener);

    const dialog = screen.getByRole('dialog', { name: 'Couverture géographique' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-describedby')).toBeTruthy();
    expect(screen.getByText('Choisissez la région gratuite ou le Pack Monde.')).toBeTruthy();

    const close = screen.getByRole('button', { name: 'Fermer Couverture géographique' });
    expect(document.activeElement).toBe(close);
  });

  it('boucle Tab et Maj+Tab sans jamais sortir du panneau', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir la couverture' }));

    const close = screen.getByRole('button', { name: 'Fermer Couverture géographique' });
    const actionA = screen.getByRole('button', { name: 'Action A' });
    const actionB = screen.getByRole('button', { name: 'Action B' });

    actionB.focus();
    fireEvent.keyDown(actionB, { key: 'Tab' });
    expect(document.activeElement).toBe(close);

    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(actionB);

    actionA.focus();
    expect(document.activeElement).toBe(actionA);
  });

  it('ferme sur Échap et rend le focus au déclencheur', async () => {
    const onEscape = vi.fn();
    render(<Harness onEscape={onEscape} />);
    const opener = screen.getByRole('button', { name: 'Ouvrir la couverture' });
    opener.focus();
    fireEvent.click(opener);

    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Couverture géographique' }), {
      key: 'Escape',
    });

    expect(onEscape).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(opener);
    });
  });

  it('ferme au clic sur le fond sans fermer au clic dans le panneau', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir la couverture' }));

    fireEvent.click(screen.getByRole('dialog', { name: 'Couverture géographique' }));
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.click(screen.getByTestId('accessible-drawer-scrim'));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('annonce l’ouverture et applique une cible de focus personnalisée', () => {
    render(<Harness withCustomInitialFocus />);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir la couverture' }));

    expect(screen.getByRole('button', { name: 'Action B' })).toBe(document.activeElement);
    expect(
      Array.from(document.querySelectorAll('[data-lkdv-live-region="polite"]')).some(
        (region) => region.textContent === 'Panneau Couverture géographique ouvert',
      ),
    ).toBe(true);
  });

  it('ne produit aucune violation WCAG A/AA détectable par axe-core', async () => {
    render(<Harness announceOnOpen={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir la couverture' }));

    const result = await axe.run(document.body, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      },
      rules: {
        'color-contrast': { enabled: false },
        region: { enabled: false },
        'landmark-one-main': { enabled: false },
        'page-has-heading-one': { enabled: false },
      },
    });

    expect(
      result.violations.map(
        (violation) =>
          `${violation.id} : ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`,
      ),
    ).toEqual([]);
  });

  it('ne pose ni aria-modal ni piège de focus en mode non modal', () => {
    render(<Harness modal={false} announceOnOpen={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir la couverture' }));

    const dialog = screen.getByRole('dialog', { name: 'Couverture géographique' });
    expect(dialog.getAttribute('aria-modal')).toBeNull();

    const actionA = screen.getByRole('button', { name: 'Action A' });
    actionA.focus();
    expect(document.activeElement).toBe(actionA);
  });

  it('empile OverlaySheet au-dessus de AccessibleDrawer : focus préservé, Échap LIFO et lkdv-dialog-open maintenu', async () => {
    function StackedHarness() {
      const [parentOpen, setParentOpen] = useState(true);
      const [childOpen, setChildOpen] = useState(false);

      return (
        <>
          <AccessibleDrawer
            open={parentOpen}
            onClose={() => setParentOpen(false)}
            title="Tiroir parent"
            announceOnOpen={false}
          >
            <button type="button" onClick={() => setChildOpen(true)}>
              Ouvrir sous-tiroir
            </button>
          </AccessibleDrawer>
          {childOpen ? (
            <OverlaySheet title="Sous-tiroir enfant" onClose={() => setChildOpen(false)}>
              <button type="button">Action enfant</button>
            </OverlaySheet>
          ) : null}
        </>
      );
    }

    render(<StackedHarness />);

    expect(screen.getByRole('dialog', { name: 'Tiroir parent' })).toBeTruthy();
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir sous-tiroir' }));
    expect(screen.getByRole('dialog', { name: 'Sous-tiroir enfant' })).toBeTruthy();

    // Le parent ne doit pas voler le focus au sous-tiroir (suppression du focusin global).
    const childAction = screen.getByRole('button', { name: 'Action enfant' });
    childAction.focus();
    expect(document.activeElement).toBe(childAction);

    // 1er Échap : ferme uniquement l'enfant, garde le parent ouvert et lkdv-dialog-open actif.
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Sous-tiroir enfant' })).toBeNull();
    });
    expect(screen.getByRole('dialog', { name: 'Tiroir parent' })).toBeTruthy();
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    // 2e Échap : ferme le parent et libère lkdv-dialog-open + overflow.
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Tiroir parent' })).toBeNull();
    });
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(false);
    expect(document.body.style.overflow).toBe('');
  });

  it('Explorer la communauté (CommunitySheetShell) active lkdv-dialog-open et se ferme via Échap et clic backdrop', async () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <CommunitySheetShell
        open
        onClose={onClose}
        kind="explore"
        label="Explorer la communauté"
        capsule={{
          items: [{ id: 'carnets', label: 'Carnets', icon: <span>1</span> }],
          active: 0,
          onChange: () => {},
        }}
        panes={[<div key="carnets">Contenu Explorer</div>]}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Explorer la communauté' })).toBeTruthy();
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    // Fermeture via Échap
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    // Fermeture via clic sur le backdrop
    const backdrop = screen.getByTestId('communaute-v2-explore');
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(2);

    // Nettoyage complet à la fermeture
    rerender(
      <CommunitySheetShell
        open={false}
        onClose={onClose}
        kind="explore"
        label="Explorer la communauté"
        capsule={{
          items: [{ id: 'carnets', label: 'Carnets', icon: <span>1</span> }],
          active: 0,
          onChange: () => {},
        }}
        panes={[<div key="carnets">Contenu Explorer</div>]}
      />,
    );
    await waitFor(() => {
      expect(document.body.classList.contains('lkdv-dialog-open')).toBe(false);
    });
  });

  it('montage simultané parent + enfant (DiscoveryActivitiesHubDrawer → DiscoveryActivityDrawer) : Échap ferme l’enfant sans être avalé par le parent', async () => {
    const onCloseHub = vi.fn();
    const originalFetch = global.fetch;
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        items: [],
        activity: {
          id: 'act-1',
          title: 'Cascade du Hérisson',
          type: 'cascade',
          lat: 46.61,
          lon: 5.87,
          location_label: 'Jura',
          description: 'Site naturel remarquable',
          score: 12,
          user_vote: 0,
          photos: [],
          revisions: [],
          tips: [],
        },
      }),
    })) as unknown as typeof fetch;

    try {
      render(
        <DiscoveryActivitiesHubDrawer
          open
          onClose={onCloseHub}
          initialActivityId="act-1"
          initialActivity={{
            id: 'act-1',
            title: 'Cascade du Hérisson',
            activityType: 'baignade',
            lat: 46.61,
            lon: 5.87,
            locationLabel: 'Jura',
            summary: 'Site naturel remarquable',
            score: 12,
            upvotes: 12,
            downvotes: 0,
            verificationStatus: 'verified',
            difficulty: 'easy',
            recommendedGearIds: [],
            tags: [],
            bestSeasons: [],
            createdAt: '2026-01-01T00:00:00.000Z',
          } as never}
        />,
      );

      expect(document.body.classList.contains('lkdv-dialog-open')).toBe(true);
      expect(overlayStack.getSnapshot().count).toBe(1);

      // Échap ferme l'activité enfant (et appelle onCloseHub car ouvert directement sur une activité)
      fireEvent.keyDown(window, { key: 'Escape' });
      await waitFor(() => {
        expect(onCloseHub).toHaveBeenCalledTimes(1);
      });
    } finally {
      global.fetch = originalFetch;
    }
  });
});
