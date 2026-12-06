/** Réglages du groupe : niveau de notification (Tous / Prioritaires / Muet), confidentialité, recherche. */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Segmented } from '../../ds/Segmented';
import { Icon } from '../../ds/Icon';
import { EmptyState } from '../../ds/States';
import { useMessaging, threadById } from './state';
import type { Notify } from './state';
import { GlassPanel } from './local';
import type { ScreenProps } from '../types';

const LEVEL_TEXT: Record<Notify, string> = {
  all: 'Vous êtes alerté pour chaque message.',
  priority: 'Alertes seulement pour les mentions et les sorties.',
  muted: 'Plus d’alerte pour cette conversation. Les messages restent consultables.',
};

export default function GroupSettings({ route }: ScreenProps) {
  const threadId = route.params[0] ?? 't-alpes';
  const s = useDemo();
  const thread = useMessaging((x) => x.threads.find((t) => t.id === threadId));
  if (!thread || thread.left) {
    return (
      <div className="screen msg-screen" data-testid="group-settings">
        <AppHeader title="Notifications" />
        <div className="screen-scroll"><EmptyState icon="bell" title="Conversation indisponible" testId="settings-missing">Rien à régler ici.</EmptyState></div>
      </div>
    );
  }
  const setLevel = (v: Notify) => {
    useMessaging.getState().set((d) => { const t = d.threads.find((x) => x.id === threadId); if (t) t.notify = v; });
    s.toast({ tone: 'success', textFr: v === 'muted' ? 'Notifications coupées' : 'Notifications mises à jour' });
  };
  return (
    <div className="screen msg-screen" data-testid="group-settings">
      <AppHeader title="Notifications" />
      <div className="screen-scroll">
        <LargeTitle title={thread.titleFr} />
        <div className="px4 mt3">
          <Segmented<Notify> label="Niveau de notification"
            options={[{ id: 'all', label: 'Tous' }, { id: 'priority', label: 'Prioritaires' }, { id: 'muted', label: 'Muet' }]}
            value={thread.notify} onChange={setLevel} />
          <p className="t-sub c2" style={{ margin: '8px 4px 0' }} aria-live="polite" data-testid="notify-text">{LEVEL_TEXT[thread.notify]}</p>
        </div>
        <div className="px4 mt3">
          <GlassPanel>
            <button type="button" className="row between gap2" onClick={() => go('chat-search', [threadId])}
              style={{ width: '100%', minHeight: 56, padding: '10px 14px', background: 'transparent', border: 0, color: '#fff', display: 'flex', cursor: 'pointer' }}>
              <span className="row gap2" style={{ display: 'flex' }}><Icon name="search" size={20} />Rechercher dans la conversation</span>
              <Icon name="chevron-right" size={18} />
            </button>
            <div className="row between gap2" style={{ padding: '10px 14px', minHeight: 56, display: 'flex' }}>
              <span className="row gap2" style={{ display: 'flex' }}><Icon name="lock" size={20} />Confidentialité</span>
              <span className="t-sub c2">Privé · membres seulement</span>
            </div>
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}
