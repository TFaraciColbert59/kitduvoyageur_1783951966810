/**
 * TabBar — 4 onglets fixes : Explorer / Préparer / Partir / Mon monde (décision D-03, docs/handoff/decisions.md).
 * Verre (capsule), pastille active + graisse + aria-current ; libellé toujours visible (pas d'icône seule).
 * Retaper l'onglet actif = remonter à la racine de l'onglet.
 */
import { Icon } from './Icon';
import { go, useRoute } from '../core/router';
import { tabOf, TAB_ROOT, type Tab } from '../core/screens';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'explorer', label: 'Explorer', icon: 'navigation' },
  { id: 'prepare', label: 'Préparer', icon: 'layers' },
  { id: 'go', label: 'Partir', icon: 'footprints' },
  { id: 'world', label: 'Mon monde', icon: 'user' },
];
export function TabBar() {
  const r = useRoute();
  const active = tabOf(r.id);
  return (
    <nav className="l-tabbar glass" aria-label="Navigation principale" data-testid="tabbar">
      {TABS.map((t) => (
        <button key={t.id} type="button" className="l-tab" aria-current={active === t.id ? 'page' : undefined} onClick={() => go(TAB_ROOT[t.id], {}, { replace: active === t.id })} data-testid={`tab-${t.id}`}>
          <Icon name={t.icon} size={22} />
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
