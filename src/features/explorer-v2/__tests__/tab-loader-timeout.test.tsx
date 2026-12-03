// @vitest-environment jsdom
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActivitiesRoutesLens } from '@/features/explorer-v2/redesign/lenses/ActivitiesCategoryLenses';
import { ExplorerPokedexLens } from '@/features/explorer-v2/redesign/lenses/PokedexCategoryLenses';
import {
  SafetyHazardsLens,
  SafetySurvivalLens,
  SafetyWeatherLens,
} from '@/features/explorer-v2/redesign/lenses/SafetyCategoryLenses';
import { EXPLORER_TAB_LOADER_TIMEOUT_MS } from '@/features/explorer-v2/redesign/useLoadingTimeout';

vi.mock('next/link', () => ({ default: 'a' }));

describe('Explorer V2 · 4s bounded tab loaders (Rando, Pokédex, Sécurité)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('transitions Rando tab out of Synchronisation OSM… after 4 s with a retry button', () => {
    const onRefresh = vi.fn();
    render(
      <ActivitiesRoutesLens
        group="gr"
        routes={[]}
        center={[2.633, 48.442]}
        selectedRouteId={null}
        loading
        fetchingLive
        locationLabel="Fontainebleau"
        onSelectRoute={vi.fn()}
        onFocusRouteOnMap={vi.fn()}
        onRefresh={onRefresh}
        onOpenPlanner={vi.fn()}
      />,
    );

    expect(screen.getByText('Synchronisation OSM…')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(EXPLORER_TAB_LOADER_TIMEOUT_MS + 50);
    });

    expect(screen.queryByText('Synchronisation OSM…')).toBeNull();
    expect(screen.getByText('Synchronisation OpenStreetMap interrompue')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Réessayer/i }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Synchronisation OSM…')).toBeTruthy();
  });

  it('transitions Pokédex tab out of skeleton cards after 4 s with a retry button', () => {
    const onRetry = vi.fn();
    const { container } = render(
      <ExplorerPokedexLens
        species={[]}
        kingdomFilter="all"
        rarityFilter="all"
        selectedTaxonId={null}
        loading
        onRetry={onRetry}
        onSelectSpecies={vi.fn()}
        onClearSelection={vi.fn()}
        center={[2.633, 48.442]}
      />,
    );

    expect(container.querySelector('[aria-busy="true"]')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(EXPLORER_TAB_LOADER_TIMEOUT_MS + 50);
    });

    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
    expect(screen.getByText('Chargement Pokédex temporairement indisponible')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Réessayer/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[aria-busy="true"]')).toBeTruthy();
  });

  it('transitions Sécurité & Terrain tabs (Risques, Météo, Survie) out of skeletons after 4 s', () => {
    const onRetryHazards = vi.fn();
    const onRetryWeather = vi.fn();
    const onRetrySurvival = vi.fn();

    const { container } = render(
      <>
        <SafetyHazardsLens
          hazards={null}
          kindFilter="all"
          center={[2.633, 48.442]}
          loading
          onRetry={onRetryHazards}
        />
        <SafetyWeatherLens
          weather={null}
          daylight={null}
          radarEnabled={false}
          onToggleRadar={vi.fn()}
          loading
          onRetry={onRetryWeather}
        />
        <SafetySurvivalLens
          pois={[]}
          center={[2.633, 48.442]}
          loading
          onRetry={onRetrySurvival}
        />
      </>,
    );

    expect(container.querySelectorAll('[aria-busy="true"]').length).toBe(3);

    act(() => {
      vi.advanceTimersByTime(EXPLORER_TAB_LOADER_TIMEOUT_MS + 50);
    });

    expect(container.querySelectorAll('[aria-busy="true"]').length).toBe(0);
    expect(screen.getByText('Flux risques temporairement lent')).toBeTruthy();
    expect(screen.getByText('Météo locale temporairement indisponible')).toBeTruthy();
    expect(screen.getByText('Points eau & secours temporairement indisponibles')).toBeTruthy();

    const retryButtons = screen.getAllByRole('button', { name: 'Réessayer' });
    expect(retryButtons).toHaveLength(3);
    retryButtons.forEach((btn) => fireEvent.click(btn));
    expect(onRetryHazards).toHaveBeenCalledTimes(1);
    expect(onRetryWeather).toHaveBeenCalledTimes(1);
    expect(onRetrySurvival).toHaveBeenCalledTimes(1);
  });
});
