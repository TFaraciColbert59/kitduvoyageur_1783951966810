/**
 * Routeur hash de la maquette : `#/<screenId>[/<param>...][?k=v]`.
 * Pile interne pour distinguer avance/retour (sens de l'animation) et permettre le retour interactif.
 * Liens profonds : tout écran/état est ouvrable directement (index de revue) — la pile démarre alors à la racine de l'onglet.
 */
import { useSyncExternalStore } from 'react';

export interface Route { id: string; params: string[]; query: Record<string, string>; hash: string; dir: 'push' | 'pop' | 'none' }

let stack: string[] = [];
let current: Route = parse(typeof location !== 'undefined' ? location.hash : '');
const subs = new Set<() => void>();

export function parse(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const [path, qs = ''] = h.split('?');
  const [id = '', ...params] = path.split('/').filter(Boolean).map(decodeURIComponent);
  const query = Object.fromEntries(new URLSearchParams(qs));
  return { id: id || 'home', params, query, hash: '#/' + h, dir: 'none' };
}
export function href(id: string, params: (string | number)[] = [], query: Record<string, string | number | undefined> = {}) {
  const q = Object.entries(query).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');
  return `#/${[id, ...params.map((p) => encodeURIComponent(String(p)))].join('/')}${q ? `?${q}` : ''}`;
}

function notify() { subs.forEach((f) => f()); }
if (typeof window !== 'undefined') {
  stack = [current.hash];
  window.addEventListener('hashchange', () => {
    const next = parse(location.hash);
    const prevIdx = stack.lastIndexOf(next.hash);
    if (prevIdx >= 0 && prevIdx === stack.length - 2) { stack.pop(); next.dir = 'pop'; }
    else if (pendingReplace) { stack[stack.length - 1] = next.hash; next.dir = 'none'; }
    else { stack.push(next.hash); next.dir = 'push'; }
    pendingReplace = false;
    current = next; notify();
  });
}
let pendingReplace = false;

export function go(id: string, params: Record<string, string | number> | (string | number)[] = [], opts: { replace?: boolean; query?: Record<string, string | number | undefined> } = {}) {
  const h = href(id, Array.isArray(params) ? params : [], { ...(Array.isArray(params) ? {} : params), ...(opts.query ?? {}) });
  if (opts.replace) { pendingReplace = true; history.replaceState(null, '', h); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  else location.hash = h;
}
export function canGoBack() { return stack.length > 1; }
export function back(fallback?: string) {
  if (stack.length > 1) history.back();
  else go(fallback ?? 'home', [], { replace: true });
}
export function useRoute(): Route {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => current, () => current);
}
export function getRoute() { return current; }
