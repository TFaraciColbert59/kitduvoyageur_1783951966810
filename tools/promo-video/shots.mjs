// Spec des plans capturés sur l'app réelle (compte démo « Alex Rivière »).
// name → fichier ; route ; wait (ms) ; before(page) = interactions avant la capture ;
// seq = séquence d'images (rotation réelle carte / sac 3D).

const byLabel = (label) => async (p) => { await p.getByLabel(label, { exact: false }).first().click({ timeout: 15000 }); };
/** Clic DOM direct (le tiroir de l'Explorer recouvre ses boutons pendant ses animations). */
const domClick = (label) => async (p) => { await p.evaluate((l) => document.querySelector(`[aria-label^="${l}"]`)?.click(), label); };

/** Vrai glisser tactile (CDP) : le Kit Studio tourne le sac au doigt, pas à la souris. */
const touchSwipe = (x0, y0, dx, dy, steps = 8) => async (p) => {
  const cdp = p._lkdvCdp || (p._lkdvCdp = await p.context().newCDPSession(p));
  const t = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  await t('touchStart', [[x0, y0]]);
  for (let i = 1; i <= steps; i++) { await t('touchMove', [[x0 + (dx * i) / steps, y0 + (dy * i) / steps]]); await p.waitForTimeout(16); }
  await t('touchEnd', []);
};
const lerp = (a, b, x) => a + (b - a) * x;
/** Attend que la carte (window.__xpMap, exposée par les scènes) ait fini de peindre. */
const mapIdle = (p) => p.evaluate(() => new Promise((res) => {
  const m = window.__xpMap; if (!m) return setTimeout(res, 3000);
  const done = () => res(); setTimeout(done, 9000);
  if (m.loaded() && m.areTilesLoaded()) setTimeout(done, 400); else m.once('idle', done);
}));
/** Place la caméra de la vraie carte puis attend la fin du rendu (tuiles + relief). */
const mapCam = async (p, cam) => { await p.evaluate((c) => window.__xpMap && window.__xpMap.jumpTo(c), cam); await p.waitForTimeout(250); await mapIdle(p); };

const SORTIE_VANOISE = '/sorties/1246b99a-58ab-4a3e-8d67-199d4b987caf';
const CARNET_TMB = '/carnets/4445618f-5573-4995-8851-00d7c8eb2264';
const CARNET_ISLANDE = '/carnets/b80b823d-d8dd-46d3-beeb-6c21bafd98f7';

export const SHOTS = [
  // ── Explorer : scènes de démo intégrées (?scene=, actives en local) + survols réels ──
  { name: 'xp_fly', route: '/explorer?scene=monde', wait: 16000, dsf: 2,
    seq: { n: 44, settle: 200, step: async (p, i) => {
      const t = i / 43;
      const zoomE = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // zoom : ease-in-out
      const ctrE = 1 - Math.pow(1 - Math.min(1, t / 0.7), 3);                // centre : converge avant le zoom
      await mapCam(p, { center: [lerp(10, 6.865, ctrE), lerp(38, 45.86, ctrE)], zoom: lerp(1.5, 12.4, zoomE), pitch: lerp(0, 60, Math.max(0, (t - 0.5) / 0.5)), bearing: lerp(0, -24, t) });
    } } },
  { name: 'xp_orbit', route: '/explorer?scene=sommet', wait: 16000, dsf: 2,
    seq: { n: 32, settle: 300, step: async (p, i) => {
      await mapCam(p, { center: [6.8652, 45.8326], zoom: 10.6, pitch: 55, bearing: -50 + i * 3.5 });
    } } },
  ...['sommet', 'refuge', 'randolive', 'velo', 'ski', 'escalade', 'trail', 'nuit', 'japon', 'offline']
    .map((sc) => ({ name: 'xp_' + sc, route: '/explorer?scene=' + sc, wait: 16000, before: mapIdle, settle: 1500 })),
  { name: 'xp_plan', route: '/explorer?mode=plan', wait: 20000 },
  { name: 'xp_activites', route: '/explorer', wait: 18000, before: domClick('Démarrer une activité'), settle: 3500 },

  // ── Compas : de l'envie au plan ──
  { name: 'compas_new', route: '/compas?nouvelle=1', wait: 9000 },
  { name: 'compas_typed', route: '/compas?nouvelle=1', wait: 9000,
    before: async (p) => { const i = p.locator('input').first(); await i.click(); await i.fill('Le Vercors, 3 jours à 4'); } },
  { name: 'compas', route: '/compas', wait: 12000 },
  { name: 'compas_kit', route: '/compas?etape=kit', wait: 12000 },

  // ── Hub cockpit + sections ──
  { name: 'hub', route: '/hub', wait: 10000 },
  { name: 'hub_check', route: '/hub/checklist', wait: 9000 },
  { name: 'hub_itin', route: '/hub/itineraire', wait: 9000 },
  { name: 'hub_secu', route: '/hub/securite', wait: 9000 },
  { name: 'hub_export', route: '/hub/export', wait: 9000 },
  { name: 'hub_depart', route: '/hub/depart', wait: 9000 },
  { name: 'hub_journal', route: '/hub/journal', wait: 9000 },
  { name: 'hub_inv', route: '/hub/inventaire', wait: 9000 },
  { name: 'hub_alertes', route: '/hub/alertes', wait: 9000 },
  { name: 'hub_kit', route: '/hub/kit', wait: 9000 },

  // ── Kit Studio 3D ──
  { name: 'ks', route: '/kit-studio', wait: 20000,
    seq: { n: 36, settle: 500, step: touchSwipe(215, 330, 22, 0) } },
  { name: 'ks_bilan', route: '/kit-studio', wait: 20000, before: byLabel('Ouvrir le bilan') },

  // ── Communauté ──
  { name: 'com', route: '/communaute', wait: 10000 },
  { name: 'com_story', route: '/communaute', wait: 10000, before: byLabel('Voir la story de Nadia Cherif'), settle: 2500 },
  { name: 'com_create', route: '/communaute', wait: 10000, before: byLabel('Créer dans l’application'), settle: 2500 },
  { name: 'reels', route: '/communaute/reels', wait: 10000 },

  // ── Clubs & sorties ──
  { name: 'club', route: '/clubs/cordee-des-alpes', wait: 14000 },
  { name: 'club_sorties', route: '/clubs/cordee-des-alpes', wait: 14000, before: byLabel('Sorties du club') },
  { name: 'sortie', route: SORTIE_VANOISE, wait: 12000 },

  // ── Carnets ──
  { name: 'carnet', route: CARNET_TMB, wait: 12000 },
  { name: 'carnet_islande', route: CARNET_ISLANDE, wait: 12000 },

  // ── Messagerie ──
  { name: 'msg', route: '/messagerie', wait: 9000 },

  // ── Compte, capteurs, sécurité, pro ──
  { name: 'compte', route: '/compte', wait: 12000 },
  { name: 'montres', route: '/compte/montres', wait: 8000 },
  { name: 'sensors', route: '/compte/sensors', wait: 8000 },
  { name: 'live', route: '/compte/suivi-en-direct', wait: 8000 },
  { name: 'connecteurs', route: '/compte/connecteurs', wait: 8000 },
  { name: 'pro', route: '/pro', wait: 8000 },
];
