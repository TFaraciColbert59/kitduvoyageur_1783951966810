/** partner-request — planche 11.4 « Bouteille à la mer » : message n/200, activité, région, disponibilités, partenaires potentiels JAMAIS pré-cochés. Envoi simulé ; hors ligne → file d’envois (jamais « envoyé »). */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { PEOPLE } from '../../data/people';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Chip } from '../../ds/Chip';
import { Icon } from '../../ds/Icon';
import { Avatar } from '../../ds/Identity';
import { Banner } from '../../ds/Banner';
import { Badge } from '../../ds/Badge';
import { TextArea } from '../../ds/Form';
import { useClubs, nameShort } from './data';
import { FieldPanel, OfflineNote, Select, blockedReason, refuse } from './local';
import type { ScreenProps } from '../types';

const ACTS = [{ id: 'hiking', label: 'Randonnée', key: 'Rando' }, { id: 'trail_running', label: 'Trail', key: 'Trail' }, { id: 'mountaineering', label: 'Alpinisme', key: 'Alpi' }];
const AVAIL = ['Ce week-end', 'Semaine prochaine', 'Vacances d’été'];

export default function PartnerRequest(_: ScreenProps) {
  const s = useDemo(); const p = useClubs((x) => x.partner); const upd = (f: (d: ReturnType<typeof useClubs.getState>['partner']) => void) => useClubs.getState().set((d) => f(d.partner));
  const act = ACTS.find((a) => a.id === p.activity)!;
  const cands = Object.entries(PEOPLE).filter(([id, x]) => id !== 'u-tony' && x.activities.includes(p.activity));
  const stillQueued = s.outbox.some((o) => o.id.startsWith('ob-partner'));
  const blocked = blockedReason(), offline = s.env.net === 'offline';
  const ready = p.message.trim().length >= 10 && p.selected.length > 0;

  const send = () => {
    if (s.env.session === 'guest') return refuse('Connectez-vous pour envoyer une demande.');
    if (!ready) return refuse('Ajoutez un message et cochez au moins un partenaire.');
    if (offline) {
      s.set((d) => { d.outbox.push({ id: `ob-partner-${p.selected.length}`, kind: 'message', labelFr: `Demande de partenaires (${p.selected.length})`, sizeMo: 0.1 }); });
      upd((d) => { d.state = 'queued'; }); s.toast({ tone: 'info', textFr: 'Hors ligne : demande mise en file d’envoi, non envoyée.' }); return;
    }
    upd((d) => { d.state = 'sent'; }); s.toast({ tone: 'success', textFr: `Demande envoyée à ${p.selected.length} partenaire${p.selected.length > 1 ? 's' : ''} (simulation)` });
  };
  const toggle = (id: string) => upd((d) => { d.selected = d.selected.includes(id) ? d.selected.filter((x) => x !== id) : [...d.selected, id]; });

  return (
    <div className="screen" data-testid="partner-request">
      <AppHeader title="Bouteille à la mer" />
      <div className="screen-scroll">
        <LargeTitle title="Bouteille à la mer" sub="Envie de sortir ? Dites-nous ce que vous recherchez, nous vous aidons à trouver des partenaires." />
        {p.state !== 'draft' ? (
          <div className="cl-stack" role="status" aria-live="polite" data-testid="partner-done">
            <Banner tone={p.state === 'sent' ? 'success' : 'warning'} title={p.state === 'sent' ? 'Demande envoyée (simulation)' : stillQueued ? 'En attente d’envoi' : 'Plus dans les envois en attente'}>
              {p.state === 'sent' ? `${p.selected.length} partenaire(s) ont reçu votre demande. Aucun envoi réel dans cette maquette.` : stillQueued ? 'Vous êtes hors ligne : la demande est dans vos envois en attente et partira au retour du réseau. Rien n’a été envoyé.' : 'La demande a quitté la file (envoyée au retour du réseau, ou supprimée par vous). Vérifiez avant de la renvoyer.'}</Banner>
            {p.state === 'queued' && stillQueued ? <Button variant="secondary" onClick={() => go('outbox')}>Voir les envois en attente</Button> : null}
            <Button variant="secondary" onClick={() => useClubs.getState().set((d) => { d.partner = { message: '', activity: 'hiking', region: 'Alpes', avail: [], selected: [], state: 'draft' }; })} data-testid="partner-new">Nouvelle demande</Button>
          </div>
        ) : <>
          <div className="cl-stack">
            <OfflineNote what="L’envoi" />
            <div className="cl-panel"><span className="cl-panel-ic"><Icon name="pencil" size={20} /></span><div className="cl-panel-body"><TextArea label="Votre message" value={p.message} onChange={(e) => upd((d) => { d.message = e.target.value.slice(0, 200); })} placeholder="Je cherche des compagnons pour une randonnée d’une journée ce week-end." data-testid="partner-msg" />
              <div className="cl-count" aria-live="polite">{p.message.length} / 200</div></div></div>
            <FieldPanel icon="hiker" label="Activité *"><Select label="Activité" value={p.activity} onChange={(v) => upd((d) => { d.activity = v; d.selected = []; })} options={ACTS} /></FieldPanel>
            <FieldPanel icon="map-pin" label="Région *"><Select label="Région" value={p.region} onChange={(v) => upd((d) => { d.region = v; })} options={['Alpes', 'Savoie', 'Haute-Savoie'].map((x) => ({ id: x, label: x }))} /></FieldPanel>
            <FieldPanel icon="calendar" label="Disponibilité *"><div className="row gap2 wrap">{AVAIL.map((a) => <Chip key={a} label={a} pressed={p.avail.includes(a)} onToggle={() => upd((d) => { d.avail = d.avail.includes(a) ? d.avail.filter((x) => x !== a) : [...d.avail, a]; })} />)}</div></FieldPanel>
          </div>
          <h2 className="t-headline" style={{ margin: '16px 6px 8px' }}><Icon name="users" size={18} /> Partenaires potentiels ({cands.length})</h2>
          {cands.length === 0 ? <Banner tone="info" title="Aucun partenaire pour cette activité" testId="partner-empty">Changez d’activité ou publiez une sortie de club.</Banner> : (
            <div className="cl-stack" role="group" aria-label="Partenaires potentiels, aucun n’est coché par défaut" data-testid="partner-list">
              {cands.map(([id, x]) => { const on = p.selected.includes(id); return (
                <button key={id} type="button" role="checkbox" aria-checked={on} className="cl-pick" onClick={() => toggle(id)} data-testid={`partner-${id}`}>
                  <Avatar id={id} size={48} />
                  <span className="cl-pick-main"><span className="t-headline" style={{ display: 'block' }}>{nameShort(id)}</span><span className="t-cap c2">Niveau {x.level} · {act.key}</span><span style={{ display: 'block' }}><Badge tone="neutral">Disponibilité à confirmer</Badge></span></span>
                  <span className="cl-box" data-on={on} aria-hidden>{on ? <Icon name="check" size={18} /> : null}</span>
                </button>); })}
              <p className="t-foot c2" style={{ margin: '0 6px' }}>Seuls les partenaires que vous cochez recevront votre demande. Un niveau ou une note n’est pas une preuve de disponibilité.</p>
            </div>)}
          <div className="cl-cta"><Button variant="primary" icon="send" onClick={send} disabled={!!blocked && s.env.session === 'guest'} aria-disabled={!ready} data-testid="partner-send">Envoyer ma demande</Button>
            {!ready ? <span className="t-cap c2" style={{ textAlign: 'center' }}>Message (10 caractères min.) et au moins un partenaire coché.</span> : null}</div>
        </>}
      </div>
    </div>
  );
}
