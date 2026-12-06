/**
 * Fil de conversation. Envoi réel dans la machine MESSAGE : composing → sending → sent | failed ; hors ligne → queued (jamais « envoyé »).
 * Le champ de saisie reste visible au-dessus du clavier (env.keyboard).
 */
import { useEffect, useRef, useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { IconButton } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { EmptyState } from '../../ds/States';
import { useMessaging } from './state';
import { sendMessage, retryMessage, flushQueued, markRead } from './logic';
import { Bubble, Composer } from './local';
import type { ScreenProps } from '../types';

export default function ChatThread({ route }: ScreenProps) {
  const threadId = route.params[0] ?? 't-alpes';
  const s = useDemo();
  const thread = useMessaging((x) => x.threads.find((t) => t.id === threadId));
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const offline = s.env.net === 'offline';
  const msgs = s.messages.filter((m) => m.threadId === threadId);

  useEffect(() => { markRead(threadId); }, [threadId]);
  useEffect(() => { if (!offline) flushQueued(threadId); }, [offline, threadId]);
  useEffect(() => { endRef.current?.scrollIntoView?.({ block: 'end' }); }, [msgs.length]);

  if (!thread || thread.left) {
    return (
      <div className="screen msg-screen" data-testid="chat-thread">
        <AppHeader />
        <div className="screen-scroll">
          <EmptyState icon="message-circle" title={thread ? 'Vous avez quitté ce groupe' : 'Conversation introuvable'} testId="thread-missing">
            Les messages déjà reçus restent sur l’appareil.
          </EmptyState>
        </div>
      </div>
    );
  }

  const send = () => {
    const t = draft.trim();
    if (!t) return;
    sendMessage(threadId, t);
    setDraft('');
  };

  return (
    <div className="screen msg-screen" data-testid="chat-thread">
      <AppHeader
        title={thread.titleFr}
        actions={
          <>
            <IconButton icon="video" label="Appel vidéo" onClick={() => go('video-call', [threadId])} data-testid="thread-video" />
            <IconButton icon="info" label="Infos de la conversation" onClick={() => go(thread.kind === 'group' ? 'group-info' : 'group-settings', [threadId])} data-testid="thread-info" />
          </>
        }
      />
      <div className="screen-scroll" style={{ paddingTop: 8 }} data-testid="thread-scroll">
        {offline ? (
          <div className="px4 mt2">
            <Banner tone="warning" title="Hors ligne">Vos messages partent au retour du réseau. Aucun n’est marqué « envoyé » sans accusé du serveur.</Banner>
          </div>
        ) : null}
        <div className="stack gap3 px4 mt3" role="log" aria-live="polite" aria-label={`Messages · ${thread.titleFr}`}>
          {msgs.map((m) => (
            <Bubble key={m.id} m={m} offline={offline} longText={s.prefs.longContent} onRetry={() => retryMessage(m.id)} />
          ))}
          <div ref={endRef} />
        </div>
      </div>
      <Composer value={draft} onChange={setDraft} onSend={send} onAttach={() => go('share-sheet', [threadId])} keyboard={s.env.keyboard} />
    </div>
  );
}
