/** outing-create — planche 11.3 : « Organiser une sortie ». Seuls les organisateurs du club publient (un simple membre est refusé) ; publication simulée, locale. */
import { useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { km } from '../../core/format';
import { HERO_ROUTES } from '../../map/demoGeo';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Stepper, TextField } from '../../ds/Form';
import { Banner } from '../../ds/Banner';
import { CLUBS, useClubs, isMember, type Outing } from './data';
import { FieldPanel, OfflineNote, Select, blockedReason, refuse } from './local';
import type { ScreenProps } from '../types';

const ACTS = ['Randonnée', 'Trail', 'Alpinisme', 'Raquettes'].map((x) => ({ id: x, label: x }));
const DOW = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
const routesOpt = [{ id: '', label: 'Sans itinéraire' }, ...HERO_ROUTES.filter((r) => r.kind !== 'fallback').map((r) => ({ id: r.id, label: `${r.nameFr.slice(0, 34)} · ${km(r.distanceKm)}` }))];

export default function OutingCreate({ route }: ScreenProps) {
  const s = useDemo(); const sl = useClubs();
  const mine = [...CLUBS, ...sl.created].filter((c) => isMember(c.id, s.clubs));
  const [clubId, setClub] = useState(route.params[0] ?? 'club-trail-annecy');
  const [act, setAct] = useState('Randonnée'), [date, setDate] = useState('2026-07-25'), [time, setTime] = useState('09:00'), [meet, setMeet] = useState(''), [cap, setCap] = useState(12), [rt, setRt] = useState(''), [vis, setVis] = useState('club');
  const [tried, setTried] = useState(false);
  const club = mine.find((c) => c.id === clubId), role = s.clubs.role[clubId];
  const canPublish = role === 'organisateur';
  const blocked = blockedReason();
  const day = Number(date.slice(8, 10)), inJuly = date >= '2026-07-01' && date <= '2026-07-31';
  const meetErr = tried && !meet.trim() ? 'Indiquez un lieu de rendez-vous.' : undefined;
  const dateErr = tried && !inJuly ? 'Choisissez une date en juillet 2026 (calendrier de démonstration).' : undefined;

  const publish = () => {
    setTried(true);
    if (blocked) return refuse(blocked);
    if (!canPublish) return refuse('Seuls les organisateurs du club publient une sortie.');
    if (!meet.trim() || !inJuly) return;
    const r = HERO_ROUTES.find((x) => x.id === rt);
    const dow = DOW[new Date(Date.UTC(2026, 6, day)).getUTCDay()];
    const id = `outing-new-${sl.seq}`;
    const o: Outing = { id, clubId, nameFr: r ? `${act} · ${r.nameFr.slice(0, 28)}` : `${act} du ${day} juillet`, dateFr: `${dow} ${day} juil.`, day, timeFr: time.replace(':', ' h '), meetFr: meet.trim(), activityFr: act, levelFr: 'Intermédiaire',
      km: r?.distanceKm ?? 8, gain: r?.gainM ?? 300, capacity: cap, base: 1, organizerId: 'u-tony', kind: 'mountain', noteFr: 'Sortie créée dans la démo.', gearFr: [{ icon: 'droplet', label: 'Eau (1,5 L)' }, { icon: 'shirt', label: 'Veste imperméable' }], privacyFr: vis === 'all' ? 'Ouverte à tous' : 'Réservée aux membres du club' };
    useClubs.getState().set((d) => { d.createdOutings.push(o); d.seq += 1; });
    s.toast({ tone: 'success', textFr: 'Sortie publiée (démo, locale à l’appareil)' });
    go('outing-detail', [id], { replace: true });
  };

  return (
    <div className="screen" data-testid="outing-create">
      <AppHeader title="Organiser une sortie" />
      <div className="screen-scroll">
        <LargeTitle title="Organiser une sortie" sub="Proposez une sortie et rassemblez des passionnés autour d’une aventure en plein air." />
        <div className="cl-stack">
          <OfflineNote what="La publication d’une sortie" />
          {mine.length === 0 ? <Banner tone="warning" title="Aucun club" testId="no-club">Rejoignez ou créez un club pour organiser une sortie.</Banner> : null}
          <FieldPanel icon="users" label="Club *"><Select label="Club" value={clubId} onChange={setClub} options={mine.map((c) => ({ id: c.id, label: `${c.nameFr} (${s.clubs.role[c.id] ?? 'membre'})` }))} /></FieldPanel>
          {!canPublish && club ? <Banner tone="warning" title="Vous n’êtes pas organisateur" testId="not-organizer">Dans « {club.nameFr} », vous êtes membre : proposez votre idée à l’organisateur. Publier est désactivé.</Banner> : null}
          <FieldPanel icon="hiker" label="Activité *"><Select label="Activité" value={act} onChange={setAct} options={ACTS} /></FieldPanel>
          <FieldPanel icon="calendar" label="Date et heure *" hint="Calendrier de démonstration : juillet 2026.">
            <div className="row gap2"><input type="date" className="cl-inner" value={date} min="2026-07-01" max="2026-07-31" onChange={(e) => setDate(e.target.value)} aria-label="Date" data-testid="out-date" />
              <input type="time" className="cl-inner" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Heure" /></div>
            {dateErr ? <span className="l-error"><span>{dateErr}</span></span> : null}</FieldPanel>
          <FieldPanel icon="map-pin" label="Rendez-vous *"><TextField label="Lieu de rendez-vous" value={meet} onChange={(e) => setMeet(e.target.value)} placeholder="Parking des Fontanettes" error={meetErr} data-testid="out-meet" /></FieldPanel>
          <FieldPanel icon="users" label="Capacité *"><div className="row gap3"><Stepper label="Capacité" value={cap} onChange={setCap} min={2} max={30} /><span className="t-sub">participants</span></div></FieldPanel>
          <FieldPanel icon="route" label="Itinéraire"><Select label="Itinéraire" value={rt} onChange={setRt} options={routesOpt} /></FieldPanel>
          <FieldPanel icon="lock" label="Confidentialité *" hint={vis === 'all' ? 'Visible par toute la communauté LKDV.' : 'Visible par les membres du club.'}><Select label="Confidentialité" value={vis} onChange={setVis} options={[{ id: 'club', label: 'Membres du club' }, { id: 'all', label: 'Ouverte à tous' }]} /></FieldPanel>
        </div>
        <div className="cl-cta"><Button variant="primary" icon="calendar" onClick={publish} disabled={!!blocked || !canPublish || mine.length === 0} data-testid="out-publish">Publier la sortie</Button></div>
      </div>
    </div>
  );
}
