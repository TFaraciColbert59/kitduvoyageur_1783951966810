// Résout les découpes nommées à partir des rectangles DOM réels (<shot>.rects.json)
// → crops.json : { nom: { shot, x, y, w, h, r } } en pixels source (@dsf), coins
// arrondis exacts du composant. Plus aucune coordonnée devinée à l'œil.
//   node crops.mjs <shotsDir> <out.json>
import fs from 'node:fs';

// nom: [shot, regex sur le texte/aria-label, options { tag, n (n-ième match), minW, minH }]
export const CROP_SPEC = {
  // Hub cockpit
  hub_carte: ['hub', /^Carte & Trace/, { tag: 'SECTION' }],
  hub_meteo: ['hub', /^Météo/, { tag: 'SECTION' }],
  hub_etapes: ['hub', /^Étapes · J1/, { tag: 'SECTION' }],
  hub_sac: ['hub', /^Sac & Kit/, { tag: 'SECTION' }],
  hub_budget: ['hub', /^Budget/, { tag: 'SECTION' }],
  hub_paperasse: ['hub', /^Paperasse/, { tag: 'SECTION' }],
  check_head: ['hub_check', /^Checklist de préparation/, { tag: 'SECTION' }],
  check_1: ['hub_check', /^Décocher Préparer la trousse/, {}],
  check_2: ['hub_check', /^Cocher Recharger batteries/, {}],
  check_3: ['hub_check', /^Décocher Tester et vérifier/, {}],
  export_head: ['hub_export', /^Feuille de route à exporter/, { tag: 'SECTION' }],
  export_itin: ['hub_export', /^ITINÉRAIRE 3 j/, {}],
  export_equip: ['hub_export', /^ÉQUIPEMENT 20 objets/, {}],
  secu_head: ['hub_secu', /^Sécurité du voyage/, { tag: 'SECTION' }],
  secu_cp1: ['hub_secu', /^En attente Départ/, {}],
  secu_112: ['hub_secu', /Appeler le 112/, {}],
  secu_114: ['hub_secu', /Appeler le 114/, {}],
  inv_head: ['hub_inv', /^Vue d'ensemble de l'inventaire/, {}],
  alert_score: ['hub_alertes', /^Score de fiabilité/, { tag: 'ARTICLE' }],
  alert_season: ['hub_alertes', /^Saison/, {}],
  // Compas
  compas_input: ['compas_typed', /^Ta destination, en une phrase/, { tag: 'SECTION' }],
  compas_input0: ['compas_new', /^Ta destination, en une phrase/, { tag: 'SECTION' }],
  compas_plan: ['compas', /^Traversée du Vercors — 3 jours$/, { tag: 'SECTION' }],
  compas_sac: ['compas_kit', /^1,6 kg poids connus/, {}],
  compas_meteo: ['compas_kit', /^En février/, { maxY: 560 }],
  compas_secours: ['compas_kit', /^Indispensable/, { maxY: 560 }],
  // Kit Studio
  ks_bilan: ['ks_bilan', /^Bilan/, { tag: 'SECTION' }],
  ks_item1: ['ks', /^Tente MSR Hubba 2P, 1,8 kg/, { tag: 'BUTTON' }],
  ks_item2: ['ks', /^Matelas Therm-a-Rest NeoAir, 410 g/, { tag: 'BUTTON' }],
  // Communauté
  com_create: ['com_create', /^Créer dans l’application/, { tag: 'DIV', minH: 400 }],
  // Clubs & sorties
  club_head: ['club', /^708,8 km club 500 membres/, { tag: 'DIV', maxY: 252 }],
  club_map: ['club', /^Carte 3D de Cordée/, {}],
  club_sortie1: ['club_sorties', /^Circuit de Leschaux.*\), 55/, { tag: 'BUTTON' }],
  sortie_head: ['sortie', /^23 DÉC/, { tag: 'HEADER' }],
  sortie_place: ['sortie', /^Place et inscription/, { tag: 'SECTION' }],
  sortie_prog: ['sortie', /^Programme/, { tag: 'SECTION' }],
  // Carnets
  carnet_head: ['carnet', /^En-tête du carnet/, {}],
  carnet_j1: ['carnet', /^Ouvrir le jour 1/, {}],
  islande_head: ['carnet_islande', /^En-tête du carnet/, {}],
  islande_j1: ['carnet_islande', /^Ouvrir le jour 1/, {}],
  // Messagerie
  msg_list: ['msg', /^Léa Fontaine Premier bivouac/, { tag: 'DIV' }],
  // Profil, live, pro
  compte_head: ['compte', /^0 publications/, { tag: 'DIV', maxY: 214 }],
  compte_map: ['compte', /^Carte de tes sorties/, {}],
  live_beacon: ['live', /^BEACON Suivi en direct/, {}],
  live_share: ['live', /^NOUVEAU LIEN Partager ma position/, {}],
  pro_1: ['pro', /^Guide Indépendant/, {}],
  pro_2: ['pro', /^Agence & Opérateur/, {}],
  // En-têtes « vitrine » (rectangle CSS littéral : [x, y, w, h], rayon appliqué à l'affichage)
  montres_head: ['montres', [16, 14, 398, 196], { r: 28 }],
  sensors_head: ['sensors', [16, 40, 398, 96], { r: 28 }],
  connect_head: ['connecteurs', [16, 30, 398, 92], { r: 28 }],
};

const VIEW_W = 430, VIEW_H = 932, NAV_TOP = 854;
export function resolveCrops(dir, spec = CROP_SPEC) {
  const out = {}, missing = [];
  const cache = {};
  for (const [name, [shot, re, o = {}]] of Object.entries(spec)) {
    if (Array.isArray(re)) {
      const [x, y, w, h] = re, k = 3;
      out[name] = { shot, x: x * k, y: y * k, w: w * k, h: h * k, r: (o.r ?? 0) * k, cut: false };
      continue;
    }
    const data = cache[shot] ?? (cache[shot] = JSON.parse(fs.readFileSync(`${dir}/${shot}.rects.json`, 'utf8')));
    const hits = data.rects.filter((r) => re.test(r.txt) && (!o.tag || r.tag === o.tag) && r.w >= (o.minW ?? 40) && r.h >= (o.minH ?? 30));
    // dédoublonne les rectangles identiques (wrapper + enfant de même taille)
    const uniq = hits.filter((r, i) => hits.findIndex((q) => Math.abs(q.x - r.x) < 1 && Math.abs(q.y - r.y) < 1 && Math.abs(q.w - r.w) < 1 && Math.abs(q.h - r.h) < 1) === i);
    const r = uniq[o.n ?? 0];
    if (!r) { missing.push(name); continue; }
    // borne au viewport (un composant qui dépasse de l'écran est coupé net)
    // et au-dessus de la barre d'onglets flottante (y ≥ 856) ou d'une feuille qui recouvre (maxY)
    const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y), x1 = Math.min(VIEW_W, r.x + r.w);
    const y1 = Math.min(VIEW_H, r.y + r.h, o.maxY ?? NAV_TOP);
    const k = data.dsf;
    out[name] = { shot, x: Math.round(x0 * k), y: Math.round(y0 * k), w: Math.round((x1 - x0) * k), h: Math.round((y1 - y0) * k), r: Math.round(Math.min(r.r, 60) * k), cut: r.y + r.h > y1 + 1 };
  }
  return { crops: out, missing };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [dir, outFile] = process.argv.slice(2);
  const { crops, missing } = resolveCrops(dir);
  fs.writeFileSync(outFile, JSON.stringify(crops, null, 1));
  console.log(`${Object.keys(crops).length} découpes résolues` + (missing.length ? ` — introuvables : ${missing.join(', ')}` : ''));
}
