/**
 * Feuille « Partager » (sous le fil). Chaque option envoie réellement une pièce jointe via la machine MESSAGE, étiquetée « Simulé ».
 * Position : refusée tant que la permission de localisation n'est pas accordée (aucune position inventée).
 */
import { useDemo } from '../../core/store';
import { back } from '../../core/router';
import { Sheet } from '../../ds/Sheet';
import { Icon, type IconName } from '../../ds/Icon';
import { sendMessage } from './logic';
import { threadById } from './state';
import type { ScreenProps } from '../types';

export default function ShareSheet({ route }: ScreenProps) {
  const threadId = route.params[0] ?? 't-alpes';
  const s = useDemo();
  const thread = threadById(threadId);
  const loc = s.perms.location;
  const locOk = loc === 'granted';
  const locSub = locOk ? 'Position actuelle (simulée)' : loc === 'notAsked' || loc === 'explained' ? 'Autorisation requise' : 'Refusée · à changer dans les réglages';
  const close = () => back('chat-thread');

  const share = (textFr: string, labelFr: string, kind: 'place' | 'gpx') => {
    sendMessage(threadId, textFr, { kind, labelFr });
    s.toast({ tone: 'success', textFr: 'Partage simulé envoyé au groupe' });
    close();
  };

  type Opt = { id: string; label: string; icon: IconName; sub: string; disabled: boolean; onClick?: () => void };
  const opts: Opt[] = [
    { id: 'photos', label: 'Photos', icon: 'image', sub: 'Indisponible dans la maquette', disabled: true },
    { id: 'position', label: 'Position', icon: 'map-pin', sub: locSub, disabled: !locOk, onClick: () => share('', 'Position simulée · Pralognan', 'place') },
    { id: 'gpx', label: 'Fichier GPX', icon: 'file-text', sub: 'Exemple simulé · 2,8 Mo', disabled: false, onClick: () => share('', 'Itinéraire du week-end · GPX', 'gpx') },
    { id: 'route', label: 'Itinéraire', icon: 'route', sub: 'Boucle du lac · 12,4 km', disabled: false, onClick: () => share('', 'Itinéraire · boucle du lac 12,4 km', 'gpx') },
  ];

  return (
    <Sheet label="Partager dans la conversation" detents={['medium']} initial="medium" onClose={close} testId="share-sheet"
      footer={
        <div className="msg-glass" style={{ padding: '12px 14px', color: '#fff' }}>
          <span style={{ fontWeight: 600 }}>Partagé avec « {thread?.titleFr ?? 'le groupe'} »</span>
          <span className="t-cap c2" style={{ display: 'block' }}>Visible uniquement par les {thread?.memberIds.length ?? 0} membres de la conversation.</span>
        </div>
      }>
      <h2 className="t-title2" style={{ margin: '4px 0 12px', color: '#fff' }}>Partager</h2>
      <div role="group" aria-label="Types de partage" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
        {opts.map((o) => (
          <button key={o.id} type="button" className="msg-sheet-opt" disabled={o.disabled} onClick={o.onClick} data-testid={`share-${o.id}`} aria-describedby={`share-${o.id}-sub`}>
            <Icon name={o.icon} size={24} />
            <span style={{ fontWeight: 600 }}>{o.label}</span>
            <small id={`share-${o.id}-sub`}>{o.sub}</small>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
