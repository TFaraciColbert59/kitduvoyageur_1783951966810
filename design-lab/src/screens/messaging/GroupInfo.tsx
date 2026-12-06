/** Infos du groupe : membres et rôles, itinéraire partagé, quitter le groupe (confirmation). */
import { useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Badge } from '../../ds/Badge';
import { Banner } from '../../ds/Banner';
import { ConfirmDialog } from '../../ds/Dialog';
import { EmptyState, ErrorState } from '../../ds/States';
import { Icon } from '../../ds/Icon';
import { Avatar } from '../../ds/Identity';
import { Thumb } from '../../ds/Thumb';
import { PEOPLE } from '../../data/people';
import { useMessaging, threadById } from './state';
import { GlassPanel } from './local';
import type { ScreenProps } from '../types';

export default function GroupInfo({ route }: ScreenProps) {
  const threadId = route.params[0] ?? 't-alpes';
  const s = useDemo();
  const ms = useMessaging();
  const [asking, setAsking] = useState(false);
  const thread = threadById(threadId);
  const offline = s.env.net === 'offline';

  if (!thread || thread.left) {
    return (
      <div className="screen msg-screen" data-testid="group-info">
        <AppHeader title="Infos du groupe" />
        <div className="screen-scroll">
          <EmptyState icon="users" title="Vous n’êtes plus dans ce groupe" testId="group-left">Les messages reçus restent sur l’appareil.</EmptyState>
        </div>
      </div>
    );
  }

  const leave = () => {
    useMessaging.getState().set((d) => { const t = d.threads.find((x) => x.id === threadId); if (t) t.left = true; });
    s.toast({ tone: 'info', textFr: `Vous avez quitté « ${thread.titleFr} »` });
    setAsking(false);
    go('inbox', [], { replace: true });
  };

  return (
    <div className="screen msg-screen" data-testid="group-info">
      <AppHeader title="Infos du groupe" />
      <div className="screen-scroll">
        <div className="px4 mt2" style={{ borderRadius: 22, overflow: 'hidden' }}>
          <Thumb seed={thread.id} kind="mountain" w="100%" h={120} radius={22} />
        </div>
        <div className="px4 mt3">
          <h2 className="t-title2" style={{ margin: 0, color: '#fff' }}>{thread.titleFr}</h2>
          <p className="t-sub c2" style={{ margin: '2px 0 0' }}>Privé · membres seulement</p>
        </div>
        {offline ? <div className="px4 mt3"><Banner tone="warning" title="Hors ligne">Quitter le groupe demande le réseau.</Banner></div> : null}

        <div className="px4 mt3">
          <h3 className="t-eyebrow c2" style={{ margin: '0 0 8px' }}>Membres ({thread.memberIds.length})</h3>
          {ms.membersFailed ? (
            <ErrorState title="Membres indisponibles" testId="members-error" onRetry={() => useMessaging.getState().set((d) => { d.membersFailed = false; })}>
              La liste des membres n’a pas pu être chargée.
            </ErrorState>
          ) : (
            <GlassPanel testId="members">
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {thread.memberIds.map((id) => (
                  <li key={id} className="row between gap2" style={{ padding: '10px 14px', minHeight: 56, display: 'flex' }} data-testid={`member-${id}`}>
                    <span className="row gap2" style={{ display: 'flex', minWidth: 0 }}>
                      <Avatar id={id} size={36} />
                      <span className="ellipsis" style={{ fontWeight: 600 }}>{PEOPLE[id]?.nameFr ?? 'Membre'}</span>
                    </span>
                    <Badge tone={ms.roles[id] === 'Organisateur' ? 'brand' : 'neutral'}>{ms.roles[id] ?? 'Membre'}</Badge>
                  </li>
                ))}
              </ul>
            </GlassPanel>
          )}
        </div>

        <div className="px4 mt3">
          <GlassPanel>
            <button type="button" className="row between gap2" onClick={() => go('route-detail', ['vanoise-col'])}
              style={{ width: '100%', minHeight: 56, padding: '10px 14px', background: 'transparent', border: 0, color: '#fff', display: 'flex', textAlign: 'left', cursor: 'pointer' }}>
              <span className="row gap2" style={{ display: 'flex' }}><Icon name="route" size={20} />
                <span><span style={{ display: 'block', fontWeight: 600 }}>Itinéraire partagé</span><span className="t-cap c2">Voir le tracé sur la carte</span></span>
              </span>
              <Icon name="chevron-right" size={18} />
            </button>
          </GlassPanel>
        </div>

        <div className="px4 mt4">
          <Button variant="destructive" block icon="log-out" disabled={offline} onClick={() => setAsking(true)} data-testid="leave-group">
            Quitter le groupe
          </Button>
        </div>
      </div>
      <ConfirmDialog open={asking} title={`Quitter « ${thread.titleFr} » ?`} confirmLabel="Quitter le groupe" destructive
        onCancel={() => setAsking(false)} onConfirm={leave} testId="leave-confirm">
        Vous ne recevrez plus les messages de ce groupe. Les messages déjà reçus restent sur l’appareil.
      </ConfirmDialog>
    </div>
  );
}
