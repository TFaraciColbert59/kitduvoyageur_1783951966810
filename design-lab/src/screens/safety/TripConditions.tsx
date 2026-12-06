/**
 * 05.4 « Conditions et sécurité » — écarts volontaires avec la planche : l'étiquette « Simulation » devient un EvidenceBadge ;
 * les « Confirmé » sans source passent en « À confirmer » / « Inconnu » ; « Alternative sûre » (verte) devient « Alternative à étudier ».
 */
import { AppHeader } from '../../ds/Header';
import { Icon } from '../../ds/Icon';
import { Thumb } from '../../ds/Thumb';
import { Section, Row } from '../../ds/List';
import { Banner } from '../../ds/Banner';
import { ErrorState, Skeleton } from '../../ds/States';
import { go } from '../../core/router';
import { useDemo } from '../../core/store';
import { useSafety, retryLoad, FETCH_TIMES } from './state';
import { OfflineNotice, EV } from './local';
import type { ScreenProps } from '../types';
import './safety.css';

export default function TripConditions(_: ScreenProps) {
  const sf = useSafety();
  const offline = useDemo((s) => s.env.net === 'offline');
  const st = sf.loads.conditions;
  return (
    <div className="screen sf-scope" data-testid="trip-conditions-safety">
      <AppHeader title="Conditions et sécurité" />
      <div className="screen-scroll no-tabbar">
        <div className="stack gap3 px4">
          <div className="l-card row gap3" style={{ alignItems: 'center' }}>
            <Thumb seed="alpes-refuge" w={52} h={40} radius={12} />
            <span className="grow t-body ellipsis">Les Alpes · 12–15 juillet</span>
          </div>
          {offline ? <OfflineNotice stampFr={`prévision de ${FETCH_TIMES[sf.refreshN]}`} what="Conditions non actualisées." /> : null}

          {st === 'loading' ? <div className="stack gap3" role="status" aria-busy="true" aria-label="Chargement des conditions"><Skeleton h={110} r={20} /><Skeleton h={180} r={20} /></div>
            : st === 'error' ? <div className="l-card"><ErrorState title="Conditions indisponibles" testId="conditions-error" onRetry={() => retryLoad('conditions')} retryLabel="Recharger les conditions">Aucune valeur n’est affichée plutôt qu’une valeur périmée.</ErrorState></div>
            : (
            <>
              <section className="l-card" aria-labelledby="cg" data-testid="conditions-general">
                <div className="row between gap2" style={{ alignItems: 'center' }}>
                  <h2 id="cg" className="t-headline row gap2" style={{ margin: 0, alignItems: 'center' }}><Icon name="cloud-sun" size={22} />Conditions générales</h2>
                  {EV('unconfirmed', 'prévision')}
                </div>
                <p className="t-cap c2" style={{ margin: '6px 0 10px' }}>Open-Meteo (démo) · émise à {FETCH_TIMES[sf.refreshN]} · prévision, pas une observation</p>
                <div className="row between gap3 wrap">
                  <span className="row gap2"><Icon name="thermometer" size={22} /><span><b>15–24 °C</b><span className="t-cap c2" style={{ display: 'block' }}>Vallée</span></span></span>
                  <span className="row gap2"><Icon name="wind" size={22} /><span><b>≈ 10 km/h</b><span className="t-cap c2" style={{ display: 'block' }}>Vent faible</span></span></span>
                  <span className="row gap2"><Icon name="droplet" size={22} /><span><b>Faible</b><span className="t-cap c2" style={{ display: 'block' }}>Risque pluie</span></span></span>
                </div>
              </section>

              <Section title="Vérifications du terrain">
                <Row icon="footprints" title="État des sentiers" sub="Pont des Barmettes emporté, passage à gué" value={EV('observed', 'hier')} onClick={() => go('field-reports')} testId="cond-sentiers" />
                <Row icon="snowflake" title="Enneigement" sub="Aucune source datée" value={EV('unconfirmed')} onClick={() => go('field-reports')} testId="cond-neige" />
                <Row icon="mountain-snow" title="Risque de chutes de pierres" sub="Aucune observation récente" value={EV('unknown')} onClick={() => go('field-reports')} testId="cond-pierres" />
              </Section>

              <Banner tone="warning" title="Altitude et chaleur" icon="triangle-alert" testId="cond-heat">
                Risque d’échauffement possible en journée sur les crêtes (suggestion LKDV d’après la prévision).
                <div style={{ marginTop: 6 }}>{EV('recommended')}</div>
              </Banner>

              <Section title="Alternative">
                <Row icon="route-pins" title="Alternative à étudier" sub="Itinéraire par le lac (+ 1 h · D+ 200 m), supposé plus ombragé : ombrage et accès non vérifiés" value={EV('unconfirmed')} testId="cond-alt" />
              </Section>

              <Section>
                <Row icon="report" title="Signalements terrain" sub="Voir ou ajouter une observation" onClick={() => go('field-reports')} testId="to-reports" />
                <Row icon="life-buoy" title="Assistance" sub="Urgence 112, conseils, coordonnées à lire" onClick={() => go('emergency')} testId="to-emergency" />
              </Section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
