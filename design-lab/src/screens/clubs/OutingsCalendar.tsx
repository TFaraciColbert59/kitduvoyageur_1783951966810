/** outings-calendar — planche 30.3 : Prochaines / Mes sorties / Invitations, mois de juillet 2026 avec points, liste filtrable par jour. Accepter une invitation passe par ENROLL. */
import { useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { km } from '../../core/format';
import { PEOPLE } from '../../data/people';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Segmented } from '../../ds/Segmented';
import { Button } from '../../ds/Button';
import { Icon } from '../../ds/Icon';
import { EmptyState } from '../../ds/States';
import { Badge } from '../../ds/Badge';
import { OUTINGS, TRIP_DAYS, enrolledCount, outingById, useClubs, type Outing } from './data';
import { CThumb, OfflineNote, blockedReason, refuse, useSimGate } from './local';
import type { ScreenProps } from '../types';

const OFFSET = 2; // 1er juillet 2026 = mercredi (lundi en premier)

export default function OutingsCalendar(_: ScreenProps) {
  const s = useDemo(); const sl = useClubs();
  const [tab, setTab] = useState<'next' | 'mine' | 'inv'>(sl.calTab);
  const [day, setDay] = useState<number | null>(null);
  const gate = useSimGate();
  const all = [...OUTINGS, ...sl.createdOutings];
  const stOf = (o: Outing) => s.clubs.enroll[o.id] ?? 'open';
  const mine = all.filter((o) => ['requested', 'enrolled', 'waitlisted'].includes(stOf(o)) || o.organizerId === 'u-tony');
  const pendingInv = sl.invites.filter((i) => i.status === 'pending');
  const covers = (o: Outing, d: number) => d >= o.day && d <= (o.endDay ?? o.day);
  const base = tab === 'mine' ? mine : all;
  const list = base.filter((o) => day === null || covers(o, day)).sort((a, b) => a.day - b.day);

  const accept = (invId: string, outingId: string) => {
    const b = blockedReason(); if (b) return refuse(b);
    const o = outingById(outingId, sl.createdOutings); if (!o) return;
    const st = s.clubs.enroll[outingId] ?? 'open', left = o.capacity - enrolledCount(o, sl, st);
    if (st !== 'open' && st !== 'cancelled') return refuse('Vous avez déjà une inscription ou une demande pour cette sortie.');
    if (left <= 0) { s.set((d) => { d.clubs.enroll[outingId] = 'full'; }); s.enroll(outingId, 'WAITLIST'); s.toast({ tone: 'info', textFr: 'Sortie complète : vous êtes sur liste d’attente.' }); }
    else { if (st === 'cancelled') s.enroll(outingId, 'REJOIN'); else s.enroll(outingId, 'JOIN'); s.enroll(outingId, 'APPROVE'); s.toast({ tone: 'success', textFr: 'Invitation acceptée : vous êtes inscrit.' }); }
    useClubs.getState().set((d) => { const i = d.invites.find((x) => x.id === invId); if (i) i.status = 'accepted'; });
  };
  const decline = (invId: string) => { const b = blockedReason(); if (b) return refuse(b); useClubs.getState().set((d) => { const i = d.invites.find((x) => x.id === invId); if (i) i.status = 'declined'; }); s.toast({ tone: 'info', textFr: 'Invitation déclinée' }); };

  const cells = [...Array(OFFSET).fill(0), ...Array.from({ length: 31 }, (_, i) => i + 1)];
  return (
    <div className="screen" data-testid="outings-calendar">
      <AppHeader title="Calendrier des sorties" />
      <div className="screen-scroll">
        <LargeTitle title="Calendrier des sorties" sub="Les événements de mes clubs" />
        <Segmented label="Sections" value={tab} onChange={setTab} options={[{ id: 'next', label: 'Prochaines' }, { id: 'mine', label: 'Mes sorties' }, { id: 'inv', label: `Invitations${pendingInv.length ? ` (${pendingInv.length})` : ''}` }]} />
        <OfflineNote what="L’inscription" />
        {tab !== 'inv' ? (
          <div className="l-card cl-cal mt3" data-testid="cal-grid">
            <div className="cl-cal-head"><button type="button" className="l-iconbtn" disabled aria-label="Mois précédent (démo : juillet seulement)"><Icon name="chevron-left" size={20} /></button><b>Juillet 2026</b><button type="button" className="l-iconbtn" disabled aria-label="Mois suivant (démo : juillet seulement)"><Icon name="chevron-right" size={20} /></button></div>
            <div className="cl-cal-grid" role="grid" aria-label="Juillet 2026">
              {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <div key={i} className="cl-dow" aria-hidden>{d}</div>)}
              {cells.map((d, i) => d === 0 ? <span key={i} /> : (
                <button key={i} type="button" className="cl-day" data-sel={day === d} data-trip={TRIP_DAYS.includes(d)} onClick={() => setDay(day === d ? null : d)} aria-pressed={day === d}
                  aria-label={`${d} juillet${all.filter((o) => covers(o, d)).length ? `, ${all.filter((o) => covers(o, d)).length} sortie(s)` : ''}${TRIP_DAYS.includes(d) ? ', voyage Les Alpes en refuge' : ''}`} data-testid={`day-${d}`}>
                  {d}<span className="cl-dots" aria-hidden>{all.filter((o) => covers(o, d)).slice(0, 3).map((o) => <i key={o.id} />)}</span>
                </button>))}
            </div>
            <p className="t-cap c2" style={{ margin: '8px 4px 0' }}>Souligné : votre voyage « Les Alpes en refuge » (12–14 juillet).</p>
          </div>) : null}

        {gate ?? (tab === 'inv' ? (
          pendingInv.length === 0 ? <EmptyState icon="mail" title="Aucune invitation" testId="inv-empty">Vos invitations de clubs apparaîtront ici.</EmptyState>
            : <div className="cl-stack" data-testid="inv-list">{pendingInv.map((i) => { const o = outingById(i.outingId, sl.createdOutings)!; return (
              <div key={i.id} className="l-card" data-testid={`inv-${i.id}`}>
                <div className="row gap3"><CThumb seed={o.id} kind={o.kind} src={o.src} /><div style={{ minWidth: 0 }}><div className="t-headline">{o.nameFr}</div><div className="t-cap c2">{o.dateFr} · {o.timeFr} · invité par {PEOPLE[i.fromId]?.nameFr.split(' ')[0]}</div></div></div>
                <div className="row gap2 mt3" style={{ justifyContent: 'flex-end' }}><Button size="sm" variant="tertiary" onClick={() => decline(i.id)} data-testid={`decline-${i.id}`}>Décliner</Button><Button size="sm" variant="secondary" onClick={() => accept(i.id, i.outingId)} data-testid={`accept-${i.id}`}>Accepter</Button></div>
              </div>); })}</div>
        ) : (
          <>
            <h2 className="t-headline" style={{ margin: '16px 6px 8px' }}>{day ? `Le ${day} juillet` : 'Sorties et événements'}</h2>
            {list.length === 0 ? <EmptyState icon="calendar" title={tab === 'mine' ? 'Aucune sortie inscrite' : 'Aucune sortie ce jour-là'} testId="cal-empty" action={day ? <Button variant="secondary" size="sm" onClick={() => setDay(null)}>Voir tout le mois</Button> : tab === 'mine' ? <Button variant="secondary" size="sm" onClick={() => setTab('next')}>Voir les prochaines</Button> : undefined}>{tab === 'mine' ? 'Inscrivez-vous à une sortie de club.' : 'Changez de date.'}</EmptyState> : (
              <div className="l-group" data-testid="cal-list">{list.map((o) => { const st = stOf(o); return (
                <button key={o.id} type="button" className="cl-item" onClick={() => go('outing-detail', [o.id])} data-testid={`cal-${o.id}`}>
                  <CThumb seed={o.id} kind={o.kind} src={o.src} />
                  <span className="cl-item-main"><span className="cl-item-s" style={{ marginTop: 0 }}>{o.dateFr}</span><span className="cl-item-t">{o.nameFr}</span>
                    <span className="cl-item-s"><Icon name="hiker" size={14} />{o.activityFr} · {km(o.km)} {st === 'enrolled' ? <Badge tone="success" icon="check">Inscrit</Badge> : st === 'requested' ? <Badge tone="warning">En attente</Badge> : st === 'waitlisted' ? <Badge tone="info">Liste d’attente</Badge> : o.organizerId === 'u-tony' ? <Badge tone="brand">Organisateur</Badge> : null}</span></span>
                  <Icon name="chevron-right" size={18} className="l-row-chev" />
                </button>); })}</div>)}
          </>))}
      </div>
    </div>
  );
}
