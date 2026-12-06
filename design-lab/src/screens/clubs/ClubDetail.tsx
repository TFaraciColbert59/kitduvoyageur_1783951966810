/** club-detail — planche 11.1 : héros, stats, « Rejoindre le club » / « Quitter le club » (réels), onglets Fil d’actus / Sorties / Membres, prochaines sorties. */
import { useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { km } from '../../core/format';
import { PEOPLE } from '../../data/people';
import { AppHeader } from '../../ds/Header';
import { Segmented } from '../../ds/Segmented';
import { Button, IconButton } from '../../ds/Button';
import { Badge } from '../../ds/Badge';
import { Icon } from '../../ds/Icon';
import { Avatar } from '../../ds/Identity';
import { EmptyState } from '../../ds/States';
import { ConfirmDialog } from '../../ds/Dialog';
import { OUTINGS, clubById, enrolledCount, isMember, membersOf, useClubs } from './data';
import { CThumb, Stat, blockedReason, refuse, useSimGate, OfflineNote } from './local';
import type { ScreenProps } from '../types';

export default function ClubDetail({ route }: ScreenProps) {
  const s = useDemo(); const sl = useClubs();
  const id = route.params[0] ?? 'club-vanoise';
  const club = clubById(id, sl.created);
  const [tab, setTab] = useState<'feed' | 'outings' | 'members'>('feed');
  const [leave, setLeave] = useState(false);
  const gate = useSimGate();
  if (!club) return <div className="screen"><AppHeader title="Club" /><div className="screen-scroll"><EmptyState icon="users" title="Club introuvable" testId="club-missing">Ce club n’existe pas ou a été supprimé.</EmptyState></div></div>;

  const member = isMember(club.id, s.clubs), role = s.clubs.role[club.id];
  const pending = sl.clubReq.includes(club.id), priv = club.privacy === 'private';
  const outings = [...OUTINGS, ...sl.createdOutings].filter((o) => o.clubId === club.id);
  const posts = s.posts.filter((p) => p.visibility === 'club' && club.id === 'club-vanoise');

  const join = () => {
    const b = blockedReason(); if (b) return refuse(b);
    if (priv) { useClubs.getState().set((d) => { d.clubReq.push(club.id); }); s.toast({ tone: 'info', textFr: 'Demande envoyée à l’organisateur. Vous serez membre après validation.' }); return; }
    s.set((d) => { if (!d.clubs.joined.includes(club.id)) d.clubs.joined.push(club.id); d.clubs.role[club.id] = 'membre'; });
    s.toast({ tone: 'success', textFr: `Bienvenue dans ${club.nameFr}` });
  };
  const cancelReq = () => { useClubs.getState().set((d) => { d.clubReq = d.clubReq.filter((x) => x !== club.id); }); s.toast({ tone: 'info', textFr: 'Demande annulée' }); };
  const tryLeave = () => {
    const b = blockedReason(); if (b) return refuse(b);
    if (role === 'organisateur') return refuse('Vous organisez ce club : transférez l’organisation avant de le quitter.');
    setLeave(true);
  };
  const doLeave = () => { outings.forEach((o) => { const st = s.clubs.enroll[o.id] ?? 'open'; if (st === 'requested' || st === 'enrolled' || st === 'waitlisted') s.enroll(o.id, 'CANCEL'); });
    s.set((d) => { d.clubs.joined = d.clubs.joined.filter((x) => x !== club.id); delete d.clubs.role[club.id]; }); setLeave(false); s.toast({ tone: 'info', textFr: `Vous avez quitté ${club.nameFr}` }); };

  const cta = member ? <Button variant="secondary" icon="log-out" onClick={tryLeave} data-testid="club-leave">Quitter le club</Button>
    : pending ? <Button variant="secondary" onClick={cancelReq} data-testid="club-cancel-request">Annuler ma demande</Button>
    : <Button variant="primary" icon={priv ? 'user-plus' : undefined} onClick={join} disabled={s.env.session === 'guest'} data-testid="club-join">{priv ? 'Demander à rejoindre' : 'Rejoindre le club'}</Button>;

  return (
    <div className="screen" data-testid="club-detail">
      <AppHeader title={club.nameFr} actions={<IconButton icon="ellipsis" label="Plus d’actions" variant="glass" onClick={() => s.toast({ tone: 'info', textFr: 'Signaler ou partager : bientôt' })} />} />
      <div className="screen-scroll">
        <div className="cl-chips">
          <span className="l-chip"><Icon name="shield" size={15} />Club</span><span className="l-chip"><Icon name="hiker" size={15} />{club.activityFr}</span>
          <Badge tone={priv ? 'warning' : 'neutral'} icon={priv ? 'lock' : 'globe'}>{priv ? 'Privé' : 'Public'}</Badge>
          {member ? <Badge tone="success" icon="check">{role === 'organisateur' ? 'Organisateur' : 'Membre'}</Badge> : null}
        </div>
        <div className="cl-hero"><CThumb seed={club.id} kind={club.kind} src={club.src} w="100%" h="100%" label={`Illustration du club ${club.nameFr}`} />
          <span className="cl-hero-logo" aria-hidden><Icon name="mountain" size={26} stroke={1.6} /></span></div>
        <p className="cl-lead mt3">{club.bioFr}</p>
        <div className="cl-stats">
          <Stat icon="users" value={String(membersOf(club, s.clubs))} label="membres" /><Stat icon="calendar" value={club.perMonthFr} label="sorties / mois" /><Stat icon="activity" value="Active" label="Activité" />
        </div>
        <div className="cl-stack"><OfflineNote what="Rejoindre ou quitter un club" />{cta}</div>
        {pending ? <p className="t-foot c2 mt2" role="status" data-testid="club-pending">Demande en attente : l’organisateur ({PEOPLE[club.organizerId]?.nameFr}) doit la valider.</p> : null}

        <div className="mt3"><Segmented label="Contenu du club" value={tab} onChange={setTab} options={[{ id: 'feed', label: 'Fil d’actus' }, { id: 'outings', label: 'Sorties' }, { id: 'members', label: 'Membres' }]} /></div>
        {gate ?? (tab === 'feed' ? (
          priv && !member ? <EmptyState icon="lock" title="Fil réservé aux membres" testId="club-feed-locked">Rejoignez le club pour voir les actualités.</EmptyState>
            : posts.length === 0 ? <EmptyState icon="message-circle" title="Pas encore d’actualité" testId="club-feed-empty">Les publications du club apparaîtront ici.</EmptyState>
            : <div className="cl-stack">{posts.map((p) => (
              <article key={p.id} className="l-card" data-testid={`club-post-${p.id}`}>
                <div className="row gap2"><Avatar id={p.authorId} size={36} /><div><div className="t-sub w6">{PEOPLE[p.authorId]?.nameFr}</div><div className="t-cap c2">{p.createdFr}</div></div></div>
                <p className="t-body mt2" style={{ margin: '8px 0 0' }}>{p.textFr}</p>
                <div className="row gap3 mt2 t-cap c2"><span className="row gap1"><Icon name="heart" size={15} />{p.likes}</span><span className="row gap1"><Icon name="message-circle" size={15} />{p.comments.length}</span></div>
              </article>))}</div>
        ) : tab === 'outings' ? (
          outings.length === 0 ? <EmptyState icon="calendar" title="Aucune sortie prévue" testId="club-outings-empty" action={role === 'organisateur' ? <Button variant="secondary" onClick={() => go('outing-create', [club.id])}>Organiser une sortie</Button> : undefined}>Les prochaines sorties apparaîtront ici.</EmptyState>
            : <div className="l-group mt3">{outings.map((o) => (
              <button key={o.id} type="button" className="cl-item" onClick={() => go('outing-detail', [o.id])} data-testid={`club-outing-${o.id}`}>
                <CThumb seed={o.id} kind={o.kind} src={o.src} />
                <span className="cl-item-main"><span className="cl-item-t">{o.nameFr}</span><span className="cl-item-s">{o.dateFr} · {o.timeFr}</span>
                  <span className="cl-item-s"><Icon name="map-pin" size={14} />{km(o.km)} · {o.levelFr} · {enrolledCount(o, sl, s.clubs.enroll[o.id] ?? 'open')}/{o.capacity}</span></span>
                <Icon name="chevron-right" size={18} className="l-row-chev" />
              </button>))}</div>
        ) : (
          priv && !member ? <EmptyState icon="lock" title="Liste réservée aux membres" testId="club-members-locked">Les membres d’un club privé ne sont visibles que par ses membres.</EmptyState>
            : <div className="l-group mt3">{[club.organizerId, ...['u-claire', 'u-mathieu', 'u-hugo'].filter((x) => x !== club.organizerId)].slice(0, 4).map((u, i) => (
              <div key={u} className="cl-req"><Avatar id={u} size={40} /><div style={{ flex: 1, minWidth: 0 }}><div className="t-sub w6 ellipsis">{PEOPLE[u]?.nameFr}</div><div className="t-cap c2">{i === 0 ? 'Organisateur' : 'Membre'} · {PEOPLE[u]?.level}</div></div></div>))}
              {member ? <div className="cl-req"><Avatar id="u-tony" size={40} /><div style={{ flex: 1 }}><div className="t-sub w6">Tony Martin (vous)</div><div className="t-cap c2">{role === 'organisateur' ? 'Organisateur' : 'Membre'}</div></div></div> : null}</div>
        ))}
        {tab === 'outings' && role === 'organisateur' && outings.length > 0 ? <div className="mt3"><Button variant="secondary" icon="plus" block onClick={() => go('outing-create', [club.id])}>Organiser une sortie</Button></div> : null}
      </div>
      <ConfirmDialog open={leave} title={`Quitter ${club.nameFr} ?`} confirmLabel="Quitter le club" destructive onCancel={() => setLeave(false)} onConfirm={doLeave} testId="leave-dialog">
        Vous n’aurez plus accès au fil ni aux sorties réservées aux membres. Vos inscriptions aux sorties du club seront annulées.
      </ConfirmDialog>
    </div>
  );
}
