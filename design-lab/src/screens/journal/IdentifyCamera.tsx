/** species-identify-camera — « Identifier une espèce » (planche 13.3). Dépendance : caméra + modèle d'identification (à vérifier). Permission refusée = état. */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Icon } from '../../ds/Icon';
import { EmptyState } from '../../ds/States';
import { PermissionPrimer } from '../../ds/PermissionPrimer';
import { useJournal, jset, identEv } from './state';
import type { ScreenProps } from '../types';

export default function IdentifyCamera(_: ScreenProps) {
  const s = useDemo(); const j = useJournal();
  const cam = s.perms.camera;
  const capture = (source: 'camera' | 'import') => {
    if (j.ident.phase !== 'idle') jset((d) => { d.ident.phase = 'idle'; });
    jset((d) => { d.ident.source = source; d.ident.selected = 'c1'; d.ident.error = false; });
    identEv('CAPTURE'); go('species-identify-result');
  };
  const needPrimer = cam === 'notAsked' || cam === 'explained';
  const denied = cam === 'denied' || cam === 'revoked';
  return (
    <div className="screen" data-testid="species-identify-camera">
      <AppHeader title="Identifier une espèce" />
      <div className="screen-scroll no-tabbar" style={{ display: 'flex', flexDirection: 'column' }}>
        {needPrimer ? (
          <div className="jr-glass" style={{ padding: 16, marginTop: 12 }}><PermissionPrimer kind="camera" /><Button variant="plain" block onClick={() => capture('import')} data-testid="import-instead">Importer une photo à la place</Button></div>
        ) : denied ? (
          <div className="jr-glass" style={{ marginTop: 12 }}>
            <EmptyState icon="camera" title="Caméra non autorisée" testId="camera-denied">Sans caméra, vous pouvez identifier une espèce à partir d’une photo déjà prise.</EmptyState>
            <div className="stack gap2" style={{ padding: '0 16px 16px' }}>
              <Button block icon="image" onClick={() => capture('import')} data-testid="import-photo">Importer une photo</Button>
              <Button block variant="secondary" icon="settings" onClick={() => s.permission('camera', 'GRANT_IN_SETTINGS')} data-testid="open-settings">Ouvrir Réglages (simulé)</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="jr-viewfinder" role="img" aria-label="Viseur de l’appareil photo (aperçu simulé, aucun flux caméra réel)">
              <span className="c tl" /><span className="c tr" /><span className="c bl" /><span className="c br" />
              <span className="jr-pill" style={{ position: 'absolute', left: '50%', top: 12, transform: 'translateX(-50%)', minHeight: 32, fontSize: 13 }}>Aperçu simulé</span>
            </div>
            <div className="jr-glass" style={{ margin: '12px 14px 0', padding: '12px 14px', display: 'flex', gap: 12, alignItems: 'center' }}>
              <Icon name="sprout" size={24} stroke={1.5} /><span className="t-body">Photographiez une plante, un animal ou un champignon pour l’identifier.</span>
            </div>
            <p className="t-sub c2 row gap2" style={{ margin: '10px 20px' }}><Icon name="info" size={16} />Résultat indicatif, non garanti à 100 %.</p>
            <div className="row" style={{ justifyContent: 'space-around', alignItems: 'center', marginTop: 'auto', padding: '8px 0 12px' }}>
              <button type="button" className="jr-camctl" onClick={() => capture('import')} data-testid="import-photo"><Icon name="image" size={24} stroke={1.5} />Importer<br />une photo</button>
              <button type="button" className="jr-shutter" aria-label="Photographier" onClick={() => capture('camera')} data-testid="shutter" />
              <button type="button" className="jr-camctl" disabled aria-label="Changer de caméra (indisponible dans la maquette)"><Icon name="camera" size={24} stroke={1.5} />Changer<br />de caméra</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
