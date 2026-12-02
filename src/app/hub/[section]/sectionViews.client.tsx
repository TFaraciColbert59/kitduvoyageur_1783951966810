'use client';

import dynamicImport from 'next/dynamic';
import SheetChunkFallback from '@/components/shell/SheetChunkFallback';

/**
 * Vues clientes des sections du hub, découpées dynamiquement avec coque
 * Liquid Glass immédiate (`SheetChunkFallback`) pendant le chargement du chunk.
 * Alias dynamicImport : piège documenté CLAUDE.md.
 */
const renderSectionChunkFallback = () => (
  <SheetChunkFallback variant="inline" label="Chargement de la section…" />
);

export function SectionLoading() {
  return renderSectionChunkFallback();
}

export const ItineraryPlannerClient = dynamicImport(
  () => import('@/features/trips/planner/ItineraryPlannerClient'),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const ItineraryMobileExperience = dynamicImport(
  () => import('@/features/hub/components/mobile/itinerary/ItineraryMobileExperience').then((m) => ({ default: m.ItineraryMobileExperience })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const TripTeamView = dynamicImport(
  () => import('@/features/trips/components/TripTeamView').then((m) => ({ default: m.TripTeamView })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const ParticipantsManager = dynamicImport(
  () => import('@/features/participants/components/ParticipantsManager').then((m) => ({ default: m.ParticipantsManager })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const TeamMobileExperience = dynamicImport(
  () => import('@/features/hub/components/mobile/team/TeamMobileExperience').then((m) => ({ default: m.TeamMobileExperience })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const ChecklistMobileExperience = dynamicImport(
  () => import('@/features/hub/components/mobile/checklist/ChecklistMobileExperience').then((m) => ({ default: m.ChecklistMobileExperience })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const DocsMobileExperience = dynamicImport(
  () => import('@/features/hub/components/mobile/docs/DocsMobileExperience').then((m) => ({ default: m.DocsMobileExperience })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const SafetyMobileExperience = dynamicImport(
  () => import('@/features/hub/components/mobile/safety/SafetyMobileExperience').then((m) => ({ default: m.SafetyMobileExperience })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const JournalMobileExperience = dynamicImport(
  () => import('@/features/hub/components/mobile/journal/JournalMobileExperience').then((m) => ({ default: m.JournalMobileExperience })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const TripBudgetView = dynamicImport(
  () => import('@/features/trips/components/TripBudgetView').then((m) => ({ default: m.TripBudgetView })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const TripDocumentsView = dynamicImport(
  () => import('@/features/trips/components/TripDocumentsView').then((m) => ({ default: m.TripDocumentsView })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const TripChecklistView = dynamicImport(
  () => import('@/features/trips/components/TripChecklistView').then((m) => ({ default: m.TripChecklistView })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const TripSafetyView = dynamicImport(
  () => import('@/features/trips/components/TripSafetyView').then((m) => ({ default: m.TripSafetyView })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const TripNotesView = dynamicImport(
  () => import('@/features/trips/components/TripNotesView').then((m) => ({ default: m.TripNotesView })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const TripExportView = dynamicImport(
  () => import('@/features/trips/components/TripExportView'),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const ExportMobileExperience = dynamicImport(
  () => import('@/features/hub/components/mobile/export/ExportMobileExperience').then((m) => ({ default: m.ExportMobileExperience })),
  { ssr: false, loading: renderSectionChunkFallback }
);
export const HubGroupeCockpit = dynamicImport(
  () => import('@/features/hub/components/collectif/HubGroupeCockpit').then((m) => ({ default: m.HubGroupeCockpit })),
  { ssr: false, loading: renderSectionChunkFallback }
);
