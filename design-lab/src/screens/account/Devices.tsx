/**
 * Mes appareils (planche 14.3). Appairage Bluetooth SIMULÉ : aucune recherche ni connexion réelle.
 * Statut 'dependency' : Bluetooth LE et permissions natives à vérifier. Le refus est possible et journalisé.
 */
import { useDemo } from '../../core/store';
import { transition } from '../../core/transition';
import { go } from '../../core/router';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Icon, type IconName } from '../../ds/Icon';
import { DEVICE, type DeviceEvent, type DeviceState } from './state';

type Key = 'watch' | 'hr' | 'baro';
const DEVICES: { key: Key; labelFr: string; icon: IconName; battery?: number }[] = [
  { key: 'watch', labelFr: 'Montre LKDV', icon: 'watch', battery: 78 },
  { key: 'hr', labelFr: 'Capteur cardiaque', icon: 'heart-pulse' },
  { key: 'baro', labelFr: 'Altimètre barométrique', icon: 'mountain' },
];
const STATUS_TXT: Record<DeviceState, { t: string; icon: IconName }> = {
  connected: { t: 'Connecté', icon: 'circle-check' },
  disconnected: { t: 'Non associé', icon: 'bluetooth' },
  pairing: { t: 'Appairage simulé en cours…', icon: 'refresh' },
  error: { t: 'Appairage refusé ou indisponible (simulé)', icon: 'triangle-alert' },
};

export default function Devices() {
  const s = useDemo();
  const set = (k: Key, e: DeviceEvent) => {
    const cur = s.devices[k];
    const nxt = transition(DEVICE, cur, e, `device:${k}`);
    if (!nxt) { s.toast({ tone: 'warning', textFr: 'Action indisponible pour cet appareil' }); return; }
    s.set((d) => { d.devices[k] = nxt; });
    if (e === 'CONNECT') s.toast({ tone: 'success', textFr: 'Appairage simulé : appareil associé (démo)' });
  };
  const firstFree = DEVICES.find((d) => s.devices[d.key] === 'disconnected');
  const watchOn = s.devices.watch === 'connected';
  const loc = s.perms.location;

  return (
    <div className="screen" data-testid="devices">
      <AppHeader />
      <div className="screen-scroll">
        <LargeTitle title="Mes appareils" sub="Capteurs et montres associés à votre compte." />
        <div className="px4 mt3 stack gap2">
          <Banner tone="info" title="Appairage simulé" testId="devices-sim">Aucun appareil réel n’est contacté dans cette maquette. Bluetooth LE à vérifier.</Banner>
        </div>

        <Section title="Appareils">
          {DEVICES.map((d) => {
            const st = s.devices[d.key];
            const info = STATUS_TXT[st];
            return (
              <div key={d.key} className="l-row" data-testid={`device-${d.key}`} style={{ flexWrap: 'wrap' }}>
                <span className="l-row-icon"><Icon name={d.icon} size={18} /></span>
                <span className="l-row-main">
                  <span className="l-row-title" style={{ display: 'block' }}>{d.labelFr}</span>
                  <span className="l-row-sub" style={{ display: 'flex', gap: 6, alignItems: 'center' }} role={st === 'pairing' || st === 'error' ? 'status' : undefined} aria-live="polite">
                    <Icon name={info.icon} size={14} />{info.t}{d.battery && st === 'connected' ? ` · batterie ${d.battery} %` : ''}
                  </span>
                </span>
                <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {st === 'disconnected' ? <Button size="sm" variant="secondary" onClick={() => set(d.key, 'PAIR')} data-testid={`pair-${d.key}`}>Associer</Button> : null}
                  {st === 'pairing' ? <>
                    <Button size="sm" variant="secondary" onClick={() => set(d.key, 'CONNECT')} data-testid={`connect-${d.key}`}>Autoriser (simulé)</Button>
                    <Button size="sm" variant="tertiary" onClick={() => set(d.key, 'REFUSE')} data-testid={`refuse-${d.key}`}>Refuser</Button>
                    <Button size="sm" variant="plain" onClick={() => set(d.key, 'CANCEL')}>Annuler</Button>
                  </> : null}
                  {st === 'error' ? <>
                    <Button size="sm" variant="secondary" icon="refresh" onClick={() => set(d.key, 'RETRY')} data-testid={`retry-${d.key}`}>Réessayer</Button>
                    <Button size="sm" variant="plain" onClick={() => set(d.key, 'CANCEL')}>Annuler</Button>
                  </> : null}
                  {st === 'connected' ? <Button size="sm" variant="plain" onClick={() => set(d.key, 'UNPAIR')}>Dissocier</Button> : null}
                </span>
              </div>
            );
          })}
        </Section>

        <Section title="Synchronisation">
          <Row icon="refresh" title="Dernière synchronisation" sub={watchOn ? 'Aujourd’hui à 14:28 (démo)' : 'Aucune montre connectée'} value={watchOn ? <Icon name="circle-check" size={18} /> : undefined} />
        </Section>

        <Section title="Autorisations et données">
          <Row icon="map-pin" title="Position" value={loc === 'granted' ? 'Autorisée' : loc === 'denied' ? 'Refusée' : 'Non demandée'} onClick={() => go('privacy-settings')} testId="perm-location" />
          <Row icon="heart-pulse" title="Données d’activité" value={s.perms.motion === 'granted' ? 'Autorisées' : 'Non autorisées'} onClick={() => go('privacy-settings')} />
          <Row icon="camera" title="Photos (aventures)" value={s.perms.camera === 'granted' ? 'Autorisées' : s.perms.camera === 'denied' ? 'Refusées' : 'Non demandées'} onClick={() => go('privacy-settings')} />
        </Section>

        <div className="px4 mt3 stack gap2">
          {firstFree ? <Button block variant="primary" icon="plus" onClick={() => set(firstFree.key, 'PAIR')} data-testid="devices-add">Associer un appareil</Button>
            : <Button block variant="secondary" disabled>Tous les appareils sont associés</Button>}
          <p className="t-foot c2" style={{ margin: 0 }}>Dépendances à vérifier : Bluetooth LE, permissions Bluetooth et données d’activité du téléphone (natif).</p>
        </div>
      </div>
    </div>
  );
}
