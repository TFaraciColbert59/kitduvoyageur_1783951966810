/**
 * Appel vidéo : DÉPENDANCE. La maquette n'a ni signalisation temps réel ni flux caméra/micro : aucun appel n'est simulé.
 * L'écran explique et propose les alternatives déjà présentes dans l'app.
 */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { GlassPanel } from './local';
import type { ScreenProps } from '../types';

export default function VideoCall({ route }: ScreenProps) {
  const threadId = route.params[0] ?? 't-alpes';
  const s = useDemo();
  return (
    <div className="screen msg-screen" data-testid="video-call">
      <AppHeader title="Appel vidéo" />
      <div className="screen-scroll">
        {s.env.net === 'offline' ? <div className="px4 mt2"><Banner tone="warning" title="Hors ligne">Un appel demande une connexion (à vérifier).</Banner></div> : null}
        {s.perms.camera === 'denied' || s.perms.camera === 'revoked' ? (
          <div className="px4 mt3"><Banner tone="danger" title="Caméra refusée">Sans autorisation, la vidéo n’aurait pas d’image. Réglage à changer dans les paramètres.</Banner></div>
        ) : null}
        <div className="px4 mt3">
          <GlassPanel testId="video-unavailable">
            <div style={{ padding: 18, textAlign: 'center' }}>
              <Icon name="video" size={40} />
              <h2 className="t-title2" style={{ margin: '8px 0 6px', color: '#fff' }}>Appel vidéo indisponible dans la maquette</h2>
              <p className="t-sub c2" style={{ margin: 0 }}>Aucun appel n’est lancé ici. Un vrai appel demanderait un service d’appel en temps réel et l’accès à la caméra et au micro (à vérifier).</p>
            </div>
          </GlassPanel>
        </div>
        <div className="px4 mt4">
          <Button block icon="message-circle" onClick={() => go('chat-thread', [threadId])} data-testid="video-back">Revenir à la conversation</Button>
        </div>
        <h3 className="t-eyebrow c2 px4" style={{ margin: '20px 0 8px' }}>En attendant</h3>
        <div className="px4">
          <GlassPanel>
            <button type="button" onClick={() => go('chat-thread', [threadId])}
              style={{ width: '100%', minHeight: 56, padding: '10px 14px', background: 'transparent', border: 0, color: '#fff', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', textAlign: 'left' }}>
              <Icon name="message-circle" size={20} /><span style={{ flex: 1 }}>Écrire dans la conversation</span><Icon name="chevron-right" size={18} />
            </button>
            <button type="button" onClick={() => go('share-sheet', [threadId])}
              style={{ width: '100%', minHeight: 56, padding: '10px 14px', background: 'transparent', border: 0, color: '#fff', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', textAlign: 'left' }}>
              <Icon name="map-pin" size={20} /><span style={{ flex: 1 }}>Partager ma position<span className="t-cap c2" style={{ display: 'block' }}>Après autorisation de localisation</span></span><Icon name="chevron-right" size={18} />
            </button>
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}
