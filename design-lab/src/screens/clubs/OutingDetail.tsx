/** outing-detail — planche 11.2 : sortie de club (Lac Blanc). Inscription via la machine ENROLL : demande → (validation) inscrit ; complet → liste d’attente ; annulation confirmée ; hors ligne / invité refusés. */
import { useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { km, dplus } from '../../core/format';
import { AppHeader } from '../../ds/Header';
import { Button, IconButton } from '../../ds/Button';
import { Badge, EvidenceBadge } from '../../ds/Badge';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { EmptyState } from '../../ds/States';
import { ConfirmDialog } from '../../ds/Dialog';
import { PEOPLE } from '../../data/people';
import { TRIP_DAYS, clubById, enrolledCount, isMember, outingById, useClubs } from './data';
import { CThumb, OfflineNote, blockedReason, refuse, useSimGate } from './local';
import type { ScreenProps } from '../types';

export default function OutingDetail({ route }: ScreenProps) {
  const s = useDemo(); const sl = useClubs();
  const id = route.params[0] ?? 'outing-lacblanc';
  const o = outingById(id, sl.createdOutings);
  const [confirm, setConfirm] = useState(false);
  const gate = useSimGate();
  if (!o) return <div className="screen"><AppHeader title="Sortie" /><div className="screen-scroll"><EmptyState icon="calendar" title="Sortie introuvable" testId="outing-missing">Elle a peut-être été supprimée.</EmptyState></div></div>;

  const club = clubById(o.clubId, sl.created);
  const st = s.clubs.enroll[id] ?? 'open';
  const count = enrolledCount(o, sl, st), left = o.capacity - count;
  const eff = st === 'open' && left <= 0 ? 'full' : st;
  const member = isMember(o.clubId, s.clubs), mine = o.organizerId === 'u-tony';
  const clash = [o.day, o.endDay ?? o.day].some((d) => TRIP_DAYS.includes(d));

  const guard = () => { const b = blockedReason(); if (b) { refuse(b); return false; } return true; };
  const join = () => {
    if (!guard()) return;
    if (!member) return refuse('Réservé aux membres : rejoignez d’abord le club.');
    if (eff === 'full') { if (st === 'open') s.set((d) => { d.clubs.enroll[id] = 'full'; }); if (s.enroll(id, 'WAITLIST')) s.toast({ tone: 'info', textFr: 'Sortie complète : vous êtes sur liste d’attente.' }); return; }
    if (s.enroll(id, st === 'cancelled' ? 'REJOIN' : 'JOIN')) s.toast({ tone: 'success', textFr: 'Demande envoyée. L’organisateur doit la valider.' });
  };
  const cancel = () => { setConfirm(false); if (!guard()) return; if (s.enroll(id, 'CANCEL')) s.toast({ tone: 'info', textFr: eff === 'waitlisted' ? 'Vous avez quitté la liste d’attente' : 'Inscription annulée' }); };

  const label = { open: 'Demander à rejoindre', full: 'Rejoindre la liste d’attente', cancelled: 'Demander à nouveau' } as Record<string, string>;
  const cta = mine ? <Button variant="primary" icon="settings" onClick={() => go('outing-admin', [id])} data-testid="outing-admin-link">Administrer la sortie</Button>
    : eff === 'enrolled' ? <><div className="cl-panel" role="status" data-testid="enroll-status"><Icon name="circle-check" size={22} /><div className="cl-panel-body"><b>Vous êtes inscrit</b><div className="t-cap c2">Rendez-vous {o.dateFr}, {o.timeFr}.</div></div></div><Button variant="secondary" onClick={() => setConfirm(true)} data-testid="outing-cancel">Annuler mon inscription</Button></>
    : eff === 'requested' ? <><div className="cl-panel" role="status" data-testid="enroll-status"><Icon name="hourglass" size={22} /><div className="cl-panel-body"><b>Demande en attente</b><div className="t-cap c2">{PEOPLE[o.organizerId]?.nameFr.split(' ')[0]} doit la valider. Aucune place n’est réservée pour l’instant.</div></div></div><Button variant="secondary" onClick={() => setConfirm(true)} data-testid="outing-cancel">Annuler ma demande</Button></>
    : eff === 'waitlisted' ? <><div className="cl-panel" role="status" data-testid="enroll-status"><Icon name="clock" size={22} /><div className="cl-panel-body"><b>Sur liste d’attente</b><div className="t-cap c2">Vous serez prévenu si une place se libère. Rien n’est garanti.</div></div></div><Button variant="secondary" onClick={() => setConfirm(true)} data-testid="outing-cancel">Quitter la liste d’attente</Button></>
    : <Button variant="primary" icon="user-plus" onClick={join} disabled={s.env.session === 'guest'} data-testid="outing-join">{label[eff]}</Button>;

  return (
    <div className="screen" data-testid="outing-detail" data-enroll={eff}>
      <AppHeader title={o.nameFr} actions={<IconButton icon="heart" label="Ajouter aux favoris" variant="glass" onClick={() => s.toast({ tone: 'info', textFr: 'Ajouté à vos favoris' })} />} />
      <div className="screen-scroll">
        <div className="cl-chips"><span className="l-chip"><Icon name="calendar" size={15} />Sortie</span><span className="l-chip"><Icon name="hiker" size={15} />{o.activityFr}</span>{club ? <Badge tone="neutral" icon="users">{club.nameFr}</Badge> : null}</div>
        <div className="cl-hero" style={{ height: 120 }}><CThumb seed={o.id} kind={o.kind} src={o.src} w="100%" h="100%" label={`Illustration : ${o.nameFr}`} /></div>
        {gate ?? <>
          <div className="mt3"><OfflineNote what="L’inscription" /></div>
          <div className="l-group cl-facts mt3">
            <div className="cl-fact"><Icon name="calendar" size={20} stroke={1.5} /><span className="grow">{o.dateFr} 2026 · départ {o.timeFr}<span style={{ display: 'block', marginTop: 4 }}><EvidenceBadge kind={o.id === 'outing-lacblanc' ? 'observed' : 'unconfirmed'} detail={o.id === 'outing-lacblanc' ? 'Annoncé par Léa' : undefined} /></span></span></div>
            <div className="cl-fact"><Icon name="map-pin" size={20} stroke={1.5} /><span className="grow">Rendez-vous : {o.meetFr}</span></div>
            <div className="cl-fact"><Icon name="hiker" size={20} stroke={1.5} /><span className="grow">Niveau</span><Badge tone={o.levelFr === 'Facile' ? 'success' : 'warning'}>{o.levelFr}</Badge></div>
            <div className="cl-fact"><Icon name="mountain" size={20} stroke={1.5} /><span className="grow">{km(o.km)} · {dplus(o.gain)}</span></div>
            <div className="cl-fact"><Icon name="users" size={20} stroke={1.5} /><span className="grow" data-testid="outing-count">{count} participants (sur {o.capacity} places)</span><Badge tone={left > 0 ? 'info' : 'danger'}>{left > 0 ? `${left} restantes` : 'Complet'}</Badge></div>
          </div>
          {clash ? <div className="mt3"><Banner tone="warning" title="Chevauche votre voyage" testId="trip-clash">Cette sortie tombe pendant « Les Alpes en refuge » (12–14 juillet).</Banner></div> : null}
          <p className="cl-lead mt3">{o.noteFr}</p>
          {o.id === 'outing-lacblanc' ? <Banner tone="info" title="Remontée de la Flégère" testId="lift-note">Horaires et ouverture <EvidenceBadge kind="unconfirmed" /> — vérifiez auprès de l’exploitant avant le départ.</Banner> : null}
          <div className="cl-panel mt3" style={{ flexDirection: 'column' }}><div className="row gap2"><Icon name="backpack" size={22} stroke={1.5} /><b>Équipement conseillé</b></div>
            <div className="cl-gear">{o.gearFr.map((g) => <div key={g.label}><i><Icon name={g.icon} size={24} stroke={1.4} /></i>{g.label}</div>)}</div></div>
          <p className="t-cap c2 mt2">{o.privacyFr} · Organisé par {PEOPLE[o.organizerId]?.nameFr}</p>
          {!member && !mine ? <div className="mt2"><Banner tone="info" title="Réservé aux membres" actions={<Button size="sm" variant="tertiary" onClick={() => go('club-detail', [o.clubId])}>Voir le club</Button>}>Rejoignez {club?.nameFr} pour demander une place.</Banner></div> : null}
          <div className="cl-cta">{cta}</div>
          {!mine && o.organizerId === 'u-lea' ? <div className="row" style={{ justifyContent: 'center' }}><Button variant="plain" onClick={() => go('outing-admin', [id])} data-testid="outing-admin-link">Vue organisatrice (démo : Léa)</Button></div> : null}
        </>}
      </div>
      <ConfirmDialog open={confirm} title={eff === 'waitlisted' ? 'Quitter la liste d’attente ?' : eff === 'requested' ? 'Annuler votre demande ?' : 'Annuler votre inscription ?'}
        confirmLabel={eff === 'waitlisted' ? 'Quitter la liste' : eff === 'requested' ? 'Annuler la demande' : 'Annuler l’inscription'} cancelLabel="Garder" destructive onCancel={() => setConfirm(false)} onConfirm={cancel} testId="cancel-dialog">
        {eff === 'enrolled' ? 'Votre place sera libérée pour les autres membres.' : 'Vous pourrez refaire une demande plus tard, sous réserve de places.'}
      </ConfirmDialog>
    </div>
  );
}
