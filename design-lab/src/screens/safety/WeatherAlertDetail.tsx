/**
 * 21.3 « Alerte : orages en montagne » — alerte datée et sourcée. Écart volontaire avec la planche : « Alternatives à proximité »
 * ne sont jamais présentées comme sûres ou viables (aucune source) → « À confirmer ». Conseils = cases à cocher réelles (non pré-cochées).
 */
import { AppHeader } from '../../ds/Header';
import { IconButton, Button } from '../../ds/Button';
import { Icon } from '../../ds/Icon';
import { Section, Row } from '../../ds/List';
import { Banner } from '../../ds/Banner';
import { Checkbox } from '../../ds/Form';
import { DemoBadge } from '../../ds/Badge';
import { go } from '../../core/router';
import { useDemo } from '../../core/store';
import { useSafety } from './state';
import { OfflineNotice, Stamp, EV } from './local';
import type { ScreenProps } from '../types';
import './safety.css';

const TIPS = [
  { id: 't1', textFr: 'Adaptez votre itinéraire et anticipez un retour.' },
  { id: 't2', textFr: 'Évitez les crêtes et les zones exposées.' },
  { id: 't3', textFr: 'Surveillez l’évolution de la météo.' },
];

export default function WeatherAlertDetail(_: ScreenProps) {
  const sf = useSafety();
  const offline = useDemo((s) => s.env.net === 'offline');
  const expired = sf.alertExpired;
  const done = (id: string) => sf.tipsDone.includes(id);
  const ack = () => {
    sf.set((d) => { d.alertAck = true; });
    useDemo.getState().set((d) => { const n = d.notifications.find((x) => x.id === 'n2'); if (n) n.read = true; });
    useDemo.getState().toast({ tone: 'success', textFr: 'Alerte marquée comme lue.' });
  };

  return (
    <div className="screen sf-scope" data-testid="weather-alert-detail">
      <AppHeader title="Alerte météo" actions={<IconButton icon="share" label="Partager l’alerte" variant="glass" onClick={() => useDemo.getState().toast({ tone: 'info', textFr: 'Partage : dépendance native (à vérifier), rien n’est envoyé.' })} />} />
      <div className="screen-scroll no-tabbar">
        <div className="stack gap3 px4">
          <div className="l-card sf-alert-head">
            <Icon name="cloud-lightning" size={34} stroke={1.5} style={{ flex: 'none', marginTop: 4 }} />
            <div className="grow">
              <div className="row between gap2" style={{ alignItems: 'flex-start' }}>
                <h1 style={{ margin: 0, fontSize: 'calc(26px * var(--text-scale))', lineHeight: 1.12, fontWeight: 500 }}>Alerte : orages en montagne</h1>
              </div>
              <div className="row gap2 wrap mt2">{expired ? EV('unknown', 'expirée') : EV('confirmed', 'Préfecture, 08:17')}<DemoBadge /></div>
              <p className="t-sub" style={{ margin: '8px 0 2px' }}>{expired ? 'Valable jusqu’au 12 juillet, 20 h — échue' : 'Valable aujourd’hui, 12 juillet'}</p>
              <Stamp>Vanoise · mise à jour 09:50</Stamp>
            </div>
          </div>

          {expired ? <Banner tone="warning" title="Alerte échue" testId="alert-expired">Cette alerte n’est plus valable. Cela ne signifie pas que le risque est écarté : consultez la prévision du jour.</Banner> : null}
          {offline ? <OfflineNotice stampFr="alerte de 09:50" what="Impossible de vérifier si l’alerte a évolué." /> : null}

          <p className="t-body" style={{ margin: 0 }}>Orages attendus de 14 h à 20 h, parfois intenses, avec fortes rafales et pluies localement soutenues.</p>

          <Section title="À retenir">
            <Row icon="cloud-lightning" title="Risque d’orage élevé l’après-midi" />
            <Row icon="wind" title="Rafales jusqu’à 70 km/h" />
            <Row icon="mountain" title="Plus marqué en altitude (dès 2 000 m)" />
          </Section>

          <Section title="Conseils pratiques" footer="Cochez ce que vous avez fait : la liste est à vous, elle n’est pas pré-remplie.">
            {TIPS.map((t) => (
              <div key={t.id} className="l-row" data-testid={`tip-${t.id}`}>
                <Checkbox checked={done(t.id)} label={t.textFr} onChange={(v) => sf.set((d) => { d.tipsDone = v ? [...d.tipsDone, t.id] : d.tipsDone.filter((x) => x !== t.id); })} />
                <span className="l-row-main"><span className="l-row-title" style={{ display: 'block', fontWeight: 400 }}>{t.textFr}</span></span>
              </div>
            ))}
          </Section>

          <Section title="Alternatives à étudier" footer="Aucune de ces options n’est confirmée : ouverture, météo locale et accès restent à vérifier avant de modifier votre plan.">
            <Row icon="route-pins" title="Boucle du Planay" sub="2 h · Facile · aucune source datée" value={EV('unconfirmed')} testId="alt-1" />
            <Row icon="house" title="Maison du Parc (Pralognan)" sub="Visite · 45 min · horaires non confirmés" value={EV('unconfirmed')} testId="alt-2" />
          </Section>

          <div className="stack gap2">
            {sf.alertAck
              ? <Banner tone="success" title="Alerte lue" testId="alert-acked">Vous avez pris connaissance de cette alerte.</Banner>
              : <Button block icon="check" onClick={ack} data-testid="alert-ack" disabled={expired}>J’ai pris connaissance</Button>}
            <Button block variant="secondary" icon="map" onClick={() => go('explorer')} data-testid="alert-routes">Chercher des itinéraires adaptés</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
