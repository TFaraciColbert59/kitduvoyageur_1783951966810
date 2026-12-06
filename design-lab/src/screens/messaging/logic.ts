/**
 * Moteur d'envoi des messages (machine MESSAGE du store). Rien n'est marqué « envoyé » sans accusé simulé du serveur :
 * hors ligne → `queued` (en attente), en ligne → `sending` puis `sent` (ou `failed` si l'échec simulé est armé).
 * Tous les délais sont simulés (setTimeout local), aucun appel réseau.
 */
import { useDemo, ME, type ChatMessage } from '../../core/store';
import { useMessaging } from './state';

const ACK_MS = 700;
const offline = () => useDemo.getState().env.net === 'offline';

/** Accusé simulé : sending → sent, ou sending → failed (hors ligne au moment de l'accusé, ou échec armé). */
export function scheduleAck(id: string) {
  window.setTimeout(() => {
    const m = useDemo.getState().messages.find((x) => x.id === id);
    if (!m || m.state !== 'sending') return;
    const net = offline();
    const armed = useMessaging.getState().failNext;
    if (!net && armed) useMessaging.getState().set((d) => { d.failNext = false; });
    useDemo.getState().message(id, net || armed ? 'FAIL' : 'ACK');
  }, ACK_MS);
}

/** Envoie un message (texte ou pièce jointe simulée). Renvoie l'id ; l'état réel dépend du réseau. */
export function sendMessage(threadId: string, textFr: string, attachment?: ChatMessage['attachment']): string {
  const seq = useMessaging.getState().seq + 1;
  useMessaging.getState().set((d) => { d.seq = seq; });
  const id = `m-new-${seq}`;
  useDemo.getState().set((d) => {
    d.messages.push({ id, threadId, authorId: ME, textFr, atFr: 'à l’instant', state: 'composing', attachment });
  });
  const net = offline();
  useDemo.getState().message(id, net ? 'SEND_OFFLINE' : 'SEND_ONLINE');
  if (!net) scheduleAck(id);
  return id;
}

/** Réessayer : refusé hors ligne (aucun faux succès). */
export function retryMessage(id: string): boolean {
  if (offline()) return false;
  const ok = useDemo.getState().message(id, 'RETRY');
  if (ok) scheduleAck(id);
  return ok;
}

/** Retour du réseau : les messages en attente partent réellement (queued → sending → sent). */
export function flushQueued(threadId: string) {
  if (offline()) return;
  const queued = useDemo.getState().messages.filter((m) => m.threadId === threadId && m.state === 'queued');
  for (const m of queued) {
    if (useDemo.getState().message(m.id, 'NETWORK_BACK')) scheduleAck(m.id);
  }
}

/** Ouverture de la conversation : les messages reçus passent à « lu » via la machine. */
export function markRead(threadId: string) {
  const others = useDemo.getState().messages.filter((m) => m.threadId === threadId && m.authorId !== ME);
  for (const m of others) {
    if (m.state === 'sent') useDemo.getState().message(m.id, 'DELIVER');
    const cur = useDemo.getState().messages.find((x) => x.id === m.id);
    if (cur?.state === 'delivered') useDemo.getState().message(m.id, 'READ');
  }
}

export const unreadIn = (threadId: string) =>
  useDemo.getState().messages.filter((m) => m.threadId === threadId && m.authorId !== ME && m.state !== 'read').length;
