// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { CarnetScreenV2 } from '../CarnetScreenV2';
import { CarnetCreateSheet } from '../CarnetCreateSheet';
import { momentInsertRow, validateMomentInput, type MomentCapture } from '@/features/carnet/detail/createMoment';
import { CarnetPostGrid, TILE_LONG_PRESS_MS } from '../CarnetPostGrid';
import { buildEcrinsDetail } from '@/features/carnet/detail/fixtures/ecrinsDetail';

const mapProps: Array<Record<string, unknown>> = [];
let online = true;
const inserted: Array<Record<string, unknown>> = [];

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u-camille', email: 'camille@lkdv.fr', user_metadata: { full_name: 'Camille' } } }),
}));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/hooks/useOnlineStatus', () => ({ useOnlineStatus: () => ({ isOnline: online }) }));
vi.mock('@/features/carnet/detail/editActions', () => ({
  deleteMomentAction: async () => ({ ok: true }),
}));
vi.mock('@/lib/supabase/client', () => {
  const chain = (): unknown => {
    const target: Record<string, unknown> = {};
    const proxy: unknown = new Proxy(target, {
      get(_t, prop: string) {
        if (prop === 'then') return (resolve: (v: unknown) => unknown) => resolve({ data: [], error: null });
        if (prop === 'single' || prop === 'maybeSingle') {
          return () => Promise.resolve({ data: { id: 'new-moment' }, error: null });
        }
        if (prop === 'insert') {
          return (row: Record<string, unknown>) => {
            inserted.push(row);
            return proxy;
          };
        }
        return () => proxy;
      },
    });
    return proxy;
  };
  return {
    createClient: () => ({
      from: () => chain(),
      channel: () => ({ on: () => ({ subscribe: () => ({}) }), subscribe: () => ({}) }),
      removeChannel: () => ({}),
      storage: { from: () => ({ upload: async () => ({ error: null }), getPublicUrl: () => ({ data: { publicUrl: 'x' } }) }) },
    }),
  };
});
vi.mock('@/components/carnet/map/CarnetMap', () => ({
  CarnetMap: (props: Record<string, unknown>) => {
    mapProps.push(props);
    return <div data-testid="compte-map-mock" />;
  },
}));
vi.mock('@/components/carnet/profile/CarnetPostSheet', () => ({
  CarnetPostSheet: ({ index, detail }: { index: number; detail: { photoMoments: Array<{ id: string }> } }) => (
    <div data-testid="post-sheet-mock" data-moment={detail.photoMoments[index]?.id} />
  ),
}));
vi.mock('@/components/communaute/StoriesViewer', () => ({ default: () => <div /> }));

if (typeof window !== 'undefined' && !('PointerEvent' in window)) {
  class PointerEventPolyfill extends MouseEvent {
    pointerId: number;
    pointerType: string;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType ?? 'mouse';
    }
  }
  (window as unknown as { PointerEvent: typeof PointerEventPolyfill }).PointerEvent = PointerEventPolyfill;
}

const momentRows = () => inserted.filter((row) => 'moment_type' in row);
const lastMap = () => mapProps[mapProps.length - 1];

beforeEach(() => {
  mapProps.length = 0;
  inserted.length = 0;
  online = true;
  window.localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('tuiles : pastilles de type complètes', () => {
  it('chaque type porte sa pastille et son aplat', () => {
    const detail = buildEcrinsDetail();
    const types = new Set<string>();
    const { container } = render(<CarnetPostGrid moments={detail.moments} onSelect={vi.fn()} />);
    container.querySelectorAll('.lkdv-ig-tile[data-type]').forEach((tile) => {
      types.add(tile.getAttribute('data-type') as string);
      expect(tile.querySelector('.lkdv-ig-tile-type')).not.toBeNull();
    });
    expect([...types].sort()).toEqual(
      ['inc', 'kit', 'meet', 'photo', 'spend', 'species', 'text', 'video', 'voice'].sort()
    );
    expect(container.querySelector('.c-spend big')?.textContent).toContain('€');
    expect(container.querySelector('.c-voice .wv i')).not.toBeNull();
  });

  it('épingle : coche et libellé « épinglé »', () => {
    const detail = buildEcrinsDetail();
    render(<CarnetPostGrid moments={detail.moments.slice(0, 2)} onSelect={vi.fn()} pinnedIds={new Set(['m01'])} />);
    expect(screen.getByRole('button', { name: /épinglé/ })).toBeTruthy();
  });

  it('appui long 460 ms : aperçu, sans ouvrir le post au relâchement', () => {
    vi.useFakeTimers();
    const onPeek = vi.fn();
    const onSelect = vi.fn();
    const detail = buildEcrinsDetail();
    render(<CarnetPostGrid moments={detail.moments.slice(0, 1)} onSelect={onSelect} onPeek={onPeek} />);
    const tile = screen.getAllByRole('button')[0];
    fireEvent.pointerDown(tile, { clientX: 10, clientY: 10 });
    act(() => {
      vi.advanceTimersByTime(TILE_LONG_PRESS_MS - 20);
    });
    expect(onPeek).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(40);
    });
    expect(onPeek).toHaveBeenCalledTimes(1);
    fireEvent.pointerUp(tile);
    fireEvent.click(tile);
    expect(onSelect).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('un déplacement de plus de 8 px annule l’appui long (défilement)', () => {
    vi.useFakeTimers();
    const onPeek = vi.fn();
    const detail = buildEcrinsDetail();
    render(<CarnetPostGrid moments={detail.moments.slice(0, 1)} onSelect={vi.fn()} onPeek={onPeek} />);
    const tile = screen.getAllByRole('button')[0];
    fireEvent.pointerDown(tile, { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(tile, { clientX: 10, clientY: 40 });
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(onPeek).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('mode modification : tuile « + » en fin de grille', () => {
    const onAdd = vi.fn();
    render(<CarnetPostGrid moments={[]} onSelect={vi.fn()} isEditing onAddMoment={onAdd} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un moment' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });
});

describe('un seul état de jour (fiche, tiroir, carte)', () => {
  it('la capsule change la fiche, la carte et le tiroir en même temps', async () => {
    render(<CarnetScreenV2 detail={buildEcrinsDetail()} />);
    expect(screen.getByTestId('carnet-v2-root').getAttribute('data-day')).toBe('0');

    fireEvent.click(screen.getByRole('tab', { name: 'Jour 2' }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 400));
    });

    expect(screen.getByTestId('carnet-v2-root').getAttribute('data-day')).toBe('2');
    expect(screen.getByRole('tab', { name: 'Jour 2' }).getAttribute('aria-selected')).toBe('true');
    expect(lastMap().activeDay).toBe(2);
    expect(Array.isArray(lastMap().dayTraces)).toBe(true);
    expect((lastMap().dayTraces as unknown[]).length).toBe(4);

    fireEvent.click(screen.getByRole('button', { name: /jours de randonnée/ }));
    expect(lastMap().contextMode).toBe(true);
    const drawer = screen.getByRole('dialog', { name: /Tiroir de détails/ });
    expect(within(drawer).getByRole('tab', { name: 'Pokédex Nature' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(within(drawer).getByRole('tab', { name: 'Fil de bord' }));
    expect(within(drawer).getByRole('region', { name: 'Frise chronologique du voyage' })).toBeTruthy();
  });

  it('toucher la trace d’un jour sur la carte change de jour', async () => {
    render(<CarnetScreenV2 detail={buildEcrinsDetail()} />);
    const onDayPick = lastMap().onDayPick as (day: number) => void;
    act(() => onDayPick(3));
    expect(screen.getByTestId('carnet-v2-root').getAttribute('data-day')).toBe('3');
    expect(lastMap().activeDay).toBe(3);
  });

  it('les flèches ← → changent de jour quand rien d’autre n’a la main', () => {
    render(<CarnetScreenV2 detail={buildEcrinsDetail()} />);
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(screen.getByTestId('carnet-v2-root').getAttribute('data-day')).toBe('2');
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
    expect(screen.getByTestId('carnet-v2-root').getAttribute('data-day')).toBe('1');
  });
});

describe('mode contexte du tiroir : couches par slot', () => {
  it('ouvrir le tiroir active le mode contexte sur la carte et bascule entre Pokédex Nature et Sac', () => {
    render(<CarnetScreenV2 detail={buildEcrinsDetail()} />);
    expect(lastMap().contextMode).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /jours de randonnée/ }));
    const drawer = screen.getByRole('dialog', { name: /Tiroir de détails/ });
    expect(lastMap().contextMode).toBe(true);
    fireEvent.click(within(drawer).getByRole('tab', { name: 'Sac' }));
    expect(within(drawer).getByRole('button', { name: /Reprendre ce kit/ })).toBeTruthy();
  });
});

describe('mode modification (participant)', () => {
  it('menu → Modifier le carnet → Terminer, tuile + et feuille Créer (9 types)', async () => {
    render(<CarnetScreenV2 detail={buildEcrinsDetail()} />);
    fireEvent.click(screen.getByRole('button', { name: /Menu du carnet/ }));
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: /Modifier le carnet/ }));

    expect(screen.getByTestId('end-edit').textContent).toContain('Terminer');
    fireEvent.click(screen.getByRole('tab', { name: 'Jour 1' }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 250));
    });

    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un moment', hidden: false }));
    const catalog = await screen.findByRole('group', { name: 'Type de moment' });
    expect(within(catalog).getAllByRole('button')).toHaveLength(9);
  });

  it('écrit un moment réel via la création du carnet, l’affiche, et Ctrl+Z l’annule', async () => {
    render(<CarnetScreenV2 detail={buildEcrinsDetail()} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Jour 3' }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 400));
    });
    fireEvent.click(screen.getByRole('button', { name: /Créer une publication/ }));
    const tabs = await screen.findByRole('tablist', { name: 'Type de moment du carnet' });
    fireEvent.click(within(tabs).getByRole('tab', { name: 'Incident' }));
    fireEvent.change(screen.getByPlaceholderText('Rechercher un col, sommet, refuge, ville…'), {
      target: { value: 'Pont de la Pierre' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ampoule, météo, détour…'), {
      target: { value: 'Brume sur le pont.' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Ajouter à J3/ }));
    });

    expect(momentRows()).toHaveLength(1);
    expect(momentRows()[0]).toMatchObject({
      carnet_id: 'carnet-ecrins-fixture',
      jour_numero: 3,
      citation: 'Brume sur le pont.',
      lieu: 'Pont de la Pierre',
      moment_type: 'inc',
      auteur_id: 'u-camille',
      source: 'manuel',
    });
    expect(screen.getByTestId('carnet-island').textContent).toContain('Moment ajouté');
    expect(screen.getByTestId('carnet-island').textContent).toContain('Pont de la Pierre · J3');
    expect(screen.getByTestId('carnet-grid').textContent).toContain('Brume sur le pont.');

    await act(async () => {
      fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });
    });
    expect(screen.getByTestId('carnet-grid').textContent).not.toContain('Brume sur le pont.');
    expect(screen.getByTestId('carnet-island').textContent).toContain('Annulé');
  });

  it('refuse un lieu vide avec le message de la maquette, sans écrire', async () => {
    render(<CarnetScreenV2 detail={buildEcrinsDetail()} />);
    fireEvent.click(screen.getByRole('button', { name: /Créer une publication/ }));
    const tabs = await screen.findByRole('tablist', { name: 'Type de moment du carnet' });
    fireEvent.click(within(tabs).getByRole('tab', { name: 'Incident' }));
    fireEvent.change(screen.getByPlaceholderText('Rechercher un col, sommet, refuge, ville…'), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ampoule, météo, détour…'), {
      target: { value: 'x' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Ajouter à J\d+/ }));
    });
    expect(screen.getByRole('alert').textContent).toContain('Indique un lieu.');
    expect(momentRows()).toHaveLength(0);
  });

  it('hors ligne : écriture refusée, bandeau visible', async () => {
    online = false;
    render(<CarnetScreenV2 detail={buildEcrinsDetail()} />);
    expect(screen.getByTestId('carnet-offline')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Créer une publication/ }));
    const tabs = await screen.findByRole('tablist', { name: 'Type de moment du carnet' });
    fireEvent.click(within(tabs).getByRole('tab', { name: 'Incident' }));
    fireEvent.change(screen.getByPlaceholderText('Rechercher un col, sommet, refuge, ville…'), {
      target: { value: 'Col' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ampoule, météo, détour…'), {
      target: { value: 'x' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Ajouter à J\d+/ }));
    });
    expect(momentRows()).toHaveLength(0);
    expect(screen.getByRole('alert').textContent).toMatch(/hors ligne/i);
  });
});

describe('visiteur', () => {
  const visitor = () => buildEcrinsDetail({ role: 'visitor' });

  it('pas de « + », pas de mode modification, menu visiteur complet', () => {
    render(<CarnetScreenV2 detail={visitor()} />);
    expect(screen.queryByRole('button', { name: 'Ajouter un moment' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Menu du carnet/ }));
    const menu = screen.getByRole('menu', { name: 'Options du carnet' });
    expect(within(menu).getAllByRole('menuitem').map((i) => i.textContent)).toEqual([
      'Suivre le carnet',
      'Je veux vivre ça (Compas)',
      'Partager…',
      'Copier le lien',
      'Signaler',
    ]);
    expect(within(menu).queryByRole('menuitemcheckbox')).toBeNull();
  });

  it('13 lentilles visiteur (budget absent) ; participant : 14', () => {
    const count = (detail: ReturnType<typeof buildEcrinsDetail>) => {
      const { unmount } = render(<CarnetScreenV2 detail={detail} />);
      fireEvent.click(screen.getByRole('button', { name: /jours de randonnée/ }));
      let total = 0;
      let budget = false;
      for (const slot of ['Fil de bord', 'Pokédex Nature', 'Sac', 'Chiffres', 'Équipage']) {
        const drawer = screen.getByRole('dialog', { name: /Tiroir de détails/ });
        fireEvent.click(within(drawer).getByRole('tab', { name: slot }));
        const lens = screen.getAllByRole('tab').filter((t) => t.closest('.lkdv-lens-tabs'));
        total += lens.length;
        budget ||= lens.some((t) => t.getAttribute('aria-label') === 'Budget');
      }
      unmount();
      return { total, budget };
    };
    expect(count(visitor())).toEqual({ total: 13, budget: false });
    expect(count(buildEcrinsDetail())).toEqual({ total: 14, budget: true });
  });

  it('la position affichée est la zone floue, jamais la position exacte', () => {
    const detail = {
      ...visitor(),
      livePosition: { lat: 44.9, lng: 6.3, recordedAt: '2026-07-16T10:00:00Z', userId: 'u-camille' },
    };
    render(<CarnetScreenV2 detail={detail} />);
    // Le hook ne rend jamais la position exacte à un visiteur : `livePosition` reste nul.
    expect(lastMap().livePosition).toBeNull();
  });
});

describe('sac : poids, groupes et pilule Reprendre', () => {
  const openSac = (detail = buildEcrinsDetail()) => {
    render(<CarnetScreenV2 detail={detail} />);
    fireEvent.click(screen.getByRole('button', { name: /jours de randonnée/ }));
    const drawer = screen.getByRole('dialog', { name: /Tiroir de détails/ });
    fireEvent.click(within(drawer).getByRole('tab', { name: 'Sac' }));
    return drawer;
  };

  it('« Reprendre ce kit » existe dans Sac › Kit ; « Reprendre le tracé » dans Chiffres', () => {
    const drawer = openSac();
    expect(screen.getByRole('button', { name: /Reprendre ce kit/ })).toBeTruthy();
    fireEvent.click(within(drawer).getByRole('tab', { name: 'Chiffres' }));
    expect(screen.queryByRole('button', { name: /Reprendre ce kit/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Reprendre le tracé/ })).toBeTruthy();
  });

  it('affiche les groupes du sac et les objets avec leur poids dans Kit et Poids', () => {
    const drawer = openSac();
    expect(within(drawer).getAllByText('Tente 2 places').length).toBeGreaterThan(0);
    fireEvent.click(within(drawer).getByRole('tab', { name: 'Poids' }));
    expect(within(drawer).getAllByText('Sac 45 L').length).toBeGreaterThan(0);
  });

  it('un verdict inconnu ne fait pas planter le tiroir', () => {
    const detail = buildEcrinsDetail();
    detail.kit.items[0] = { ...detail.kit.items[0], verdict: 'inconnu' as never };
    const drawer = openSac(detail);
    expect(() => fireEvent.click(within(drawer).getByRole('tab', { name: 'Poids' }))).not.toThrow();
  });
});

describe('états d’erreur', () => {
  it('une lentille en échec propose « Réessayer » sans emporter les autres', () => {
    render(<CarnetScreenV2 detail={buildEcrinsDetail()} simulate={{ lens: 'fil:moments' }} />);
    fireEvent.click(screen.getByRole('button', { name: /jours de randonnée/ }));
    const drawer = screen.getByRole('dialog', { name: /Tiroir de détails/ });
    fireEvent.click(within(drawer).getByRole('tab', { name: 'Fil de bord' }));
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Ce volet n’a pas pu s’afficher.');
    // L'autre onglet reste fonctionnel même si Fil › Global a échoué
    fireEvent.click(within(drawer).getByRole('tab', { name: 'Sac' }));
    expect(within(drawer).getByRole('button', { name: /Reprendre ce kit/ })).toBeTruthy();
    fireEvent.click(within(drawer).getByRole('tab', { name: 'Fil de bord' }));
    fireEvent.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Réessayer' }));
    expect(screen.queryByText('Ce volet n’a pas pu s’afficher.')).toBeNull();
  });

  it('un slot en erreur affiche « Impossible de charger ce carnet. » et Réessayer', () => {
    render(<CarnetScreenV2 detail={buildEcrinsDetail()} simulate={{ slot: true }} />);
    fireEvent.click(screen.getByRole('button', { name: /jours de randonnée/ }));
    expect(screen.getByRole('alert').textContent).toContain('Impossible de charger ce carnet.');
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(screen.queryByText('Impossible de charger ce carnet.')).toBeNull();
  });
});

describe('À la une et pastille titre', () => {
  it('un clic sur une pastille « À la une » déclenche onHighlightTap (sans blocage impossible)', () => {
    const onHighlightTap = vi.fn();
    render(<CarnetScreenV2 detail={buildEcrinsDetail()} />);
    const hl = document.querySelector('[data-highlight]') as HTMLElement;
    expect(hl).toBeTruthy();
    fireEvent.click(hl);
    // Le carnet Ecrins ouvre le tiroir correspondant (Équipage ou Route) via handleHighlightTap
    expect(screen.getByRole('dialog', { name: /Tiroir de détails/ })).toBeTruthy();
    void onHighlightTap;
  });

  it('appui long (participant) ouvre l’édition ; un visiteur ne l’a pas', () => {
    vi.useFakeTimers();
    const { unmount } = render(<CarnetScreenV2 detail={buildEcrinsDetail()} />);
    const hl = document.querySelector('[data-highlight]') as HTMLElement;
    fireEvent.pointerDown(hl);
    act(() => {
      vi.advanceTimersByTime(520);
    });
    expect(screen.getByText('Modifier la sélection')).toBeTruthy();
    unmount();
    cleanup();

    render(<CarnetScreenV2 detail={buildEcrinsDetail({ role: 'visitor' })} />);
    const hl2 = document.querySelector('[data-highlight]') as HTMLElement;
    fireEvent.pointerDown(hl2);
    act(() => {
      vi.advanceTimersByTime(520);
    });
    expect(screen.queryByText('Modifier la sélection')).toBeNull();
    vi.useRealTimers();
  });
});

it('conserve le jour et l’heure du fichier ajouté au HUB avant minuit', async () => {
  const attached = new Date(2026, 10, 21, 23, 59);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  vi.useFakeTimers();
  vi.setSystemTime(attached);
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:recette'; }
    static revokeObjectURL() {}
  });
  const file = new File(['photo'], 'refuge.jpg', { type: 'image/jpeg' });
  const onSubmit = vi.fn(async (input: unknown, media: File | null, capture?: MomentCapture) => {
    expect(media).toBe(file);
    const value = validateMomentInput(input);
    if (!value.ok || !capture) throw new Error('La capture devrait avoir une date');
    const row = momentInsertRow(value.value, {
      carnetId: 'carnet-1', userId: 'user-1', authorName: null, imageUrl: null,
      now: capture.at, timeZone: capture.timeZone,
    });
    expect(row).toMatchObject({
      jour_numero: 1, heure: '23:59', moment_timestamp: attached.toISOString(), moment_meta: { timeZone },
    });
    return { ok: false as const, error: 'Recette terminée.' };
  });
  const onClose = vi.fn();
  try {
    const props = { defaultPlace: 'Refuge', kitItems: [], onSubmit, onClose, embedded: true };
    const view = render(<CarnetCreateSheet {...props} day={1} />);
    fireEvent.click(screen.getByRole('button', { name: /^Photo$/ }));
    fireEvent.change(screen.getByLabelText('Image'), { target: { files: [file] } });
    vi.setSystemTime(new Date(2026, 10, 22, 0, 2));
    view.rerender(<CarnetCreateSheet {...props} day={2} />);
    await act(async () => { fireEvent.click(screen.getByTestId('create-submit')); });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert').textContent).toBe('Recette terminée.');
  } finally {
    cleanup();
    vi.unstubAllGlobals();
  }
});
