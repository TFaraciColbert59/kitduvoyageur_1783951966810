/**
 * Transition de machine à états pour les domaines : refuse toute transition non listée (aucun faux succès) et journalise
 * dans le journal global (panneau Démo). Renvoie le nouvel état, ou null si refusé.
 */
import { step, type Transition } from './machines';
import { useDemo } from './store';
export function transition<S extends string, E extends string>(table: Transition<S, E>, cur: S, e: E, label: string): S | null {
  const nxt = step(table, cur, e) as S;
  const ok = nxt !== cur;
  useDemo.getState().set((d) => { d.log.unshift(ok ? `${label} ${cur} —${e}→ ${nxt}` : `✗ ${label} ${cur} —${e}→ refusé`); d.log = d.log.slice(0, 60); });
  return ok ? nxt : null;
}
