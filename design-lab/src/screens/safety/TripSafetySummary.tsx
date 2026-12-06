/**
 * 21.2 « Sécurité du voyage » — onglets Synthèse / Restrictions / Risques / Infos. Écart volontaire avec la planche :
 * pas de « Globalement favorable » (verdict non sourcé) ; la synthèse compte ce qui est confirmé et ce qui ne l'est pas.
 */
import { AppHeader, LargeTitle } from '../../ds/Header';
import { IconButton } from '../../ds/Button';
import { Segmented } from '../../ds/Segmented';
import { Icon } from '../../ds/Icon';
import { Section, Row } from '../../ds/List';
import { Banner } from '../../ds/Banner';
import { EmptyState, ErrorState, Skeleton } from '../../ds/States';
import { go } from '../../core/router';
import { useSafety, retryLoad, type SafetyTab } from './state';
import { OfflineNotice, Subtitle, Stamp, EV } from './local';
import { useDemo } from '../../core/store';
import type { ScreenProps } from '../types';
import './safety.css';

const TABS: { id: SafetyTab; label: string }[] = [{ id: 'synthese', label: 'Synthèse' }, { id: 'restrictions', label: 'Restrictions' }, { id: 'risques', label: 'Risques' }, { id: 'infos', label: 'Infos' }];

export default function TripSafetySummary(_: ScreenProps) {
  const sf = useSafety();
  const offline = useDemo((s) => s.env.net === 'offline');
  const st = sf.loads.alerts;
  const none = sf.noAlerts;

  return (
    <div className="screen sf-scope" data-testid="trip-safety-summary">
      <AppHeader title="Sécurité" actions={<IconButton icon="share" label="Partager la synthèse" variant="glass" onClick={() => useDemo.getState().toast({ tone: 'info', textFr: 'Partage de la synthèse : dépendance native (à vérifier), rien n’est envoyé.' })} />} />
      <div className="screen-scroll no-tabbar">
        <LargeTitle title="Sécurité du voyage" sub={<Subtitle icon="calendar-days">12–15 juillet · Vanoise</Subtitle>} />
        <div className="stack gap3 px4">
          <Segmented label="Volets de sécurité" value={sf.tab} onChange={(v) => sf.set((d) => { d.tab = v; })} options={TABS} />
          {offline ? <OfflineNotice stampFr="alertes de 09:50" what="Les alertes ne sont pas rafraîchies." /> : null}

          {st === 'loading' ? (
            <div className="stack gap3" role="status" aria-busy="true" aria-label="Chargement des alertes"><Skeleton h={92} r={20} /><Skeleton h={200} r={20} /></div>
          ) : st === 'error' ? (
            <div className="l-card"><ErrorState title="Alertes indisponibles" testId="alerts-error" onRetry={() => retryLoad('alerts')} retryLabel="Recharger les alertes">Impossible de joindre la source d’alertes de démo. L’absence de réponse ne veut pas dire « pas d’alerte » : vérifiez auprès de la préfecture.</ErrorState></div>
          ) : sf.tab === 'synthese' ? (
            <>
              <div className="l-card sf-status" data-testid="summary-card">
                <span className="sf-status-icon"><Icon name={none ? 'circle-help' : 'triangle-alert'} size={26} stroke={1.5} /></span>
                <div className="grow">
                  <div className="t-sub c2">Synthèse automatique LKDV</div>
                  <div className="t-title3" style={{ margin: '2px 0' }}>{none ? 'Aucune alerte reçue' : '1 alerte confirmée · 3 points à confirmer'}</div>
                  <div className="row gap2 wrap">{EV('unconfirmed', 'pas un avis de sécurité')}<Stamp>Mise à jour 09:50</Stamp></div>
                </div>
              </div>
              {none ? (
                <EmptyState icon="circle-help" title="Rien à signaler… pour l’instant" testId="alerts-empty">Aucune alerte n’a été reçue pour ces dates. Cela ne prouve pas l’absence de risque : consultez la prévision et les sources officielles avant de partir.</EmptyState>
              ) : (
                <Section title="Points de vigilance">
                  <Row icon="cloud-lightning" title="Orages en montagne" sub="Préfecture · aujourd’hui, 08:17 (démo)" value={EV('confirmed', '12 juil.')} onClick={() => go('weather-alert-detail')} testId="vig-orages" />
                  <Row icon="mountain" title="Accès aux massifs" sub="Aucune source datée reçue" value={EV('unconfirmed')} onClick={() => sf.set((d) => { d.tab = 'restrictions'; })} testId="vig-acces" />
                  <Row icon="flame" title="Risque d’incendie" sub="Aucune donnée pour la Vanoise" value={EV('unknown')} onClick={() => sf.set((d) => { d.tab = 'risques'; })} testId="vig-feu" />
                  <Row icon="waves" title="Cours d’eau" sub="Pont des Barmettes emporté (signalement)" value={EV('observed', 'hier')} onClick={() => go('field-reports')} testId="vig-eau" />
                </Section>
              )}
              <Section>
                <Row icon="file-text" title="Restrictions en vigueur" sub="2 arrêtés de démo · à vérifier à la source" onClick={() => sf.set((d) => { d.tab = 'restrictions'; })} testId="to-restrictions" />
                <Row icon="radio" title="Alertes officielles" sub="Préfecture · aujourd’hui, 08:17" onClick={() => go('weather-alert-detail')} testId="to-official" />
              </Section>
            </>
          ) : sf.tab === 'restrictions' ? (
            <>
              <Section title="Restrictions signalées" footer="Textes de démonstration, non officiels : consultez l’arrêté original avant de décider.">
                <Row icon="ban" title="Accès aux crêtes en cas d’orage" sub="Arrêté préfectoral de démo · émis le 8 juillet" value={EV('unconfirmed')} testId="restr-1" />
                <Row icon="flame" title="Feux et barbecues interdits" sub="Arrêté de démo · source non datée" value={EV('unconfirmed')} testId="restr-2" />
              </Section>
              <Banner tone="neutral" title="Aucune fermeture confirmée">Une restriction « à confirmer » ne signifie ni fermé ni ouvert. Ne présumez pas l’accès.</Banner>
            </>
          ) : sf.tab === 'risques' ? (
            <Section title="Risques pour vos dates">
              <Row icon="cloud-lightning" title="Orages" sub="Alerte confirmée · 14 h–20 h" value={EV('confirmed')} onClick={() => go('weather-alert-detail')} testId="risk-orage" />
              <Row icon="thermometer" title="Chaleur en altitude" sub="Suggestion LKDV d’après la prévision" value={EV('recommended')} onClick={() => go('trip-conditions-safety')} testId="risk-chaleur" />
              <Row icon="mountain-snow" title="Névés et chutes de pierres" sub="Aucune observation récente" value={EV('unknown')} onClick={() => go('field-reports')} testId="risk-neves" />
            </Section>
          ) : (
            <Section title="Infos utiles">
              <Row icon="siren" title="Urgence : 112" sub="Coordonnées à lire, numéro unique européen" onClick={() => go('emergency')} testId="info-112" />
              <Row icon="report" title="Signalements terrain" sub="3 observations de membres" onClick={() => go('field-reports')} testId="info-reports" />
              <Row icon="map-pin" title="Partage de position" sub="Avec vos contacts, durée limitée" onClick={() => go('live-location-sharing')} testId="info-share" />
              <Row icon="cloud-sun" title="Météo & carte" sub="Prévision Open-Meteo (démo)" onClick={() => go('weather-forecast-map')} testId="info-weather" />
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
