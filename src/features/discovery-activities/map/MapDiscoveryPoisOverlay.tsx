'use client';

import dynamic from 'next/dynamic';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { useDiscoveryActivitiesOnMap } from './useDiscoveryActivitiesOnMap';

const DiscoveryActivityDrawer = dynamic(
  () =>
    import('../components/DiscoveryActivityDrawer').then(
      (m) => m.DiscoveryActivityDrawer,
    ),
  { ssr: false },
);

export interface MapDiscoveryPoisOverlayProps {
  map: MapLibreMap | null;
  enabled?: boolean;
  compact?: boolean;
  minZoom?: number;
  limit?: number;
}

/**
 * Pont léger montable sur n'importe quelle carte MapLibre LKDV (`CarnetMap`, `ClubMap`,
 * `CampMap`, `ExploreWorldMap`) : affiche les POIs d'Activités Découverte avec leur icône
 * et couleur adéquates, et ouvre la fiche collaborative Wiki × Reddit sur place au clic.
 */
export function MapDiscoveryPoisOverlay({
  map,
  enabled = true,
  compact = true,
  minZoom = 4,
  limit = 28,
}: MapDiscoveryPoisOverlayProps) {
  const { selectedActivity, setSelectedActivity, updateActivityInList } =
    useDiscoveryActivitiesOnMap({
      map,
      enabled,
      compact,
      minZoom,
      limit,
    });

  if (!selectedActivity) return null;

  return (
    <DiscoveryActivityDrawer
      key={selectedActivity.id}
      open={Boolean(selectedActivity)}
      activityId={selectedActivity.id}
      initialActivity={selectedActivity}
      onClose={() => setSelectedActivity(null)}
      onUpdated={updateActivityInList}
    />
  );
}
