// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Catalog } from '../src/catalog/main';
import { SCREEN_META } from '../src/screens/meta';
import { useDemo, INITIAL } from '../src/core/store';

let host: HTMLDivElement;
let root: Root;
const button = (label: string) => [...host.querySelectorAll('button')].find(x => x.textContent?.trim() === label)!;
beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class {observe() {} disconnect() {}});
  host = document.createElement('div');
  document.body.append(host);
  useDemo.setState({ prefs: { ...INITIAL.prefs } });
  root = createRoot(host);
  await act(async () => {root.render(<Catalog />);});
});
afterEach(async () => {
  await act(async () => {root.unmount();});
  host.remove();
  vi.unstubAllGlobals();
});

describe('Catalogue LKDV', () => {
  it('référence chaque écran enregistré sans dupliquer les entrées', () => {
    const links = [...host.querySelectorAll<HTMLAnchorElement>('.catalog-routes a')];
    expect(links.length).toBe(SCREEN_META.length);
    expect(new Set(links.map(x => x.href)).size).toBe(SCREEN_META.length);
  });
  it('la démo du bouton compte une action et bloque l’état occupé', async () => {
    await act(async () => {button('Tester l’action').click();});
    expect(host.querySelector('output')?.textContent).toBe('1 action(s)');
    const checkbox = [...host.querySelectorAll('label')].find(x => x.textContent?.trim() === 'Occupé')!.querySelector('input')!;
    await act(async () => {checkbox.click();});
    expect(button('Tester l’action').disabled).toBe(true);
    expect(button('Tester l’action').getAttribute('aria-busy')).toBe('true');
  });
  it('le choix de preuve change le statut sans ambiguïté', async () => {
    const control = [...host.querySelectorAll('label')].find(x => x.textContent?.startsWith('Statut'))!.querySelector('select')!;
    await act(async () => {control.value='unknown';control.dispatchEvent(new Event('change', { bubbles: true }));});
    expect(host.querySelector('[data-testid="evidence-unknown"]')?.textContent).toContain('Inconnu');
  });
  it('le mode réduit est appliqué et Échap ferme la feuille modale', async () => {
    const checkbox = [...host.querySelectorAll('label')].find(x => x.textContent?.trim() === 'Mouvement réduit')!.querySelector('input')!;
    await act(async () => {checkbox.click();});
    expect(host.querySelector('main')?.getAttribute('data-motion')).toBe('reduced');
    await act(async () => {button('Ouvrir la feuille').click();});
    expect(host.querySelector('[role=dialog]')).not.toBeNull();
    await act(async () => {window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));});
    expect(host.querySelector('[role=dialog]')).toBeNull();
  });
});
