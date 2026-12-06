/** DemoPanel — modificateurs d'état GLOBAUX de la démo (réseau, GPS, plateforme, accessibilité…). Chaque bascule modifie réellement le store. */
import { useDemo, type DeviceSize } from '../core/store';
import { go } from '../core/router';
import index from '../generated/activity-index.json';
import { Icon } from '../ds/Icon';

function Opt<T extends string | number>({ label, value, options, onChange, testId }: { label: string; value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; testId?: string }) {
  return (
    <label className="lab-opt">
      <span>{label}</span>
      <select value={String(value)} onChange={(e) => onChange((typeof value === 'number' ? Number(e.target.value) : e.target.value) as T)} data-testid={testId}>
        {options.map((o) => <option key={String(o.v)} value={String(o.v)}>{o.l}</option>)}
      </select>
    </label>
  );
}

export function DemoPanel({ onClose }: { onClose?: () => void }) {
  const s = useDemo();
  const families = index.families;
  return (
    <aside className="lab-panel" aria-label="Panneau de démonstration" data-testid="demo-panel">
      <div className="row between">
        <div>
          <div className="t-eyebrow">LKDV · design-lab</div>
          <h1 className="t-title3" style={{ margin: 0 }}>Maquette mobile</h1>
        </div>
        {onClose ? <button type="button" className="l-iconbtn" aria-label="Fermer" onClick={onClose}><Icon name="x" /></button> : null}
      </div>
      <p className="t-foot c2" style={{ margin: '4px 0 0' }}>Démo hors prod, données déterministes. Aucun appel métier, aucun paiement réel.</p>
      <nav className="row gap2 wrap mt3">
        <a className="l-btn" data-variant="secondary" data-size="sm" href="#/review" onClick={onClose}><Icon name="list-checks" size={16} />Index de revue</a>
        <a className="l-btn" data-variant="tertiary" data-size="sm" href="./catalog.html"><Icon name="layers" size={16} />Design system</a>
        <button type="button" className="l-btn" data-variant="tertiary" data-size="sm" onClick={() => { s.reset(); go('explorer', [], { replace: true }); }} data-testid="demo-reset"><Icon name="undo" size={16} />Réinitialiser</button>
      </nav>

      <h2 className="lab-panel-h">Activité</h2>
      <label className="lab-opt"><span>Profil (88)</span>
        <select value={s.activityId} onChange={(e) => s.setActivity(e.target.value)} data-testid="demo-activity">
          {families.map((f) => (
            <optgroup key={f.id} label={`${f.labelFr} (${f.count})`}>
              {index.activities.filter((a) => a.family === f.id).map((a) => <option key={a.id} value={a.id}>{a.labelFr}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <Opt label="Niveau" value={s.prefs.level} onChange={(v) => s.setPrefs({ level: v })} options={[{ v: 'beginner', l: 'Débutant' }, { v: 'expert', l: 'Expert' }]} />

      <h2 className="lab-panel-h">Contexte</h2>
      <Opt label="Réseau" testId="demo-net" value={s.env.net} onChange={(v) => s.setEnv({ net: v })} options={[{ v: 'online', l: 'En ligne' }, { v: 'slow', l: 'Faible réseau' }, { v: 'offline', l: 'Hors ligne' }]} />
      <Opt label="Tuiles carte" testId="demo-tiles" value={s.env.tiles} onChange={(v) => s.setEnv({ tiles: v })} options={[{ v: 'ok', l: 'Disponibles' }, { v: 'failed', l: 'En échec' }]} />
      <Opt label="Position (permission)" testId="demo-gps" value={s.perms.location} onChange={(v) => s.set((d) => { d.perms.location = v; })} options={[{ v: 'notAsked', l: 'Jamais demandée' }, { v: 'granted', l: 'Autorisée' }, { v: 'denied', l: 'Refusée' }, { v: 'revoked', l: 'Révoquée' }]} />
      <Opt label="Signal GPS" value={s.env.gpsSignal} onChange={(v) => s.setEnv({ gpsSignal: v })} options={[{ v: 'good', l: 'Bon (±5 m)' }, { v: 'weak', l: 'Faible (±80 m)' }, { v: 'none', l: 'Aucun' }]} />
      <Opt label="Session" testId="demo-session" value={s.env.session} onChange={(v) => s.setEnv({ session: v })} options={[{ v: 'signedIn', l: 'Connecté' }, { v: 'guest', l: 'Invité' }, { v: 'expired', l: 'Session expirée' }]} />
      <Opt label="Synchronisation" value={s.env.sync} onChange={(v) => s.setEnv({ sync: v })} options={[{ v: 'idle', l: 'À jour' }, { v: 'pending', l: 'En attente' }, { v: 'conflict', l: 'Conflit' }]} />
      <Opt label="Batterie" value={s.env.battery} onChange={(v) => s.setEnv({ battery: v })} options={[{ v: 82, l: '82 %' }, { v: 14, l: '14 % (faible)' }]} />

      <h2 className="lab-panel-h">Appareil</h2>
      <Opt label="Plateforme" testId="demo-platform" value={s.prefs.platform} onChange={(v) => s.setPrefs({ platform: v })} options={[{ v: 'ios', l: 'iOS (référence)' }, { v: 'android', l: 'Android' }, { v: 'web', l: 'Web' }]} />
      <Opt<DeviceSize> label="Format" testId="demo-device" value={s.prefs.device} onChange={(v) => s.setPrefs({ device: v })} options={[{ v: 'compact', l: 'Compact 375' }, { v: 'regular', l: 'Standard 390' }, { v: 'large', l: 'Grand 430' }, { v: 'tablet', l: 'Tablette 820' }, { v: 'desktop', l: 'Web 1280' }]} />

      <h2 className="lab-panel-h">Accessibilité</h2>
      <Opt label="Taille du texte" testId="demo-text" value={s.prefs.textScale} onChange={(v) => s.setPrefs({ textScale: v })} options={[{ v: 100, l: '100 %' }, { v: 115, l: '115 %' }, { v: 130, l: '130 %' }, { v: 160, l: '160 % (AX)' }]} />
      <Opt label="Contraste" testId="demo-contrast" value={s.prefs.contrast} onChange={(v) => s.setPrefs({ contrast: v })} options={[{ v: 'normal', l: 'Standard' }, { v: 'more', l: 'Renforcé' }]} />
      <Opt label="Transparence" testId="demo-transparency" value={s.prefs.transparency} onChange={(v) => s.setPrefs({ transparency: v })} options={[{ v: 'normal', l: 'Verre' }, { v: 'reduced', l: 'Réduite (opaque)' }]} />
      <Opt label="Mouvement" testId="demo-motion" value={s.prefs.motion} onChange={(v) => s.setPrefs({ motion: v })} options={[{ v: 'normal', l: 'Standard' }, { v: 'reduced', l: 'Réduit' }]} />
      <Opt label="Contenu" value={s.prefs.longContent ? 'long' : 'normal'} onChange={(v) => s.setPrefs({ longContent: v === 'long' })} options={[{ v: 'normal', l: 'Normal' }, { v: 'long', l: 'Textes très longs' }]} />

      <h2 className="lab-panel-h">Journal des machines à états</h2>
      <ol className="lab-log" aria-live="polite" data-testid="state-log">{s.log.slice(0, 12).map((l, i) => <li key={i} className={l.startsWith('✗') ? 'bad' : ''}>{l}</li>)}</ol>
    </aside>
  );
}
