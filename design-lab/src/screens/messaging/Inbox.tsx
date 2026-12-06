/** Messages : liste des conversations, recherche, non lus. Hors ligne : conversations locales, envois en attente. */
import { useState } from 'react';
import { useDemo, ME } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { SearchField } from '../../ds/Form';
import { Banner } from '../../ds/Banner';
import { EmptyState, ErrorState, Skeleton } from '../../ds/States';
import { useMessaging } from './state';
import { unreadIn } from './logic';
import { ThreadRow } from './local';
import type { ScreenProps } from '../types';

export default function Inbox(_: ScreenProps) {
  const s = useDemo();
  const ms = useMessaging();
  const [q, setQ] = useState('');
  const offline = s.env.net === 'offline';
  const long = s.prefs.longContent;

  if (s.env.session === 'guest') {
    return (
      <div className="screen msg-screen" data-testid="inbox">
        <AppHeader />
        <div className="screen-scroll">
          <LargeTitle title="Messages" />
          <EmptyState icon="lock" title="Messages réservés aux membres" testId="inbox-guest">
            Connectez-vous pour lire et envoyer des messages. En mode invité, rien n’est envoyé.
          </EmptyState>
        </div>
      </div>
    );
  }

  const active = ms.threads.filter((t) => !t.left);
  const visible = active.filter((t) => t.titleFr.toLowerCase().includes(q.trim().toLowerCase()));
  const totalUnread = active.reduce((n, t) => n + unreadIn(t.id), 0);

  const preview = (id: string, fallback: string) => {
    const list = s.messages.filter((m) => m.threadId === id);
    const last = list[list.length - 1];
    if (!last) return { text: fallback, time: '' };
    const text = last.attachment ? `${last.authorId === ME ? 'Vous' : ''} ${last.attachment.labelFr}`.trim() : last.textFr;
    return { text, time: last.atFr };
  };

  let body;
  if (s.env.net === 'slow') {
    body = (
      <div className="stack gap2 px4" aria-busy="true" role="status" data-testid="inbox-loading">
        <span className="sr-only">Chargement des conversations…</span>
        {[0, 1, 2].map((i) => <Skeleton key={i} h={64} r={22} />)}
      </div>
    );
  } else if (ms.inboxFailed) {
    body = (
      <div className="px4">
        <ErrorState title="Messages indisponibles" testId="inbox-error" onRetry={() => { useMessaging.getState().set((d) => { d.inboxFailed = false; }); s.toast({ tone: 'info', textFr: 'Messages rechargés' }); }}>
          La liste n’a pas pu se charger. Vos conversations sur l’appareil ne sont pas touchées.
        </ErrorState>
      </div>
    );
  } else if (active.length === 0) {
    body = <EmptyState icon="message-circle" title="Aucune conversation" testId="inbox-empty">Vos groupes et messages apparaîtront ici.</EmptyState>;
  } else {
    body = (
      <div className="stack gap2 px4" role="list" aria-label="Conversations" data-testid="inbox-list">
        {visible.length === 0 ? (
          <EmptyState icon="search" title={`Aucun résultat pour « ${q.trim()} »`} testId="inbox-noresult">Essayez un nom de groupe ou de personne.</EmptyState>
        ) : visible.map((t) => {
          const p = preview(t.id, t.previewFr);
          return (
            <div role="listitem" key={t.id}>
              <ThreadRow testId={`thread-${t.id}`} title={t.titleFr} preview={p.text} time={p.time || t.timeFr} unread={unreadIn(t.id)} avatarId={t.memberIds[1] ?? t.memberIds[0]} wrap={long}
                onClick={() => go('chat-thread', [t.id])} />
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="screen msg-screen" data-testid="inbox">
      <AppHeader />
      <div className="screen-scroll">
        <LargeTitle title="Messages" sub={offline ? 'Hors ligne · conversations sur l’appareil' : totalUnread ? `${totalUnread} non lu${totalUnread > 1 ? 's' : ''}` : 'Tout est lu'} />
        {offline ? <div className="px4 mt3"><Banner tone="warning" title="Hors ligne">Les messages que vous écrivez restent en attente jusqu’au retour du réseau.</Banner></div> : null}
        <div className="px4 mt3">
          <SearchField value={q} onChange={setQ} placeholder="Rechercher une conversation…" label="Rechercher une conversation" />
        </div>
        <div className="mt3">{body}</div>
      </div>
    </div>
  );
}
