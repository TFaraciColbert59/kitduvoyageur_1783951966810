/**
 * Tranches d'état par domaine (une par dossier d'écrans). Chaque tranche est un vrai store Zustand, remis à zéro avec la démo
 * (DemoPanel « Réinitialiser » et liens profonds ?state=). Usage : `export const useTrips = createSlice('trips', { ... })`.
 */
import { create, type UseBoundStore, type StoreApi } from 'zustand';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const resets = new Map<string, () => void>();

export type Slice<T> = UseBoundStore<StoreApi<T & { set: (fn: (d: T) => void) => void }>>;
export function createSlice<T extends object>(name: string, initial: T): Slice<T> {
  const use = create<T & { set: (fn: (d: T) => void) => void }>()((setState) => ({
    ...clone(initial),
    set: (fn) => setState((prev) => { const next = clone(prev); fn(next as T); return next; }),
  }));
  resets.set(name, () => use.setState({ ...clone(initial) } as never));
  return use;
}
export const resetSlices = () => resets.forEach((r) => r());
