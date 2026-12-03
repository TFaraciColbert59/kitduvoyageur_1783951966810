import { bank } from './bank';

/**
 * Mouvement et gestes de l'app — point d'entrée unique côté TypeScript (hors Hub et Compas).
 *
 * Les VALEURS vivent dans `src/design/bank.ts` (source de vérité du design system) et
 * `src/styles/tokens.css` :
 *   courbes  : --motion-ease-standard (feuilles), --ease-glass (entrées), --ease-spring (rebond),
 *              --lkv-ease (neutre), --motion-ease-accelerate (sorties)
 *   durées   : --dur-instant (100ms) / --dur-fast (200ms) / --dur-med (300ms) / --dur-slow (450ms)
 *   ressorts : bank.motion.springs.{sheet, tabbar, tactile, gentle}
 * Ne plus écrire de courbe à la main : utiliser ces jetons (verrou : tests/design/motion-unique.spec.ts).
 * Les seuils de gestes viennent de `@/hooks/gestures` (gestureMath) : un seul réglage.
 */
export const EASE_CSS = {
  /** Feuilles, tiroirs, capsules, lentilles (courbe iOS). */
  sheet: 'var(--motion-ease-standard)',
  /** Entrées, hauteurs, fondus, déplacements. */
  out: 'var(--ease-glass)',
  /** Rebond (pop du cœur, pastilles). */
  spring: 'var(--ease-spring)',
  /** Transitions neutres (couleur, opacité). */
  standard: 'var(--lkv-ease)',
  /** Sorties qui accélèrent. */
  in: 'var(--motion-ease-accelerate)',
} as const;

function parseDurationMs(value: string): number {
  return Number.parseInt(value, 10);
}

/** Miroir exact de `bank.motion.duration` (`100 / 200 / 300 / 450` ms). */
export const DURATION = {
  instant: parseDurationMs(bank.motion.duration.instant),
  fast: parseDurationMs(bank.motion.duration.fast),
  med: parseDurationMs(bank.motion.duration.med),
  base: parseDurationMs(bank.motion.duration.med),
  slow: parseDurationMs(bank.motion.duration.slow),
} as const;

/** Ressorts canoniques Framer Motion issus de `bank.motion.springs`. */
export const SPRINGS = bank.motion.springs;

/** Échelle de pression tactile canonique issue de `bank.motion.pressScale`. */
export const PRESS_SCALE = bank.motion.pressScale;

/** Délai avant de démonter une feuille ou un panneau qui se ferme (animation de sortie) : `--dur-med`. */
export const SHEET_EXIT_MS = DURATION.base;

/** Vrai si l'utilisateur demande moins de mouvement : fermeture immédiate. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}
