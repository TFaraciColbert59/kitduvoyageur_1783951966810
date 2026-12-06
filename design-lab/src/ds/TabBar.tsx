/**
 * TabBar — 4 onglets fixes : Explorer / Préparer / Partir / Mon monde (décision D-03, docs/handoff/decisions.md).
 * Verre vert, séparateurs verticaux, onglet actif = blanc plein + trait plus épais + aria-current (planches : pas de pastille).
 * Retaper l'onglet actif = remonter à la racine de l'onglet.
 */
import { Icon } from './Icon';
import { go, useRoute } from '../core/router';
import { TAB_ROOT, type Tab } from '../core/screens';
import { tabOfMeta as tabOf } from '../screens/meta';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'explorer', label: 'Explorer', icon: 'navigation' },
  { id: 'prepare', label: 'Préparer', icon: 'layers' },
  { id: 'go', label: 'Partir', icon: 'hiker' },
  { id: 'world', label: 'Mon monde', icon: 'users' },
];
export function TabBar() {
  const r = useRoute();
  const active = tabOf(r.id);
  return (
    <nav className="l-tabbar" aria-label="Navigation principale" data-testid="tabbar">
      {TABS.map((t) => (
        <button key={t.id} type="button" className="l-tab" aria-current={active === t.id ? 'page' : undefined} onClick={() => go(TAB_ROOT[t.id], {}, { replace: active === t.id })} data-testid={`tab-${t.id}`}>
          <Icon name={t.icon} size={21} stroke={1.6} />
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
