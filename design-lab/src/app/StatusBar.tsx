/** Barre d'état simulée (iOS/Android) — reflète réseau et batterie de la démo. Purement décorative (aria-hidden). */
import { useDemo } from '../core/store';
import { Icon } from '../ds/Icon';
export function StatusBar() {
  const env = useDemo((s) => s.env); const platform = useDemo((s) => s.prefs.platform);
  if (platform === 'web') return null;
  return (
    <div className="lab-statusbar" data-platform={platform} aria-hidden>
      <span className="t-num">9:41</span>
      {platform === 'ios' ? <span className="lab-island" /> : null}
      <span className="row gap1">
        {env.net === 'offline' ? <Icon name="wifi-off" size={15} /> : env.net === 'slow' ? <Icon name="signal-low" size={15} /> : <Icon name="signal" size={15} />}
        {env.net !== 'offline' ? <Icon name="wifi" size={15} /> : null}
        <Icon name={env.battery < 20 ? 'battery-low' : 'battery'} size={18} />
      </span>
    </div>
  );
}
