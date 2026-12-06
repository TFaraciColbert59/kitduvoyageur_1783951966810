/** Primitives locales du domaine safety (manques DS : bandeau d'horodatage de source, statut hors ligne). */
import type { ReactNode } from 'react';
import { useDemo } from '../../core/store';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { EvidenceBadge, type Evidence } from '../../ds/Badge';

export const useOffline = () => useDemo((s) => s.env.net === 'offline');

/** Ligne « source · horodatage » : toute prévision/alerte affiche d'où elle vient et quand. */
export function Stamp({ children, icon = 'clock' }: { children: ReactNode; icon?: string }) {
  return <span className="sf-stamp"><Icon name={icon} size={14} />{children}</span>;
}
export function OfflineNotice({ stampFr, what }: { stampFr: string; what: string }) {
  return (
    <Banner tone="warning" title="Hors ligne" icon="wifi-off" testId="offline-notice">
      {what} Dernières données conservées : {stampFr}. Elles peuvent avoir changé.
    </Banner>
  );
}
export function Subtitle({ icon, children, trailing }: { icon: string; children: ReactNode; trailing?: ReactNode }) {
  return <span className="sf-sub"><Icon name={icon} size={18} stroke={1.6} /><span className="grow ellipsis">{children}</span>{trailing}</span>;
}
export const EV = (kind: Evidence, detail?: string) => <EvidenceBadge kind={kind} detail={detail} />;

/** Source de carte : repli local si tuiles en échec ou réseau coupé sans zone téléchargée (même règle que l'Explorer). */
export function useMapSourceLocal() {
  const net = useDemo((s) => s.env.net), tiles = useDemo((s) => s.env.tiles), zone = useDemo((s) => s.downloads.vanoise?.state);
  return (tiles === 'failed' || (net === 'offline' && zone !== 'installed') ? 'fallback' : 'online') as 'online' | 'fallback';
}
