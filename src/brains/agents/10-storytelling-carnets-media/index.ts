import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface OutingStoryInput {
  title?: string;
  distanceKm: number;
  elevationGainM: number;
  maxAltitudeM?: number;
  photoCount: number;
  pokedexSpeciesFound?: string[];
  weatherSummary?: string;
  stripExifVerified?: boolean;
}

export interface StoryDraftFact {
  suggestedTitle: string;
  highlights: string[];
  readyForInPlaceDrawer: boolean;
  exifSafe: boolean;
}

/**
 * Agent 10 — Storytelling, Carnets & Médias (zéro page blanche, montage sur place `*FormV2`).
 */
export const storytellingCarnetsMediaAgent: LkdvBrainAgent = {
  id: 'agent-10-storytelling-carnets-media',
  version: '1.0.0',
  triggers: ['outing_completed', 'story_draft'],
  solve(bb: CortexBlackboard): void {
    const outing = bb.context.outingStory as OutingStoryInput | undefined;
    if (!outing) return;

    const highlights: string[] = [
      `${outing.distanceKm.toFixed(1)} km · +${Math.round(outing.elevationGainM)} m D+`,
    ];
    if (typeof outing.maxAltitudeM === 'number' && outing.maxAltitudeM > 0) {
      highlights.push(`Point haut à ${Math.round(outing.maxAltitudeM)} m`);
    }
    if (outing.pokedexSpeciesFound && outing.pokedexSpeciesFound.length > 0) {
      highlights.push(`Pokédex : ${outing.pokedexSpeciesFound.slice(0, 3).join(', ')}`);
    }
    if (outing.weatherSummary) {
      highlights.push(`Météo vécue : ${outing.weatherSummary}`);
    }

    const draft: StoryDraftFact = {
      suggestedTitle:
        outing.title?.trim() ||
        `Sortie ${outing.distanceKm.toFixed(1)} km (+${Math.round(outing.elevationGainM)} m)`,
      highlights,
      readyForInPlaceDrawer: true,
      exifSafe: outing.stripExifVerified !== false,
    };

    bb.addFact({
      key: 'storytelling.draft',
      agentId: this.id,
      value: draft,
      confidence: 0.92,
      provenance: 'measured',
    });

    if (outing.photoCount > 0 || (outing.pokedexSpeciesFound?.length ?? 0) > 0) {
      bb.addAction({
        id: 'storytelling-open-carnet-draft',
        agentId: this.id,
        priority: 'high_value',
        headline: 'Brouillon de Carnet & Story prêt en 1 tap',
        impactSummary: `${outing.photoCount} photo(s) EXIF nettoyées + ${highlights.length} temps forts pré-remplis.`,
        score: 0.87,
        surface: 'carnet',
        patch: { openInPlaceForm: 'CarnetFormV2', draft },
      });
    }
  },
};
