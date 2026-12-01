import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { preconnect, preload } from 'react-dom';
import { OPENFREEMAP_STYLE_URL } from '@/components/map/engine/standardBase';
import ExplorerV2 from '@/features/explorer-v2/ExplorerV2';
import {
  parseExplorerDeepLink,
  resolveCountryCenter,
} from '@/features/explorer-v2/deepLink';
import { isSceneName, sceneEnabled } from '@/features/explorer-v2/state/scenes';

export const metadata: Metadata = {
  title: 'Explorer · Le Kit du Voyageur',
  description:
    'Le globe, les pays, les régions et le sentier : carte 3D, points d’eau, refuges, itinéraires et activités en direct.',
  openGraph: {
    title: 'Explorer · Le Kit du Voyageur',
    description:
      'Du globe au sentier : repères réels, itinéraires OSM, points d’eau et suivi d’activité.',
    type: 'website',
    locale: 'fr_FR',
  },
};

export const dynamic = 'force-dynamic';

/** TileJSON référencé par le style `positron` (`sources.openmaptiles.url`). */
const OPENFREEMAP_PLANET_TILEJSON_URL = `${new URL(OPENFREEMAP_STYLE_URL).origin}/planet`;

interface ExplorerPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * `/explorer` sert l'Explorer v2 (P10-04 : le moteur legacy est supprimé).
 *
 * Le flag `explorer_v2_enabled` reste lu pour la traçabilité du rollout : à 0 %,
 * la page renvoie quand même v2 — l'ancien moteur n'existe plus, et un retour
 * arrière se fait par redéploiement du commit précédent.
 */
export default async function ExplorerPage({ searchParams }: ExplorerPageProps) {
  // Fond de carte : connexion ouverte et style demandés dès le HTML, avant le JS.
  // MapLibre charge le style par `fetch` (mode cors, identifiants « same-origin »,
  // donc sans cookie vers un autre domaine) : `crossOrigin: 'anonymous'` aligne la
  // précharge sur cette requête pour qu'elle soit réutilisée, et le même mode
  // aligne la connexion préchauffée sur celle de la requête réelle.
  preconnect(new URL(OPENFREEMAP_STYLE_URL).origin, { crossOrigin: 'anonymous' });
  preconnect('https://s3.amazonaws.com', { crossOrigin: 'anonymous' });
  preload(OPENFREEMAP_STYLE_URL, { as: 'fetch', crossOrigin: 'anonymous' });
  // Deuxième saut obligatoire : le style `positron` pointe vers ce TileJSON (≈19 Ko,
  // mis en cache une heure) qui donne l'URL versionnée des tuiles vectorielles.
  preload(OPENFREEMAP_PLANET_TILEJSON_URL, { as: 'fetch', crossOrigin: 'anonymous' });
  // Note perf (Phase 0 Task 0.2) : ne PAS précharger `/data/explorer-v2/countries.geojson`
  // (984 Ko) dès le <head> — il concurrençait le premier frame WebGL sur 4G mobile.
  // MapStage le charge de façon différée uniquement quand la couche pays est nécessaire.

  const [resolvedSearchParams, h] = await Promise.all([
    searchParams ? searchParams : Promise.resolve(undefined),
    headers(),
  ]);

  const host = h.get('host') ?? '';
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');

  const deepLink = parseExplorerDeepLink(resolvedSearchParams);

  const scene =
    (isLocal || sceneEnabled()) && deepLink.scene && isSceneName(deepLink.scene)
      ? deepLink.scene
      : null;

  const countryFallback = !deepLink.hasExplicitLocation
    ? resolveCountryCenter(deepLink.country)
    : null;

  const hasExplicitUrlLocation = deepLink.hasExplicitLocation || Boolean(countryFallback);

  const initialZoom = deepLink.zoom ?? countryFallback?.zoom ?? null;

  const initialCenter =
    deepLink.hasExplicitLocation && deepLink.lng !== null && deepLink.lat !== null
      ? ([deepLink.lng, deepLink.lat] as [number, number])
      : countryFallback
        ? countryFallback.center
        : (() => {
            const lat = Number.parseFloat(h.get('x-vercel-ip-latitude') ?? '');
            const lng = Number.parseFloat(h.get('x-vercel-ip-longitude') ?? '');
            return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
              ? ([lng, lat] as [number, number])
              : null;
          })();

  return (
    <ExplorerV2
      initialScene={scene}
      initialCenter={initialCenter}
      initialZoom={initialZoom}
      hasExplicitUrlLocation={hasExplicitUrlLocation}
    />
  );
}
