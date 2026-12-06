/**
 * 21.1 « Météo & carte » — prévision Open-Meteo (démo), jamais présentée comme observation. Carte LabMap (relief réel) ;
 * aucune couche radar : la planche montrait une carte de pluie, sans donnée source on ne la dessine pas (dépendance).
 */
import { useMemo } from 'react';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { IconButton, Button } from '../../ds/Button';
import { Segmented } from '../../ds/Segmented';
import { Icon } from '../../ds/Icon';
import { EvidenceBadge, DemoBadge } from '../../ds/Badge';
import { Banner } from '../../ds/Banner';
import { ErrorState, Skeleton } from '../../ds/States';
import { ProgressBar } from '../../ds/Data';
import { Section, Row } from '../../ds/List';
import { LabMap, MapAttribution } from '../../map/LabMap';
import { HERO_ROUTES, HERO_POIS } from '../../map/demoGeo';
import { go } from '../../core/router';
import { useDemo } from '../../core/store';
import { useSafety, retryLoad, refreshForecast, FETCH_TIMES, type Range } from './state';
import { OfflineNotice, Subtitle, Stamp, useMapSourceLocal } from './local';
import type { ScreenProps } from '../types';
import './safety.css';

interface Hour { h: string; t: number; icon: string; p: number }
const DAYS: Record<Range, { temp: number; feels: number; wind: number; precip: number; uv: number; icon: string; labelFr: string; hours: Hour[] }> = {
  today: { temp: 17, feels: 16, wind: 20, precip: 15, uv: 4, icon: 'cloud-sun', labelFr: 'Aujourd’hui', hours: [
    { h: '10 h', t: 15, icon: 'cloud-sun', p: 5 }, { h: '11 h', t: 16, icon: 'sun', p: 5 }, { h: '12 h', t: 17, icon: 'sun', p: 10 }, { h: '13 h', t: 18, icon: 'cloud-sun', p: 15 }, { h: '14 h', t: 18, icon: 'cloud-lightning', p: 40 }] },
  tomorrow: { temp: 15, feels: 13, wind: 28, precip: 55, uv: 3, icon: 'cloud-rain', labelFr: 'Demain', hours: [
    { h: '10 h', t: 12, icon: 'cloud-sun', p: 20 }, { h: '11 h', t: 13, icon: 'cloud-sun', p: 30 }, { h: '12 h', t: 14, icon: 'cloud-rain', p: 45 }, { h: '13 h', t: 15, icon: 'cloud-rain', p: 55 }, { h: '14 h', t: 15, icon: 'cloud-rain', p: 60 }] },
  three: { temp: 16, feels: 14, wind: 22, precip: 35, uv: 4, icon: 'cloud-sun', labelFr: '12–14 juillet', hours: [
    { h: 'Sam.', t: 18, icon: 'cloud-lightning', p: 40 }, { h: 'Dim.', t: 15, icon: 'cloud-rain', p: 55 }, { h: 'Lun.', t: 17, icon: 'cloud-sun', p: 20 }, { h: 'Mar.', t: 19, icon: 'sun', p: 5 }, { h: 'Mer.', t: 19, icon: 'sun', p: 5 }] },
};

export default function WeatherForecastMap(_: ScreenProps) {
  const sf = useSafety();
  const offline = useDemo((s) => s.env.net === 'offline');
  const reduced = useDemo((s) => s.prefs.motion === 'reduced');
  const source = useMapSourceLocal();
  const day = DAYS[sf.range];
  const hour = day.hours[Math.min(sf.hourIdx, day.hours.length - 1)];
  const stamp = FETCH_TIMES[sf.refreshN];
  const route = HERO_ROUTES.find((r) => r.id === 'vanoise-col')!;
  const pois = useMemo(() => HERO_POIS.filter((p) => p.id === 'p-fontanettes' || p.id === 'p-refuge-col'), []);
  const loading = sf.loads.forecast === 'loading';

  return (
    <div className="screen sf-scope" data-testid="weather-forecast-map">
      <AppHeader title="Météo" actions={<IconButton icon="bell" label="Alertes météo" variant="glass" onClick={() => go('weather-alert-detail')} />} />
      <div className="screen-scroll no-tabbar">
        <LargeTitle title="Météo & carte" sub={<Subtitle icon="map-pin" trailing={<span>1 410 m</span>}>Vanoise (Pralognan)</Subtitle>} />
        <div className="stack gap3 px4">
          <div className="row gap2 wrap"><EvidenceBadge kind="unconfirmed" detail="prévision" /><DemoBadge>Open-Meteo (démo)</DemoBadge></div>
          {offline ? <OfflineNotice stampFr={`prévision de ${stamp}`} what="Impossible d’actualiser la prévision." /> : null}
          <Segmented label="Période" value={sf.range} onChange={(v) => sf.set((d) => { d.range = v; d.hourIdx = v === 'tomorrow' ? 3 : 2; })}
            options={[{ id: 'today', label: 'Aujourd’hui' }, { id: 'tomorrow', label: 'Demain' }, { id: 'three', label: '3 jours' }]} />

          {sf.loads.forecast === 'error' ? (
            <div className="l-card"><ErrorState title="Prévision indisponible" testId="forecast-error" onRetry={() => retryLoad('forecast')} retryLabel="Recharger la prévision">Le service météo de démo n’a pas répondu. Aucune valeur n’est affichée plutôt qu’une valeur périmée.</ErrorState></div>
          ) : loading ? (
            <div className="l-card stack gap3" aria-busy="true" role="status" aria-label="Chargement de la prévision"><Skeleton h={64} r={16} /><Skeleton h={88} r={16} /></div>
          ) : (
            <>
              <div className="l-card sf-now" data-testid="forecast-now" aria-live="polite">
                <div className="sf-now-icon"><Icon name={hour.icon} size={52} stroke={1.3} label={`Ciel : ${hour.icon}`} /></div>
                <div><div className="sf-now-temp">{hour.t} °C</div><div className="t-sub c2">{sf.range === 'three' ? day.labelFr : `${day.labelFr} · ${hour.h}`}</div><div className="t-cap c2">Ressenti {day.feels} °C</div></div>
                <div className="sf-now-side"><span><Icon name="wind" size={16} />{day.wind} km/h</span><span><Icon name="droplet" size={16} />{hour.p} %</span><span><Icon name="sun" size={16} />UV {day.uv}</span></div>
              </div>
              <section aria-label={sf.range === 'three' ? 'Prévisions par jour' : 'Prévisions horaires'}>
                <h2 className="t-headline" style={{ margin: '4px 0 8px' }}>{sf.range === 'three' ? 'Prévisions par jour' : 'Prévisions horaires'}</h2>
                <div className="l-card sf-hours" data-testid="hourly">
                  {day.hours.map((x, i) => (
                    <button key={x.h} type="button" className="sf-hour" aria-pressed={i === sf.hourIdx} onClick={() => sf.set((d) => { d.hourIdx = i; })} aria-label={`${x.h} : ${x.t} degrés, pluie ${x.p} pour cent`}>
                      <span>{x.h}</span><Icon name={x.icon} size={26} stroke={1.4} /><span>{x.t} °C</span><span className="t-cap c2">{x.p} %</span>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          <div className="row between" style={{ alignItems: 'center' }}>
            <h2 className="t-headline" style={{ margin: 0 }}>Carte météo</h2>
            <span className="row gap2"><Stamp>Prévision émise à {stamp}</Stamp>
              <IconButton icon="refresh" label="Actualiser la prévision" variant="glass" onClick={() => refreshForecast()} data-testid="forecast-refresh" /></span>
          </div>
          <div className="sf-map" data-testid="forecast-map">
            <LabMap ariaLabel="Carte de la Vanoise avec le point de prévision, Pralognan" routes={[route]} pois={pois} source={source} mode="alpine" selectedRouteId={route.id}
              reducedMotion={reduced} endpoints padding={{ top: 50, bottom: 40, left: 30, right: 30 }} fitKey="forecast" pitch={40} />
            <div className="sf-map-note"><b>Prévision pour le point Pralognan</b> — pas une observation</div>
            <MapAttribution source={source} />
          </div>
          <div className="l-card sf-legend" aria-label="Probabilité de précipitations">
            <span>Pluie</span><ProgressBar value={hour.p} label={`Probabilité de pluie ${hour.p} %`} /><b>{hour.p} %</b>
          </div>
          <Banner tone="neutral" title="Carte de pluie : non disponible">La couche radar n’est pas branchée dans cette maquette (source de tuiles radar à vérifier). La carte montre le relief et la position du point de prévision.</Banner>
          <Section title="Voir aussi">
            <Row icon="shield-check" title="Sécurité du voyage" sub="Alertes, restrictions, risques" onClick={() => go('trip-safety-summary')} testId="to-safety" />
            <Row icon="cloud-lightning" title="Alerte : orages en montagne" sub="Préfecture · 08:17 (démo)" onClick={() => go('weather-alert-detail')} testId="to-alert" />
          </Section>
        </div>
      </div>
    </div>
  );
}
