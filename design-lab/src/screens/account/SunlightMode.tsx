/** Mode plein soleil (planche 36.2) : bascule réelle de prefs.contrast ; la liste reflète les réglages actuels, pas une promesse. */
import { useDemo } from '../../core/store';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { Toggle } from '../../ds/Form';
import { Thumb } from '../../ds/Thumb';
import { Icon, type IconName } from '../../ds/Icon';

export default function SunlightMode() {
  const s = useDemo();
  const p = s.prefs;
  const on = p.contrast === 'more';
  const checks: { labelFr: string; ok: boolean; icon: IconName }[] = [
    { labelFr: 'Contraste élevé', ok: p.contrast === 'more', icon: 'contrast' as IconName },
    { labelFr: 'Texte plus lisible (≥ 115 %)', ok: p.textScale >= 115, icon: 'type' },
    { labelFr: 'Fonds plus opaques', ok: p.transparency === 'reduced', icon: 'layers' },
    { labelFr: 'Animations réduites', ok: p.motion === 'reduced', icon: 'activity' },
  ];
  return (
    <div className="screen" data-testid="sunlight-mode">
      <AppHeader title="Mode plein soleil" />
      <div className="screen-scroll">
        <LargeTitle title="Mode plein soleil" sub="Contraste renforcé et lecture optimisée en forte luminosité." />
        <div className="px4 mt3 stack gap3">
          <div className="row gap2">
            <figure className="l-card grow" style={{ margin: 0, padding: 6 }}>
              <Thumb seed="sun-std" kind="lake" w="100%" h={96} label="Aperçu standard" />
              <figcaption className="t-cap c2 mt2">Standard</figcaption>
            </figure>
            <figure className="l-card grow" style={{ margin: 0, padding: 6 }}>
              <Thumb seed="sun-hi" kind="lake" w="100%" h={96} label="Aperçu plein soleil" />
              <figcaption className="t-cap c2 mt2">Plein soleil</figcaption>
            </figure>
          </div>
        </div>
        <Section title="Activer">
          <Row icon="sun" title="Activer le mode plein soleil" sub={on ? 'Actif : contraste renforcé' : 'Inactif'}
            trailing={<Toggle label="Activer le mode plein soleil" testId="sun-toggle" checked={on} onChange={(v) => s.setPrefs({ contrast: v ? 'more' : 'normal' })} />} />
        </Section>
        <Section title="Réglages actuels" footer="Vous pouvez régler chaque point dans Accessibilité.">
          {checks.map((c) => (
            <Row key={c.labelFr} icon={c.icon} title={c.labelFr} value={<span className="row gap1" style={{ alignItems: 'center' }}><Icon name={c.ok ? 'check' : 'minus'} size={15} />{c.ok ? 'Actif' : 'Inactif'}</span>} />
          ))}
        </Section>
      </div>
    </div>
  );
}
