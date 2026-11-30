import { describe, expect, it } from 'vitest';
import {
  DISCOVERY_POI_VISUALS,
  inferDiscoveryActivityTypeFromText,
  resolveDiscoveryPoiVisual,
} from '../poiVisuals';
import { DISCOVERY_ACTIVITY_TYPES } from '../types';

describe('discovery-activities poiVisuals', () => {
  it('defines a visual + 3D GLB archetype for every canonical DiscoveryActivityTypeId', () => {
    for (const entry of DISCOVERY_ACTIVITY_TYPES) {
      const visual = DISCOVERY_POI_VISUALS[entry.id];
      expect(visual).toBeDefined();
      expect(visual.activityType).toBe(entry.id);
      expect(visual.emoji.length).toBeGreaterThan(0);
      expect(visual.kind3D.length).toBeGreaterThan(0);
      expect(visual.bg).not.toContain('#000');
    }
  });

  it('resolves explicit activityType directly to the exact adequate POI icon & 3D model', () => {
    const hotSpring = resolveDiscoveryPoiVisual('bien_etre_source', 'Reykjadalur');
    expect(hotSpring.emoji).toBe('♨️');
    expect(hotSpring.kind3D).toBe('spring');

    const climb = resolveDiscoveryPoiVisual('escalade', 'Blocs du Cuvier');
    expect(climb.emoji).toBe('🧗');
    expect(climb.kind3D).toBe('summit');

    const kayak = resolveDiscoveryPoiVisual('kayak_paddle', 'Pont de Tusset');
    expect(kayak.emoji).toBe('🛶');
    expect(kayak.kind3D).toBe('pokedex_aqua');
  });

  it('infers adequate POI visuals from AI activity titles instead of generic sparkles', () => {
    expect(inferDiscoveryActivityTypeFromText('Sources chaudes de Myvatn')).toBe('bien_etre_source');
    expect(inferDiscoveryActivityTypeFromText('Cascade de Skogafoss')).toBe('cascade');
    expect(inferDiscoveryActivityTypeFromText('Sortie kayak dans le fjord')).toBe('kayak_paddle');
    expect(inferDiscoveryActivityTypeFromText('Observation des macareux et baleines')).toBe('observation_faune');
    expect(inferDiscoveryActivityTypeFromText('Marché de producteurs & fromagerie')).toBe('gastronomie_locale');
    expect(inferDiscoveryActivityTypeFromText('Musée maritime & village historique')).toBe('artisanat_culture');
    expect(inferDiscoveryActivityTypeFromText('Belvédère du cratère au lever de soleil')).toBe('panorama');

    const ski = resolveDiscoveryPoiVisual(null, 'Sortie ski nordique / raquettes hors-piste');
    expect(ski.emoji).toBe('⛷️');
    expect(ski.label).toBe('Ski & Neige');
    expect(ski.kind3D).toBe('summit');
  });
});
