/** Recherche dans une conversation : messages (mot surligné), fichiers. Téléchargement simulé. */
import { useState, type ReactNode } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { SearchField } from '../../ds/Form';
import { Segmented } from '../../ds/Segmented';
import { IconButton } from '../../ds/Button';
import { Icon } from '../../ds/Icon';
import { EmptyState } from '../../ds/States';
import { Badge } from '../../ds/Badge';
import { PEOPLE } from '../../data/people';
import { useMessaging } from './state';
import { GlassPanel } from './local';
import type { ScreenProps } from '../types';

type Tab = 'all' | 'messages' | 'files';

/** Surligne les occurrences (fond vert LKDV, pas de jaune vif). */
function highlight(text: string, q: string): ReactNode {
  if (!q) return text;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return (<>{text.slice(0, i)}<mark className="msg-hit">{text.slice(i, i + q.length)}</mark>{highlight(text.slice(i + q.length), q)}</>);
}

export default function ChatSearch({ route }: ScreenProps) {
  const threadId = route.params[0] ?? 't-alpes';
  const s = useDemo();
  const ms = useMessaging();
  const [tab, setTab] = useState<Tab>('all');
  const q = ms.query.trim();
  const hits = q ? s.messages.filter((m) => m.threadId === threadId && m.textFr.toLowerCase().includes(q.toLowerCase())) : [];
  const files = ms.files.filter((f) => f.threadId === threadId && (!q || f.labelFr.toLowerCase().includes(q.toLowerCase())));
  const showMsgs = tab !== 'files';
  const showFiles = tab !== 'messages';
  const count = (showMsgs ? hits.length : 0) + (showFiles ? files.length : 0);
  const setQuery = (v: string) => useMessaging.getState().set((d) => { d.query = v; });

  return (
    <div className="screen msg-screen" data-testid="chat-search">
      <AppHeader title="Rechercher" />
      <div className="screen-scroll">
        <div className="px4 mt2"><SearchField value={ms.query} onChange={setQuery} placeholder="Rechercher dans la conversation" label="Rechercher dans la conversation" /></div>
        <div className="px4 mt3">
          <Segmented<Tab> label="Type de résultat" value={tab} onChange={setTab}
            options={[{ id: 'all', label: 'Tout' }, { id: 'messages', label: 'Messages' }, { id: 'files', label: 'Fichiers' }]} />
        </div>
        <p className="t-sub c2 px4 mt2" aria-live="polite" data-testid="search-count">{q ? `${count} résultat${count > 1 ? 's' : ''}` : 'Saisissez un mot'}</p>

        {q && count === 0 ? (
          <EmptyState icon="search" title={`Aucun résultat pour « ${q} »`} testId="search-empty">Essayez un autre mot ou un nom de fichier.</EmptyState>
        ) : null}

        {q && showMsgs && hits.length ? (
          <div className="px4 mt2"><GlassPanel testId="search-messages">
            {hits.map((m) => (
              <button key={m.id} type="button" onClick={() => go('chat-thread', [threadId])}
                style={{ width: '100%', minHeight: 56, padding: '10px 14px', background: 'transparent', border: 0, color: '#fff', textAlign: 'left', cursor: 'pointer' }}>
                <span className="row between gap2" style={{ display: 'flex' }}>
                  <span style={{ fontWeight: 600 }}>{m.authorId === 'u-tony' ? 'Vous' : PEOPLE[m.authorId]?.nameFr ?? 'Membre'}</span>
                  <span className="t-cap c3">{m.atFr}</span>
                </span>
                <span style={{ display: 'block', marginTop: 2 }}>{highlight(m.textFr, q)}</span>
              </button>
            ))}
          </GlassPanel></div>
        ) : null}

        {q && showFiles && files.length ? (
          <div className="px4 mt3">
            <h3 className="t-eyebrow c2" style={{ margin: '0 0 8px' }}>Fichiers ({files.length})</h3>
            <GlassPanel testId="search-files">
              {files.map((f) => (
                <div key={f.id} className="row between gap2" style={{ padding: '10px 14px', minHeight: 56, display: 'flex' }}>
                  <span className="row gap2" style={{ display: 'flex', minWidth: 0 }}>
                    <Icon name="file-text" size={20} />
                    <span style={{ minWidth: 0 }}><span className="ellipsis" style={{ display: 'block', fontWeight: 600 }}>{highlight(f.labelFr, q)}</span><span className="t-cap c2">{f.sizeFr}</span></span>
                  </span>
                  <IconButton icon="download" label={`Télécharger ${f.labelFr} (simulé)`} variant="glass"
                    onClick={() => s.toast({ tone: 'info', textFr: 'Téléchargement simulé (maquette)' })} />
                </div>
              ))}
            </GlassPanel>
            <p className="t-cap c2" style={{ margin: '6px 4px 0' }}><Badge tone="neutral">Simulé</Badge> Aucun fichier n’est transféré dans la maquette.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
