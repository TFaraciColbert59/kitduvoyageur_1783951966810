// @vitest-environment jsdom
import React, { Profiler } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OverlaySheet } from '../OverlaySheet';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('OverlaySheet — zéro layout thrashing au scroll interne', () => {
  it('ne déclenche aucun re-render ni mesure DOM lors de 20 événements scroll sur un conteneur enfant', () => {
    const card = document.createElement('div');
    card.id = 'card';
    const rectSpy = vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 390,
      height: 844,
      right: 390,
      bottom: 844,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    document.body.appendChild(card);

    let overlayRenderCount = 0;
    const onRender: React.ProfilerOnRenderCallback = () => {
      overlayRenderCount += 1;
    };

    render(
      <Profiler id="overlay-sheet" onRender={onRender}>
        <OverlaySheet title="Test perf" onClose={() => {}}>
          <div data-testid="inner-scroll" style={{ overflowY: 'auto', height: 300 }}>
            <div style={{ height: 1200 }}>Contenu long</div>
          </div>
        </OverlaySheet>
      </Profiler>,
    );

    const rendersAfterMount = overlayRenderCount;
    const readsAfterMount = rectSpy.mock.calls.length;
    const scroller = screen.getByTestId('inner-scroll');

    act(() => {
      for (let i = 1; i <= 20; i += 1) {
        scroller.scrollTop = i * 24;
        fireEvent.scroll(scroller);
      }
    });

    // Zéro re-render supplémentaire et zéro getBoundingClientRect sur scroll interne
    expect(overlayRenderCount - rendersAfterMount).toBe(0);
    expect(rectSpy.mock.calls.length - readsAfterMount).toBe(0);
  });
});
