/**
 * Urgence 112 — écran d'urgence avec coordonnées à lire. L'APPEL N'EST PAS PASSÉ par la maquette : le bouton explique que l'appel serait
 * natif (composeur du téléphone, dépendance à vérifier). Les coordonnées viennent du GPS de démo (permission « position » requise).
 */
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Icon } from '../../ds/Icon';
import { Banner } from '../../ds/Banner';
import { Section, Row } from '../../ds/List';
import { PermissionPrimer } from '../../ds/PermissionPrimer';
import { HERO_ROUTES } from '../../map/demoGeo';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { m } from '../../core/format';
import { useSafety } from './state';
import { Subtitle, EV } from './local';
import type { ScreenProps } from '../types';
import './safety.css';

const dec = (v: number, p = 4) => v.toLocaleString('fr-FR', { minimumFractionDigits: p, maximumFractionDigits: p });
function dms(v: number, pos: string, neg: string) {
  const a = Math.abs(v), deg = Math.floor(a), mf = (a - deg) * 60, min = Math.floor(mf), sec = Math.round((mf - min) * 60);
  return `${deg}° ${String(min).padStart(2, '0')}′ ${String(sec).padStart(2, '0')}″ ${v >= 0 ? pos : neg}`;
}
const STEPS = ['Dites « Secours en montagne » et votre nom.', 'Donnez vos coordonnées (ci-dessus) et le lieu-dit.', 'Décrivez ce qui s’est passé et le nombre de personnes.', 'Indiquez les blessures et restez joignable : ne raccrochez pas avant d’y être invité.'];

export default function Emergency(_: ScreenProps) {
  const sf = useSafety();
  const d = useDemo();
  const gpsOk = d.perms.location === 'granted' && d.env.gpsSignal !== 'none';
  const route = HERO_ROUTES.find((r) => r.id === 'vanoise-col')!;
  const pos = route.coords[Math.floor(route.coords.length / 2)];
  const weak = d.env.gpsSignal === 'weak';
  const offline = d.env.net === 'offline';
  const coordText = `${dec(pos[1])}° N, ${dec(pos[0])}° E`;

  const call = () => {
    sf.set((s) => { s.callExplained = true; });
    d.set((x) => { x.log.unshift('emergency : appel 112 non passé (maquette, dépendance native)'); });
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${coordText}, altitude ${Math.round(pos[2])} m`); d.toast({ tone: 'success', textFr: 'Coordonnées copiées.' }); }
    catch { d.toast({ tone: 'warning', textFr: 'Copie impossible ici : lisez les coordonnées à voix haute.' }); }
  };

  return (
    <div className="screen sf-scope" data-testid="emergency">
      <AppHeader title="Urgence" />
      <div className="screen-scroll no-tabbar">
        <LargeTitle title="Urgence · 112" sub={<Subtitle icon="siren">Numéro d’urgence européen</Subtitle>} />
        <div className="stack gap3 px4">
          <Banner tone="danger" title="En danger immédiat, appelez le 112" icon="siren">Secours en montagne. Si vous êtes en sécurité, restez où vous êtes et gardez la batterie.</Banner>
          <Button block icon="phone" onClick={call} data-testid="call-112">Appeler le 112</Button>
          {sf.callExplained ? (
            <Banner tone="info" title="Aucun appel n’a été passé" testId="call-explained" icon="info">Cette maquette ne compose aucun numéro. Dans l’app native, ce bouton ouvrirait le composeur du téléphone avec le 112 (dépendance native, à vérifier). Composez vous-même le 112 sur votre téléphone.</Banner>
          ) : null}

          <section aria-labelledby="co" className="l-card sf-coords" data-testid="coords">
            <div className="row between gap2 wrap" style={{ alignItems: 'center' }}><h2 id="co" className="t-headline" style={{ margin: 0 }}>Vos coordonnées à lire</h2>
              {gpsOk ? EV('observed', 'GPS 09:52') : EV('unknown')}</div>
            {gpsOk ? (
              <>
                <div className="sf-coord-big" data-testid="coord-decimal">{coordText}</div>
                <div className="t-body">{dms(pos[1], 'N', 'S')} · {dms(pos[0], 'E', 'O')}</div>
                <div className="t-sub c2">Altitude ≈ {m(pos[2])} · précision {weak ? '± 80 m (signal faible : à vérifier)' : '± 5 m'}</div>
                <div className="row gap2 wrap"><Button variant="secondary" size="sm" icon="copy" onClick={copy} data-testid="copy-coords">Copier</Button>
                  <Button variant="secondary" size="sm" icon="map-pin" onClick={() => go('live-location-sharing')}>Partager ma position</Button></div>
              </>
            ) : d.perms.location === 'granted' ? (
              <Banner tone="warning" title="Pas de signal GPS" testId="no-gps">Aucune coordonnée à lire. Décrivez votre environnement : sentier, altitude estimée, repères visibles.</Banner>
            ) : (
              <div data-testid="coords-permission"><p className="t-sub c2" style={{ margin: '0 0 8px' }}>Sans accès à la position, aucune coordonnée n’est affichée. Décrivez votre environnement (sentier, altitude, repères) aux secours.</p><PermissionPrimer kind="location" /></div>
            )}
            {offline ? <p className="t-cap c2" style={{ margin: 0 }}>Hors ligne : le GPS reste utilisable pour lire des coordonnées ; l’appel dépend de la couverture mobile (non garantie).</p> : null}
          </section>

          <section aria-labelledby="say"><h2 id="say" className="t-headline" style={{ margin: '4px 0 8px' }}>Ce qu’il faut dire</h2>
            <ol className="l-group sf-steps" data-testid="script">{STEPS.map((t, i) => <li key={t}><span className="sf-num">{i + 1}</span><span className="t-body">{t}</span></li>)}</ol>
            <p className="t-foot c2" style={{ margin: '8px 4px 0' }}>Suggestion LKDV : suivez les consignes de l’opérateur en priorité.</p></section>

          <Section title="Repères connus">
            <Row icon="house" title="Refuge du Col de la Vanoise · 2 516 m" sub="Gardé, réservation requise · source gardien, 3 juillet (démo) · position relative non calculée" value={EV('confirmed', '3 juil.')} testId="landmark-refuge" />
          </Section>
          <Button block variant="tertiary" icon="report" onClick={() => go('field-reports')}>Voir les signalements terrain</Button>
        </div>
      </div>
    </div>
  );
}
