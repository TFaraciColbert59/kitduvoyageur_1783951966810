'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Mail, MessageCircle, Send, Share2, Smartphone, X } from 'lucide-react';
import Icon from '@/components/ui/Icon';
import { useToast } from '@/contexts/ToastContext';
import { usePostShareTargets } from './usePostShareTargets';
import type { FeedPost } from './useCommunityFeed';
import type { CommunityAuthReason } from './usePostInteractions';

export interface PostSharePanelProps {
  post: FeedPost;
  user: any;
  onClose: () => void;
  onRequireAuth?: (reason: CommunityAuthReason) => void;
  permalinkOverride?: string;
}

function Avatar({ url, name }: { url?: string | null; name?: string | null }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- avatar distant
    return <img src={url} alt="" width={32} height={32} loading="lazy" decoding="async" className="h-8 w-8 rounded-full object-cover" />;
  }
  return (
    <span className="grid h-8 w-8 place-items-center rounded-full bg-[#ddebd8] text-[12px] font-bold text-[#17402C]">
      {(name || 'V').charAt(0).toUpperCase()}
    </span>
  );
}

export function PostSharePanel({ post, user, onClose, onRequireAuth, permalinkOverride }: PostSharePanelProps) {
  const { toast } = useToast();
  const { conversations, loading, error, sending, send } = usePostShareTargets(user?.id);
  const [copied, setCopied] = useState(false);
  const [query, setQuery] = useState('');
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [externalAppsOpen, setExternalAppsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
  const filteredConversations = conversations.filter((conversation) => {
    const text = query.trim().toLowerCase();
    if (!text) return true;
    return `${conversation.title || ''} ${conversation.name || ''}`.toLowerCase().includes(text);
  });

  const permalink =
    permalinkOverride ||
    `${typeof window !== 'undefined' ? window.location.origin : ''}/communaute?post=${post.id}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(permalink);
      setCopied(true);
      toast('Lien copié.', 'success');
    } catch {
      toast('Copie impossible.', 'error');
    }
  };

  const shareTitle =
    (typeof post.title === 'string' && post.title.trim()) ||
    'Publication · Le Kit du Voyageur';
  const shareText =
    (typeof post.content === 'string' && post.content.trim().slice(0, 140)) ||
    'Découvre cette aventure sur Le Kit du Voyageur';

  const canUseWebShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const triggerSystemShare = async () => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: shareTitle, text: shareText, url: permalink });
        setExternalAppsOpen(false);
        return true;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return true;
    }
    return false;
  };

  const shareNative = async () => {
    if (canUseWebShare) {
      const handled = await triggerSystemShare();
      if (handled) return;
    }
    setExternalAppsOpen((open) => !open);
  };

  const encodedUrl = encodeURIComponent(permalink);
  const encodedMsg = encodeURIComponent(`${shareTitle} — ${permalink}`);
  const encodedTextOnly = encodeURIComponent(shareText);
  const externalAppTargets = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodedMsg}`,
      icon: <MessageCircle size={17} aria-hidden="true" />,
      tone: 'is-whatsapp',
    },
    {
      id: 'sms',
      label: 'Messages',
      href: `sms:?&body=${encodedMsg}`,
      icon: <Smartphone size={17} aria-hidden="true" />,
      tone: 'is-sms',
    },
    {
      id: 'telegram',
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTextOnly}`,
      icon: <Send size={16} aria-hidden="true" />,
      tone: 'is-telegram',
    },
    {
      id: 'x',
      label: 'X',
      href: `https://twitter.com/intent/tweet?text=${encodedTextOnly}&url=${encodedUrl}`,
      icon: <Share2 size={16} aria-hidden="true" />,
      tone: 'is-x',
    },
    {
      id: 'mail',
      label: 'E-mail',
      href: `mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodedMsg}`,
      icon: <Mail size={16} aria-hidden="true" />,
      tone: 'is-mail',
    },
  ] as const;

  // Copier le lien / partager vers une app : en haut à droite de la carte, à
  // la place et au gabarit des « ··· » (même hauteur que la pastille auteur).
  const rootRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<{ pointerId: number; startY: number } | null>(null);
  const [topHost, setTopHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setTopHost(rootRef.current?.closest<HTMLElement>('.lkdv-feed-post') ?? null);
  }, []);

  const actionButtons = (
    <div className={topHost ? 'lkdv-share-top' : 'lkdv-share-header-actions'} role="group" aria-label="Partager ailleurs">
      <button type="button" aria-label={copied ? 'Lien copié' : 'Copier le lien'} onClick={() => void copy()}>
        <Icon name="link" size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Envoyer vers une autre app"
        aria-expanded={externalAppsOpen}
        onClick={() => void shareNative()}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12M8 7l4-4 4 4M6 11v9h12v-9" />
        </svg>
      </button>
      <button type="button" aria-label="Fermer" onClick={onClose}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <div
      ref={rootRef}
      className="lkdv-post-panel lkdv-share-panel"
      role="dialog"
      aria-modal="true"
      aria-label={permalinkOverride ? 'Partager' : 'Partager la publication'}
      onPointerDown={(e) => {
        if (e.button > 0) return;
        const body = rootRef.current?.querySelector('.lkdv-share-list') as HTMLElement | null;
        if (body && body.scrollTop > 2) return;
        swipeStartRef.current = { pointerId: e.pointerId, startY: e.clientY };
      }}
      onPointerUp={(e) => {
        const sw = swipeStartRef.current;
        swipeStartRef.current = null;
        if (sw && sw.pointerId === e.pointerId && e.clientY - sw.startY > 48) {
          onClose();
        }
      }}
      onPointerCancel={() => {
        swipeStartRef.current = null;
      }}
    >
      {!topHost && (
        <div className="lkdv-share-panel-header">
          <strong className="lkdv-share-panel-title">Partager l’aventure</strong>
          {actionButtons}
        </div>
      )}

      <div id={`share-conv-${post.id}`} className="lkdv-post-panel-body lkdv-share-list">
        {externalAppsOpen ? (
          <div className="lkdv-share-ext-tray" role="region" aria-label="Partager vers une autre application">
            <div className="lkdv-share-ext-head">
              <span>Partager vers une app</span>
              <button
                type="button"
                className="lkdv-share-ext-close"
                aria-label="Fermer les applications de partage"
                onClick={() => setExternalAppsOpen(false)}
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
            <div className="lkdv-share-ext-grid">
              {externalAppTargets.map((app) => (
                <a
                  key={app.id}
                  href={app.href}
                  target={app.id === 'sms' || app.id === 'mail' ? undefined : '_blank'}
                  rel={app.id === 'sms' || app.id === 'mail' ? undefined : 'noopener noreferrer'}
                  className={`lkdv-share-ext-btn ${app.tone}`}
                  onClick={() => setExternalAppsOpen(false)}
                >
                  <span className="lkdv-share-ext-ico">{app.icon}</span>
                  <span>{app.label}</span>
                </a>
              ))}
              <button
                type="button"
                className="lkdv-share-ext-btn is-copy"
                onClick={() => {
                  void copy();
                  setExternalAppsOpen(false);
                }}
              >
                <span className="lkdv-share-ext-ico">
                  <Copy size={16} aria-hidden="true" />
                </span>
                <span>{copied ? 'Copié' : 'Copier'}</span>
              </button>
            </div>
          </div>
        ) : null}

        {!user?.id ? (
          <button type="button" className="lkdv-section-action" aria-label="Se connecter pour envoyer" onClick={() => onRequireAuth?.('comment')}>
            <Icon name="lock" size={18} aria-hidden="true" />
          </button>
        ) : loading ? (
          <p className="lkdv-section-loading">Chargement des conversations…</p>
        ) : error ? (
          <p className="lkdv-section-empty">
            {error === 'unauthenticated'
              ? 'Connecte-toi pour envoyer en message privé.'
              : 'Impossible de charger les conversations. Utilise le lien ci-dessus.'}
          </p>
        ) : filteredConversations.length === 0 ? (
          <p className="lkdv-section-empty">{query.trim() ? 'Aucun destinataire trouvé.' : 'Aucune conversation pour l’instant.'}</p>
        ) : (
          filteredConversations.map((conversation) => {
            const title = conversation.title || conversation.name || 'Conversation';
            const alreadySent = sentIds.includes(conversation.id);
            return (
              <div key={conversation.id} className={`lkdv-share-conv${alreadySent ? ' is-sent' : ''}`}>
                <Avatar url={conversation.avatar_url} name={title} />
                <div>
                  <b>{title}</b>
                  <small>{conversation.type === 'group' ? 'Groupe' : 'Message privé'}</small>
                </div>
                <button
                  type="button"
                  disabled={sending === conversation.id}
                  className={alreadySent ? 'is-sent' : undefined}
                  aria-label={alreadySent ? `Envoyé à ${title}` : `Envoyer à ${title}`}
                  onClick={async () => {
                    const ok = await send(post.id, conversation.id);
                    if (ok) {
                      setSentIds((prev) =>
                        prev.includes(conversation.id) ? prev : [...prev, conversation.id],
                      );
                    }
                    toast(ok ? `Envoyé à ${title}.` : 'Envoi impossible.', ok ? 'success' : 'error');
                  }}
                >
                  {sending === conversation.id ? (
                    '…'
                  ) : alreadySent ? (
                    <Check size={15} strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    <Icon name="send" size={15} aria-hidden="true" />
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Recherche : seule commande du bas, petite, au style de la barre d'action. */}
      <label className="lkdv-share-search">
        <Icon name="search" size={15} aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher"
          aria-label="Rechercher une personne ou un groupe"
        />
      </label>

      {topHost ? createPortal(actionButtons, topHost) : null}
    </div>
  );
}

export default PostSharePanel;
