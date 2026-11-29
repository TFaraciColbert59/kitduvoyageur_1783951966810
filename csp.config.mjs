/**
 * Politique de sécurité du contenu (CSP) du site.
 *
 * Mode choisi par la variable d'environnement `CSP_MODE` (lue au build/démarrage) :
 *   - absente ou `enforce` (DÉFAUT depuis l'audit sécurité du 29 nov. 2026) : en-tête
 *     `Content-Security-Policy`, le navigateur BLOQUE ce qui sort de la politique ;
 *   - `report-only` : en-tête `Content-Security-Policy-Report-Only`, rien n'est bloqué
 *     (retour arrière d'urgence : poser `CSP_MODE=report-only` sur le Worker et redéployer).
 * Dans les deux modes, les violations partent vers `/api/csp-report` (table `app_errors`,
 * lecture `select * from csp_report_summary(7)`).
 *
 * Liste établie sur 45 jours de rapports (30 oct. → 29 nov. 2026) croisés avec le code :
 * chaque hôte ajouté est appelé par `src/` ou `public/sw-*.js`. Retirés : Vercel
 * (`va.vercel-scripts.com`, plateforme abandonnée) et Rocket (`static.rocket.new`, script
 * supprimé). Non ajoutés : `js.stripe.com`, `payment-wrapper.liteapi.travel` (aucun appel
 * dans le code : injections d'extensions de navigateur).
 *
 * `'unsafe-inline'` / `'unsafe-eval'` restent dans `script-src` tant que les scripts JSON-LD
 * et Next.js n'ont pas de nonce (chantier à part) ; tout hôte tiers non listé est bloqué.
 * `form-action` n'est pas posé : une redirection 302 vers Stripe après un formulaire serait
 * bloquée par Chrome.
 */

const CONNECT_SRC = [
  "'self'",
  'blob:',
  'data:',
  // Données & auth
  'https://*.supabase.co',
  'wss://*.supabase.co',
  'https://*.r2.cloudflarestorage.com',
  'https://api.stripe.com',
  // Météo, géo, open-data
  'https://api.open-meteo.com',
  'https://marine-api.open-meteo.com',
  'https://api.met.no',
  'https://api.gbif.org',
  'https://get.geojs.io',
  'https://nominatim.openstreetmap.org',
  // Fonds de carte & tuiles
  'https://*.arcgis.com',
  'https://*.arcgisonline.com',
  'https://s3.amazonaws.com',
  'https://tiles.openfreemap.org',
  'https://tiles.mapterhorn.com',
  'https://data.geopf.fr',
  'https://tile.waymarkedtrails.org',
  'https://tiles.openseamap.org',
  'https://gibs.earthdata.nasa.gov',
  'https://tilecache.rainviewer.com',
  'https://tile.openstreetmap.org',
  'https://*.tile.openstreetmap.org',
  'https://*.tile.openstreetmap.fr',
  'https://tile.opentopomap.org',
  'https://*.tile.opentopomap.org',
  // Médias (pré-chargement service worker, Compas v5, avatars, drapeaux)
  'https://upload.wikimedia.org',
  'https://thumb.wikimedia.org',
  'https://commons.wikimedia.org',
  'https://images.unsplash.com',
  'https://i.pravatar.cc',
  'https://api.dicebear.com',
  'https://flagcdn.com',
  'https://api.qrserver.com',
  // Vérification des mots de passe fuités à l'inscription (k-anonymat, préfixe SHA-1 seul)
  'https://api.pwnedpasswords.com',
  'https://cdn.jsdelivr.net',
  // Captcha
  'https://hcaptcha.com',
  'https://*.hcaptcha.com',
  // Mesure d'audience & affiliation (après consentement uniquement)
  'https://www.googletagmanager.com',
  'https://www.google-analytics.com',
  'https://*.google-analytics.com',
  'https://*.analytics.google.com',
  'https://tpembars.com',
];

export const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://www.googletagmanager.com https://tpembars.com https://hcaptcha.com https://*.hcaptcha.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://hcaptcha.com https://*.hcaptcha.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https: https://upload.wikimedia.org",
  "media-src 'self' blob: data: https://*.supabase.co https://upload.wikimedia.org https://commons.wikimedia.org",
  `connect-src ${CONNECT_SRC.join(' ')}`,
  'frame-src https://js.stripe.com https://hcaptcha.com https://*.hcaptcha.com',
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
  'report-uri /api/csp-report',
];

/**
 * @param {string | undefined} mode valeur de `CSP_MODE`
 * @returns {{ key: string, value: string }}
 */
export function cspHeader(mode) {
  const reportOnly = typeof mode === 'string' && mode.trim().toLowerCase() === 'report-only';
  return {
    key: reportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy',
    value: CSP_DIRECTIVES.join('; '),
  };
}
