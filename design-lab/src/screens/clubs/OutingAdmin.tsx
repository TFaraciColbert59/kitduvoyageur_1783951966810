/** outing-admin — planche 30.4 : organisatrice Léa valide/refuse les demandes. Valider consomme une place (refusé si complet) ; la demande de Tony passe par la machine ENROLL. */
import { useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { km, dplus } from '../../core/format';
import { PEOPLE } from '../../data/people';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Segmented } from '../../ds/Segmented';
import { ProgressBar } from '../../ds/Data';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Badge } from '../../ds/Badge';
import { Icon } from '../../ds/Icon';
import { Avatar } from '../../ds/Identity';
import { EmptyState } from '../../ds/States';
import { ConfirmDialog } from '../../ds/Dialog';
import { enrolledCount, outingById, useClubs, nameShort } from './data';
import { CThumb, OfflineNote, blockedReason, refuse, useSimGate } from './local';
import type { ScreenProps } from '../types';

export default function OutingAdmin({ route }: ScreenProps) {
  const s = useDemo(); const sl = useClubs();
  const id = route.params[0] ?? 'outing-lacblanc';
  const o = outingById(id, sl.createdOutings);
  const [tab, setTab] = useState<'req' | 'ppl' | 'det'>('req');
  const [refusing, setRefusing] = useState<string | null>(null);
  const gate = useSimGate();
  if (!o) return <div className="screen"><AppHeader title="Administrer la sortie" /><div className="screen-scroll"><EmptyState icon="calendar" title="Sortie introuvable" testId="admin-missing">Elle a peut-être été supprimée.</EmptyState></div></div>;

  const actor = sl.actor[id] ?? o.organizerId, allowed = actor === o.organizerId;
  const st = s.clubs.enroll[id] ?? 'open';
  const count = enrolledCount(o, sl, st), left = o.capacity - count;
  const mineReq = st === 'requested';
  const pending = [...(mineReq ? [{ userId: 'u-tony', status: 'pending' as const }] : []), ...(sl.reqs[id] ?? []).filter((r) => r.status === 'pending')];
  const waitl = (sl.reqs[id] ?? []).filter((r) => r.status === 'waitlisted');
  const people = [...(sl.approved[id] ?? []), ...(st === 'enrolled' ? ['u-tony'] : [])];

  const guard = () => { if (!allowed) { refuse('Réservé à l’organisateur de la sortie.'); return false; } const b = blockedReason(); if (b) { refuse(b); return false; } return true; };
  const upd = (uid: string, status: 'approved' | 'refused' | 'waitlisted') => useClubs.getState().set((d) => { const r = (d.reqs[id] ?? []).find((x) => x.userId === uid); if (r) r.status = status; if (status === 'approved') (d.approved[id] ??= []).push(uid); });
  const approve = (uid: string) => {
    if (!guard()) return;
    if (left <= 0) return refuse('Sortie complète : mettez la demande en liste d’attente.');
    if (uid === 'u-tony') { if (s.enroll(id, 'APPROVE')) s.toast({ tone: 'success', textFr: 'Tony Martin est inscrit' }); return; }
    upd(uid, 'approved'); s.toast({ tone: 'success', textFr: `${PEOPLE[uid]?.nameFr.split(' ')[0]} est inscrit(e)` });
  };
  const toWaitlist = (uid: string) => { if (!guard()) return; if (uid === 'u-tony') { s.enroll(id, 'WAITLIST'); } else upd(uid, 'waitlisted'); s.toast({ tone: 'info', textFr: 'Mise en liste d’attente' }); };
  const refuseNow = () => { const uid = refusing; setRefusing(null); if (!uid || !guard()) return; if (uid === 'u-tony') s.enroll(id, 'CANCEL'); else upd(uid, 'refused'); s.toast({ tone: 'info', textFr: 'Demande refusée' }); };
  const promote = (uid: string) => { if (!guard()) return; if (left <= 0) return refuse('Aucune place libre pour l’instant.'); upd(uid, 'approved'); s.toast({ tone: 'success', textFr: 'Promu depuis la liste d’attente' }); };

  return (
    <div className="screen" data-testid="outing-admin" data-allowed={allowed}>
      <AppHeader title="Administrer la sortie" />
      <div className="screen-scroll">
        <LargeTitle title="Administrer la sortie" sub="Gérer les participants et les demandes" />
        {gate ?? <>
          <button type="button" className="cl-item cl-card" onClick={() => go('outing-detail', [id])}>
            <CThumb seed={o.id} kind={o.kind} src={o.src} w={72} h={72} />
            <span className="cl-item-main"><span className="cl-item-t">{o.nameFr}</span><span className="cl-item-s"><Icon name="calendar" size={14} />{o.dateFr} · {o.timeFr}</span><span className="cl-item-s"><Icon name="mountain" size={14} />{o.activityFr} · {dplus(o.gain)}</span></span>
            <Icon name="chevron-right" size={18} className="l-row-chev" />
          </button>
          <div className="mt3"><Banner tone={allowed ? 'info' : 'warning'} title={allowed ? `Vous agissez en tant que ${PEOPLE[actor]?.nameFr.split(' ')[0]} (organisat${actor === 'u-lea' ? 'rice' : 'eur'}, persona de démo)` : 'Accès en lecture seule'} testId="actor-banner">
            {allowed ? 'Valider ou refuser change réellement le nombre de places.' : 'Seul l’organisateur peut valider ou refuser des demandes : les boutons sont désactivés.'}</Banner></div>
          <div className="cl-kpis mt3">
            <div className="cl-kpi"><Icon name="users" size={24} stroke={1.5} /><div style={{ flex: 1 }}><div className="t-cap c2">Participants</div><div className="t-title3" data-testid="admin-count">{count} / {o.capacity}</div><ProgressBar value={Math.round((count / o.capacity) * 100)} label="Remplissage" /></div></div>
            <div className="cl-kpi"><Icon name="ticket" size={24} stroke={1.5} /><div><div className="t-cap c2">Places restantes</div><div className="t-title3" data-testid="admin-left">{Math.max(0, left)}</div></div></div>
          </div>
          <div className="mt3"><Segmented label="Sections" value={tab} onChange={setTab} options={[{ id: 'req', label: `Demandes (${pending.length})` }, { id: 'ppl', label: `Participants (${count})` }, { id: 'det', label: 'Détails' }]} /></div>
          <div className="mt3"><OfflineNote what="La gestion des demandes" /></div>
          {tab === 'req' ? <>
            <h2 className="t-headline" style={{ margin: '14px 6px 8px' }}>Demandes de participation</h2>
            {pending.length === 0 ? <EmptyState icon="inbox" title="Aucune demande en attente" testId="admin-empty">Les nouvelles demandes apparaîtront ici.</EmptyState> : (
              <div className="l-group" data-testid="req-list">{pending.map((r) => (
                <div key={r.userId} className="cl-req" data-testid={`req-${r.userId}`}>
                  <Avatar id={r.userId} size={44} />
                  <div style={{ flex: 1, minWidth: 0 }}><div className="t-sub w6 ellipsis">{r.userId === 'u-tony' ? 'Tony Martin (vous)' : PEOPLE[r.userId]?.nameFr}</div><div className="t-cap c2">Membre du club · niveau {PEOPLE[r.userId]?.level}</div>
                    {left <= 0 ? <Button variant="plain" size="sm" onClick={() => toWaitlist(r.userId)} data-testid={`wait-${r.userId}`}>Liste d’attente</Button> : null}</div>
                  <div className="cl-req-act"><button type="button" className="cl-ok" aria-label={`Valider ${nameShort(r.userId)}`} disabled={!allowed || left <= 0} onClick={() => approve(r.userId)} data-testid={`approve-${r.userId}`}><Icon name="check" size={22} /></button>
                    <button type="button" className="cl-no" aria-label={`Refuser ${nameShort(r.userId)}`} disabled={!allowed} onClick={() => setRefusing(r.userId)} data-testid={`refuse-${r.userId}`}><Icon name="circle-x" size={22} /></button></div>
                </div>))}</div>)}
            {left <= 0 && pending.length ? <p className="t-foot c2 mt2" role="status">Complet : valider est impossible tant qu’une place n’est pas libérée.</p> : null}
            {waitl.length ? <><h2 className="t-headline" style={{ margin: '16px 6px 8px' }}>Liste d’attente ({waitl.length})</h2><div className="l-group">{waitl.map((r) => (
              <div key={r.userId} className="cl-req"><Avatar id={r.userId} size={40} /><div style={{ flex: 1 }} className="t-sub w6">{PEOPLE[r.userId]?.nameFr}</div><Button size="sm" variant="secondary" disabled={!allowed || left <= 0} onClick={() => promote(r.userId)} data-testid={`promote-${r.userId}`}>Promouvoir</Button></div>))}</div></> : null}
            <div className="mt3"><Button variant="secondary" icon="user-plus" block onClick={() => s.toast({ tone: 'info', textFr: 'Invitation envoyée aux membres sélectionnés (simulée)' })}>Inviter des membres du club</Button></div>
          </> : tab === 'ppl' ? (
            <div className="l-group mt3">{people.map((u) => <div key={u} className="cl-req"><Avatar id={u} size={40} /><div className="t-sub w6" style={{ flex: 1 }}>{u === 'u-tony' ? 'Tony Martin (vous)' : PEOPLE[u]?.nameFr}</div><Badge tone="success" icon="check">Inscrit</Badge></div>)}
              <div className="cl-req"><Icon name="users" size={22} /><div className="t-sub" style={{ flex: 1 }}>{sl.baseOverride[id] ?? o.base} autres membres déjà inscrits</div></div></div>
          ) : (
            <div className="l-group cl-facts mt3"><div className="cl-fact"><Icon name="map-pin" size={20} /><span className="grow">{o.meetFr}</span></div><div className="cl-fact"><Icon name="mountain" size={20} /><span className="grow">{km(o.km)} · {dplus(o.gain)} · {o.levelFr}</span></div><div className="cl-fact"><Icon name="lock" size={20} /><span className="grow">{o.privacyFr}</span></div></div>
          )}
          <div className="cl-cta"><Button variant="primary" icon="pencil" onClick={() => go('outing-create', [o.clubId])} data-testid="admin-edit">Modifier la sortie</Button></div>
        </>}
      </div>
      <ConfirmDialog open={!!refusing} title="Refuser cette demande ?" confirmLabel="Refuser la demande" destructive onCancel={() => setRefusing(null)} onConfirm={refuseNow} testId="refuse-dialog">
        {refusing ? `${PEOPLE[refusing]?.nameFr.split(' ')[0]} ne sera pas inscrit(e). Aucune place n’est consommée.` : ''}
      </ConfirmDialog>
    </div>
  );
}
