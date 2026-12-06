/**
 * Primitives locales de la messagerie (composées à partir du DS). Manque DS signalé : ligne de conversation
 * avec pastille non lus, bulle à statut d'envoi, barre de saisie en verre.
 */
import type { FormEvent, ReactNode } from 'react';
import { Icon, type IconName } from '../../ds/Icon';
import { Avatar } from '../../ds/Identity';
import { Badge } from '../../ds/Badge';
import { Button, IconButton } from '../../ds/Button';
import { ME, type ChatMessage } from '../../core/store';

export function ThreadRow({ title, preview, time, unread, avatarId, onClick, wrap, testId }: {
  title: string; preview: string; time: string; unread: number; avatarId: string; onClick: () => void; wrap?: boolean; testId?: string;
}) {
  return (
    <button type="button" className="msg-row" onClick={onClick} data-testid={testId} aria-label={`${title}. ${unread ? `${unread} non lu${unread > 1 ? 's' : ''}. ` : ''}${preview}`}>
      <Avatar id={avatarId} size={48} />
      <span className="msg-row-body">
        <span className="row between gap2" style={{ display: 'flex' }}>
          <span className="msg-row-title ellipsis" style={{ minWidth: 0 }}>{title}</span>
          <span className="t-cap c3" style={{ flex: 'none' }}>{time}</span>
        </span>
        <span className="msg-row-sub" data-wrap={wrap ? 'true' : 'false'} style={{ display: 'block', marginTop: 2 }}>{preview}</span>
      </span>
      {unread ? <span className="msg-unread" aria-hidden>{unread}</span> : null}
    </button>
  );
}

export function GlassPanel({ children, className = '', testId }: { children: ReactNode; className?: string; testId?: string }) {
  return <div className={`msg-glass ${className}`} data-testid={testId}>{children}</div>;
}

const ATTACH_ICON: Record<NonNullable<ChatMessage['attachment']>['kind'], IconName> = { place: 'map-pin', gpx: 'file-text', photo: 'image' };

/** Statut d'envoi : texte + icône (jamais la couleur seule). « Envoyé » = accusé simulé du serveur uniquement. */
export function SendStatus({ m, offline, onRetry }: { m: ChatMessage; offline: boolean; onRetry: () => void }) {
  if (m.state === 'composing') return null;
  if (m.state === 'sending') return <span className="msg-status" role="status"><Icon name="refresh" size={13} />Envoi en cours…</span>;
  if (m.state === 'sent') return <span className="msg-status"><Icon name="check" size={13} />Envoyé (simulé)</span>;
  if (m.state === 'delivered') return <span className="msg-status"><Icon name="check" size={13} />Distribué</span>;
  if (m.state === 'read') return <span className="msg-status"><Icon name="eye" size={13} />Lu</span>;
  if (m.state === 'queued') return <span className="msg-status" data-tone="warn" role="status"><Icon name="clock" size={13} />En attente du réseau · pas encore envoyé</span>;
  return (
    <span className="msg-status" data-tone="warn" role="alert">
      <Icon name="octagon-x" size={13} />Échec de l’envoi
      <Button variant="secondary" size="sm" icon="refresh" disabled={offline} onClick={onRetry} data-testid={`retry-${m.id}`}
        onMouseDown={(e) => e.preventDefault()}>
        {offline ? 'Réessayer (réseau requis)' : 'Réessayer l’envoi'}
      </Button>
    </span>
  );
}

export function Bubble({ m, offline, onRetry, longText }: { m: ChatMessage; offline: boolean; onRetry: () => void; longText?: boolean }) {
  const mine = m.authorId === ME;
  return (
    <div className="stack" style={{ alignItems: mine ? 'flex-end' : 'flex-start' }} data-testid={`msg-${m.id}`}>
      {!mine ? <span className="t-cap c3" style={{ marginBottom: 2 }}>{m.atFr}</span> : null}
      <div className="msg-bubble" data-mine={mine ? 'true' : 'false'} data-state={m.state} style={longText ? { fontSize: 18 } : undefined}>
        {m.attachment ? (
          <div className="msg-attach">
            <Icon name={ATTACH_ICON[m.attachment.kind]} size={22} />
            <span className="grow" style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontWeight: 600 }}>{m.attachment.labelFr}</span>
              <Badge tone="neutral">Simulé</Badge>
            </span>
          </div>
        ) : null}
        {m.textFr ? <span style={{ display: 'block', marginTop: m.attachment ? 8 : 0 }}>{m.textFr}</span> : null}
        {mine ? <span className="t-cap" style={{ display: 'block', textAlign: 'right', opacity: 0.85 }}>{m.atFr}</span> : null}
      </div>
      {mine ? <SendStatus m={m} offline={offline} onRetry={onRetry} /> : null}
    </div>
  );
}

export function Composer({ value, onChange, onSend, onAttach, keyboard }: {
  value: string; onChange: (v: string) => void; onSend: () => void; onAttach: () => void; keyboard: number;
}) {
  const submit = (e: FormEvent) => { e.preventDefault(); onSend(); };
  return (
    <div style={{ paddingBottom: keyboard, flex: 'none' }}>
      <form className="msg-composer" onSubmit={submit} role="form" aria-label="Nouveau message">
        <IconButton icon="plus" label="Joindre un élément" onClick={onAttach} data-testid="composer-attach" />
        <label htmlFor="composer-input" className="sr-only">Écrire un message</label>
        <input id="composer-input" type="text" placeholder="Écrire un message…" value={value} onChange={(e) => onChange(e.target.value)} enterKeyHint="send" data-testid="composer-input" />
        {/* mousedown non déclenché : le champ garde le focus, donc le clavier ne se referme pas avant le clic (la barre ne saute pas). */}
        <IconButton icon="send" label="Envoyer le message" type="submit" disabled={!value.trim()} variant="solid" data-testid="composer-send"
          onMouseDown={(e) => e.preventDefault()} />
      </form>
    </div>
  );
}
