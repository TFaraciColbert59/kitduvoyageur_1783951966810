/** Accessibilité (planche 36.1) : chaque réglage modifie réellement s.prefs (data-attributs de l'app : texte, contraste, transparence, mouvement). */
import { useDemo, type Prefs } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { Toggle } from '../../ds/Form';
import { Segmented } from '../../ds/Segmented';
import { Icon } from '../../ds/Icon';

const SIZES: { id: '100' | '115' | '130' | '160'; label: string }[] = [
  { id: '100', label: '100 %' }, { id: '115', label: '115 %' }, { id: '130', label: '130 %' }, { id: '160', label: '160 %' },
];

export default function Accessibility() {
  const s = useDemo();
  const p = s.prefs;
  const set = (patch: Partial<Prefs>) => s.setPrefs(patch);
  return (
    <div className="screen" data-testid="accessibility-settings">
      <AppHeader />
      <div className="screen-scroll">
        <LargeTitle title="Accessibilité" sub="Adaptez l’app à vos besoins. Les changements s’appliquent tout de suite." />
        <Section title="Affichage">
          <div className="l-row" style={{ flexWrap: 'wrap', cursor: 'default' }}>
            <span className="l-row-icon"><Icon name="type" size={18} /></span>
            <span className="l-row-main"><span className="l-row-title" style={{ display: 'block' }}>Taille du texte</span><span className="l-row-sub" style={{ display: 'block' }}>Agrandir ou réduire le texte (actuel : {p.textScale} %)</span></span>
            <div style={{ width: '100%', marginTop: 8 }}>
              <Segmented label="Taille du texte" value={String(p.textScale) as '100'} options={SIZES}
                onChange={(v) => set({ textScale: Number(v) as Prefs['textScale'] })} />
            </div>
          </div>
          <Row icon="layers" title="Réduire la transparence" sub="Rendre les fonds plus opaques"
            trailing={<Toggle label="Réduire la transparence" testId="a11y-transparency" checked={p.transparency === 'reduced'} onChange={(v) => set({ transparency: v ? 'reduced' : 'normal' })} />} />
          <Row icon="activity" title="Réduire les animations" sub="Limiter les effets de mouvement"
            trailing={<Toggle label="Réduire les animations" testId="a11y-motion" checked={p.motion === 'reduced'} onChange={(v) => set({ motion: v ? 'reduced' : 'normal' })} />} />
          <Row icon="eye" title="Contraste renforcé" sub="Augmenter la lisibilité des éléments"
            trailing={<Toggle label="Contraste renforcé" testId="a11y-contrast" checked={p.contrast === 'more'} onChange={(v) => set({ contrast: v ? 'more' : 'normal' })} />} />
          <Row icon="sun" title="Mode plein soleil" sub="Contraste élevé en extérieur" onClick={() => go('sunlight-mode')} testId="a11y-sunlight" />
        </Section>
        <div className="px4 mt3">
          <div className="l-card stack gap1" data-testid="a11y-preview">
            <span className="t-cap c2">Aperçu</span>
            <p className="t-body" style={{ margin: 0 }}>Ce texte suit la taille choisie : une course de 12,4 km, 480 m de dénivelé.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
