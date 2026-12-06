/**
 * PermissionPrimer — explication AU MOMENT où la capacité sert (jamais au démarrage), puis appel système simulé.
 * Refus = parcours dégradé utile + chemin vers Réglages. Aucune capacité native n'est supposée disponible : voir docs/handoff/capabilities.md.
 */
import { useDemo } from '../core/store';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

const COPY: Record<string, { icon: IconName; title: string; why: string; without: string }> = {
  location: { icon: 'locate-fixed', title: 'Votre position pendant la sortie', why: 'Pour vous situer sur le tracé, prévenir en cas d’écart et calculer la distance restante. Elle reste sur votre appareil sauf si vous partagez votre position.', without: 'Sans position : carte et étapes restent consultables, mais pas de guidage ni d’alerte d’écart.' },
  camera: { icon: 'camera', title: 'Appareil photo', why: 'Pour photographier une espèce ou ajouter une photo à votre carnet.', without: 'Sans caméra : vous pouvez choisir une photo existante.' },
  notifications: { icon: 'bell', title: 'Alertes utiles seulement', why: 'Vigilance météo sur vos sorties, réponses de votre club, rappel de départ. Réglable par type.', without: 'Sans notifications : vous verrez ces alertes en ouvrant l’app.' },
};

export function PermissionPrimer({ kind, onDone }: { kind: 'location' | 'camera' | 'notifications'; onDone?: (granted: boolean) => void }) {
  const st = useDemo((s) => s.perms[kind]);
  const perm = useDemo((s) => s.permission);
  const c = COPY[kind];
  return (
    <div className="stack gap3" data-testid={`primer-${kind}`}>
      <div className="row gap3"><span className="l-row-icon" style={{ width: 44, height: 44 }}><Icon name={c.icon} size={22} /></span><h2 className="t-title3" style={{ margin: 0 }}>{c.title}</h2></div>
      <p className="t-body" style={{ margin: 0 }}>{c.why}</p>
      <p className="t-foot c2" style={{ margin: 0 }}>{c.without}</p>
      {st === 'denied' || st === 'revoked' ? (
        <div className="stack gap2">
          <p className="t-sub" style={{ margin: 0 }}>Accès refusé. Vous pouvez l’autoriser dans Réglages › LKDV.</p>
          <Button variant="secondary" icon="settings" onClick={() => { perm(kind, 'GRANT_IN_SETTINGS'); onDone?.(true); }} data-testid="open-settings">Ouvrir Réglages (simulé)</Button>
          <Button variant="plain" onClick={() => onDone?.(false)}>Continuer sans</Button>
        </div>
      ) : (
        <div className="stack gap2">
          <Button block onClick={() => { if (st === 'notAsked') perm(kind, 'EXPLAIN'); perm(kind, 'ALLOW'); onDone?.(true); }} data-testid="perm-allow">Continuer</Button>
          <Button block variant="tertiary" onClick={() => { if (st === 'notAsked') perm(kind, 'EXPLAIN'); perm(kind, 'DENY'); onDone?.(false); }} data-testid="perm-deny">Ne pas autoriser</Button>
        </div>
      )}
    </div>
  );
}
