// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bank } from '@/design/bank';
import { DURATION, PRESS_SCALE, SPRINGS } from '@/design/motion';
import { SheetPresence, type SheetPresenceState } from '@/components/ui/drawer/SheetPresence';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Source unique Motion — bank.ts & motion.ts', () => {
  it('aligne DURATION de motion.ts exactement sur bank.motion.duration (100/200/300/450)', () => {
    expect(bank.motion.duration).toEqual({
      instant: '100ms',
      fast: '200ms',
      med: '300ms',
      slow: '450ms',
    });

    expect(DURATION.instant).toBe(100);
    expect(DURATION.fast).toBe(200);
    expect(DURATION.med).toBe(300);
    expect(DURATION.base).toBe(300);
    expect(DURATION.slow).toBe(450);
  });

  it('expose les ressorts canoniques sheet, tabbar, tactile et gentle dans bank.motion.springs et motion.ts', () => {
    const springs = bank.motion.springs;
    expect(springs).toBeDefined();
    expect(SPRINGS).toBe(springs);

    for (const key of ['sheet', 'tabbar', 'tactile', 'gentle'] as const) {
      expect(springs[key]).toEqual(
        expect.objectContaining({
          type: 'spring',
          stiffness: expect.any(Number),
          damping: expect.any(Number),
          mass: expect.any(Number),
        }),
      );
    }

    expect(bank.motion.pressScale).toBe(0.97);
    expect(PRESS_SCALE).toBe(0.97);
  });

  it('retire les mode="wait" bloquants des 4 composants cibles', () => {
    const files = [
      'src/components/carnet/v2/CarnetDrawerMotion.tsx',
      'src/components/clubs/drawer/ClubDrawerMotion.tsx',
      'src/features/explorer-v2/redesign/ExplorerSummarySheet.tsx',
      'src/features/hub/cockpit/HubWeatherTile.tsx',
    ];

    for (const file of files) {
      const content = readFileSync(join(process.cwd(), file), 'utf8');
      expect(content, `${file} ne doit plus utiliser mode="wait"`).not.toContain('mode="wait"');
    }
  });
});

describe('SheetPresence — machine à états opening → open → closing', () => {
  it('garde l’enfant monté pendant la durée de sortie avant démontage', () => {
    vi.useFakeTimers();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: false }),
    });

    const onExited = vi.fn();
    const renderChild = (state: SheetPresenceState) =>
      React.createElement(
        'div',
        { 'data-testid': 'sheet-child', 'data-state': state },
        'Contenu',
      );

    const { rerender } = render(
      React.createElement(
        SheetPresence,
        { open: true, exitMs: 220, onExited },
        renderChild,
      ),
    );

    expect(screen.getByTestId('sheet-child')).toBeTruthy();

    rerender(
      React.createElement(
        SheetPresence,
        { open: false, exitMs: 220, onExited },
        renderChild,
      ),
    );

    const closingNode = screen.getByTestId('sheet-child');
    expect(closingNode.getAttribute('data-state')).toBe('closing');
    expect(onExited).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(screen.getByTestId('sheet-child')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(80);
    });
    expect(screen.queryByTestId('sheet-child')).toBeNull();
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it('démonte immédiatement quand prefers-reduced-motion est actif', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: true }),
    });

    const { rerender } = render(
      React.createElement(
        SheetPresence,
        { open: true, exitMs: 220 },
        React.createElement('div', { 'data-testid': 'sheet-child-rm' }, 'Contenu'),
      ),
    );

    expect(screen.getByTestId('sheet-child-rm')).toBeTruthy();

    rerender(
      React.createElement(
        SheetPresence,
        { open: false, exitMs: 220 },
        React.createElement('div', { 'data-testid': 'sheet-child-rm' }, 'Contenu'),
      ),
    );

    expect(screen.queryByTestId('sheet-child-rm')).toBeNull();
  });
});
