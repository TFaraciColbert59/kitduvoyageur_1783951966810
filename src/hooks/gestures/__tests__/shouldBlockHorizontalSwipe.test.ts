// @vitest-environment jsdom
import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { shouldBlockHorizontalSwipe } from '../shouldBlockHorizontalSwipe';
import { LensPager } from '@/components/ui/drawer/LensPager';

class PointerEventPolyfill extends window.MouseEvent {
  pointerId: number;

  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 0;
  }
}

beforeEach(() => {
  (window as unknown as { PointerEvent: typeof PointerEvent }).PointerEvent =
    PointerEventPolyfill as unknown as typeof PointerEvent;
});

afterEach(() => {
  cleanup();
  document.body.classList.remove('lkdv-dialog-open');
  document.body.innerHTML = '';
});

describe('shouldBlockHorizontalSwipe', () => {
  it('retourne false pour null ou un élément libre (texte / carte)', () => {
    expect(shouldBlockHorizontalSwipe(null, -80)).toBe(false);

    const card = document.createElement('div');
    const text = document.createElement('p');
    text.textContent = 'Texte libre';
    card.appendChild(text);
    document.body.appendChild(card);

    expect(shouldBlockHorizontalSwipe(text, -80)).toBe(false);
    expect(shouldBlockHorizontalSwipe(card, 80)).toBe(false);
  });

  it('bloque sur [data-no-swipe] et ses descendants', () => {
    const wrapper = document.createElement('div');
    wrapper.setAttribute('data-no-swipe', '');
    const child = document.createElement('span');
    wrapper.appendChild(child);
    document.body.appendChild(wrapper);

    expect(shouldBlockHorizontalSwipe(wrapper, -60)).toBe(true);
    expect(shouldBlockHorizontalSwipe(child, 60)).toBe(true);
    expect(shouldBlockHorizontalSwipe(child, 0)).toBe(true);
  });

  it('bloque sur [data-hscroll] et ses descendants', () => {
    const rail = document.createElement('div');
    rail.setAttribute('data-hscroll', '');
    const item = document.createElement('button');
    rail.appendChild(item);
    document.body.appendChild(rail);

    expect(shouldBlockHorizontalSwipe(rail, -60)).toBe(true);
    expect(shouldBlockHorizontalSwipe(item, 60)).toBe(true);
  });

  it('bloque sur input[type="range"] et [role="slider"]', () => {
    const range = document.createElement('input');
    range.type = 'range';
    const slider = document.createElement('div');
    slider.setAttribute('role', 'slider');
    const thumb = document.createElement('span');
    slider.appendChild(thumb);
    document.body.append(range, slider);

    expect(shouldBlockHorizontalSwipe(range, -50)).toBe(true);
    expect(shouldBlockHorizontalSwipe(slider, 50)).toBe(true);
    expect(shouldBlockHorizontalSwipe(thumb, -50)).toBe(true);
  });

  it('bloque sur .maplibregl-canvas', () => {
    const canvas = document.createElement('canvas');
    canvas.className = 'maplibregl-canvas';
    document.body.appendChild(canvas);

    expect(shouldBlockHorizontalSwipe(canvas, -90)).toBe(true);
    expect(shouldBlockHorizontalSwipe(canvas, 90)).toBe(true);
  });

  it('bloque sur un conteneur overflow-x: auto uniquement s’il reste du scroll dans la direction dx', () => {
    const scroller = document.createElement('div');
    scroller.style.overflowX = 'auto';
    const child = document.createElement('div');
    scroller.appendChild(child);
    document.body.appendChild(scroller);

    Object.defineProperty(scroller, 'clientWidth', { configurable: true, value: 200 });
    Object.defineProperty(scroller, 'scrollWidth', { configurable: true, value: 500 });

    // Au début (scrollLeft = 0) :
    // - swipe vers la gauche (dx < 0) → scroll vers la droite possible → bloque
    // - swipe vers la droite (dx > 0) → déjà au bord gauche → ne bloque pas
    scroller.scrollLeft = 0;
    expect(shouldBlockHorizontalSwipe(child, -60)).toBe(true);
    expect(shouldBlockHorizontalSwipe(child, 60)).toBe(false);

    // Au milieu (scrollLeft = 150) : bloque dans les deux sens
    scroller.scrollLeft = 150;
    expect(shouldBlockHorizontalSwipe(child, -60)).toBe(true);
    expect(shouldBlockHorizontalSwipe(child, 60)).toBe(true);

    // À la fin (scrollLeft = 300) :
    // - swipe vers la gauche (dx < 0) → déjà au bord droit → ne bloque pas
    // - swipe vers la droite (dx > 0) → scroll vers la gauche possible → bloque
    scroller.scrollLeft = 300;
    expect(shouldBlockHorizontalSwipe(child, -60)).toBe(false);
    expect(shouldBlockHorizontalSwipe(child, 60)).toBe(true);
  });

  it('respecte body.lkdv-dialog-open uniquement quand respectDialogOpen est true', () => {
    const free = document.createElement('p');
    document.body.appendChild(free);

    document.body.classList.add('lkdv-dialog-open');
    expect(shouldBlockHorizontalSwipe(free, -80)).toBe(false);
    expect(shouldBlockHorizontalSwipe(free, -80, { respectDialogOpen: false })).toBe(false);
    expect(shouldBlockHorizontalSwipe(free, -80, { respectDialogOpen: true })).toBe(true);

    document.body.classList.remove('lkdv-dialog-open');
    expect(shouldBlockHorizontalSwipe(free, -80, { respectDialogOpen: true })).toBe(false);
  });
});

describe('Review Focus #5 — arbitrage swipe dans LensPager', () => {
  function DrawerLikeHarness() {
    const [index, setIndex] = useState(0);
    return React.createElement(
      LensPager,
      { index, count: 3, onIndexChange: setIndex, label: 'Drawer test' },
      React.createElement(
        'div',
        null,
        React.createElement('input', {
          type: 'range',
          'aria-label': 'Rayon',
          'data-testid': 'range-input',
        }),
        React.createElement('canvas', {
          className: 'maplibregl-canvas',
          'data-testid': 'map-canvas',
        }),
        React.createElement(
          'div',
          { 'data-no-swipe': '', 'data-testid': 'no-swipe-zone' },
          React.createElement('span', null, 'Zone bloquée')
        ),
        React.createElement('p', { 'data-testid': 'free-zone' }, 'Zone libre du drawer')
      ),
      React.createElement('div', null, 'Lentille 1'),
      React.createElement('div', null, 'Lentille 2')
    );
  }

  function swipeOn(target: Element, startX: number, endX: number, pointerId = 1) {
    fireEvent.pointerDown(target, { pointerId, button: 0, clientX: startX, clientY: 100 });
    fireEvent.pointerMove(target, { pointerId, clientX: endX, clientY: 102 });
    fireEvent.pointerUp(target, { pointerId, clientX: endX, clientY: 102 });
  }

  it('bloque le changement de lentille depuis input[type="range"], .maplibregl-canvas et [data-no-swipe], mais laisse swiper les zones libres', () => {
    render(React.createElement(DrawerLikeHarness));
    const pager = document.querySelector('.lkdv-lens-pager') as HTMLElement;

    swipeOn(screen.getByTestId('range-input'), 240, 120, 1);
    expect(pager.getAttribute('data-lens-index')).toBe('0');

    swipeOn(screen.getByTestId('map-canvas'), 240, 120, 2);
    expect(pager.getAttribute('data-lens-index')).toBe('0');

    swipeOn(screen.getByTestId('no-swipe-zone'), 240, 120, 3);
    expect(pager.getAttribute('data-lens-index')).toBe('0');

    swipeOn(screen.getByTestId('free-zone'), 240, 120, 4);
    expect(pager.getAttribute('data-lens-index')).toBe('1');
  });
});
