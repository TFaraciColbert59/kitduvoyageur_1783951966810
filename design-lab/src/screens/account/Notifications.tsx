/** Notifications (planche 14.2) : lu / non lu réel dans le store, ouverture de la cible, filtres par catégorie. */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { Chip, ChipRow } from '../../ds/Chip';
import { Banner } from '../../ds/Banner';
import { ErrorState, EmptyState } from '../../ds/States';
import { Button } from '../../ds/Button';
import { useNotifUi } from './state';
import type { IconName } from '../../ds/Icon';

type Filter = 'all' | 'club' | 'social' | 'safety';
const FILTERS: { id: Filter; labelFr: string }[] = [
  { id: 'all', labelFr: 'Toutes' }, { id: 'club', labelFr: 'Invitations' }, { id: 'social', labelFr: 'Messages' }, { id: 'safety', labelFr: 'Voyages' },
];
const ICON: Record<string, IconName> = { club: 'users', social: 'message-circle', safety: 'map-pin' };

export default function Notifications() {
  const s = useDemo();
  const ui = useNotifUi();
  const all = s.notifications;
  const list = ui.filter === 'all' ? all : all.filter((n) => n.kind === ui.filter);
  const unread = list.filter((n) => !n.read);
  const read = list.filter((n) => n.read);
  const unreadTotal = all.filter((n) => !n.read).length;

  const open = (id: string) => {
    const n = all.find((x) => x.id === id);
    if (!n) return;
    s.set((d) => { const x = d.notifications.find((y) => y.id === id); if (x) x.read = true; });
    go(n.target);
  };
  const markAll = () => {
    s.set((d) => { d.notifications.forEach((n) => { n.read = true; }); });
    s.toast({ tone: 'success', textFr: 'Notifications marquées comme lues' });
  };

  return (
    <div className="screen" data-testid="notifications">
      <AppHeader />
      <div className="screen-scroll">
        <LargeTitle title="Notifications" sub={<span aria-live="polite" data-testid="notif-count">{unreadTotal ? `${unreadTotal} non lue${unreadTotal > 1 ? 's' : ''}` : 'Tout est lu'}</span>} />
        <div className="mt3"><ChipRow label="Filtrer les notifications">
          {FILTERS.map((f) => <Chip key={f.id} label={f.labelFr} pressed={ui.filter === f.id} onToggle={() => useNotifUi.getState().set((d) => { d.filter = f.id; })} data-testid={`notif-filter-${f.id}`} />)}
        </ChipRow></div>

        <div className="px4 mt3 stack gap2">
          {s.env.net === 'offline' ? <Banner tone="warning" title="Hors ligne">Les nouvelles notifications arriveront au retour du réseau.</Banner> : null}
          {s.perms.notifications === 'denied' ? <Banner tone="warning" title="Notifications désactivées" testId="notif-denied">Les alertes push sont coupées dans les réglages du téléphone (à vérifier : permission native).</Banner> : null}
        </div>

        {ui.loadFailed ? (
          <ErrorState title="Impossible de charger les notifications" testId="notif-error" onRetry={() => { useNotifUi.getState().set((d) => { d.loadFailed = false; }); s.toast({ tone: 'info', textFr: 'Notifications rechargées' }); }}>
            Vérifiez votre connexion, puis réessayez.
          </ErrorState>
        ) : all.length === 0 ? (
          <EmptyState icon="bell" title="Aucune notification" testId="notif-empty">Les invitations, messages et alertes de voyage apparaîtront ici.</EmptyState>
        ) : list.length === 0 ? (
          <EmptyState icon="inbox" title="Rien pour ce filtre" testId="notif-filter-empty">Essayez « Toutes » pour voir l’ensemble.</EmptyState>
        ) : (
          <>
            {unread.length ? <Section title="Non lues" action={<Button variant="plain" size="sm" onClick={markAll} disabled={unreadTotal === 0}>Tout marquer comme lu</Button>}>
              {unread.map((n) => <Row key={n.id} icon={ICON[n.kind] ?? 'bell'} title={<><span className="sr-only">Non lue : </span>{n.textFr}</>} sub={n.atFr} onClick={() => open(n.id)} testId={`notif-${n.id}`} />)}
            </Section> : null}
            {read.length ? <Section title="Historique">
              {read.map((n) => <Row key={n.id} icon={ICON[n.kind] ?? 'bell'} title={n.textFr} sub={n.atFr} onClick={() => open(n.id)} testId={`notif-${n.id}`} />)}
            </Section> : null}
          </>
        )}
      </div>
    </div>
  );
}
