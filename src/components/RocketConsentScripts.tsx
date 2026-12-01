'use client';

/**
 * Rocket web analytics — désactivé (domaine tiers `static.rocket.new` mort,
 * générateur de violations CSP sur toutes les routes principales).
 * Composant conservé en no-op pour ne pas casser les imports de layout.
 */
export default function RocketConsentScripts() {
  return null;
}
