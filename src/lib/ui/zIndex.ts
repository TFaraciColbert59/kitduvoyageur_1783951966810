import { zIndex as bankZIndex } from '@/design/bank';

/**
 * Échelle de z-index partagée LKDV (M04 — réexportée depuis `src/design/bank.ts`).
 *
 * Une seule source de vérité pour les couches d'interface. Toute nouvelle
 * surface superposée doit piocher ici plutôt que d'inventer une valeur :
 *
 * - base      : 1   (fond / carte)
 * - sticky    : 100 (en-têtes collants)
 * - subbar    : 200 (plateaux secondaires)
 * - nav/tabbar: 300 (barre d'onglets principale mobile)
 * - hud       : 400 (HUD carte)
 * - sheet     : 500 (tiroirs, feuilles, menus contextuels)
 * - modal     : 600 (modales et dialogues plein écran)
 * - toast     : 650 (bandeaux de statut transitoires, hors ligne, confirmations)
 * - alert     : 700 (alertes critiques)
 * - emergency : 750 (urgences / SOS plein écran)
 * - debug     : 800 (outils de développement uniquement)
 */
export const zIndex = {
  base: bankZIndex.base,
  sticky: bankZIndex.sticky,
  subbar: bankZIndex.subbar,
  tabbar: bankZIndex.tabbar,
  nav: bankZIndex.tabbar,
  hud: bankZIndex.hud,
  sheet: bankZIndex.sheet,
  modal: bankZIndex.modal,
  toast: bankZIndex.toast,
  alert: bankZIndex.alert,
  emergency: bankZIndex.emergency,
  debug: 800,
} as const;

export type ZIndexLayer = keyof typeof zIndex;
