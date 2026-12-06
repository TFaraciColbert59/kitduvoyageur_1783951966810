/** Poids du sac (planche 26.3) : répartition par catégorie CALCULÉE depuis les objets + gabarit de sac ; suggestions justifiées. */
import { go, back } from '../../core/router';
import { kg, num } from '../../core/format';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Section, Row } from '../../ds/List';
import { Stepper } from '../../ds/Form';
import { EmptyState } from '../../ds/States';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { useKit, kitSet, sel, sumG, byCategory, duplicates, packG, totalG, catIcon, packChange, splitChange, toast } from './kitData';
import { EnvBanners, WeightGauge, Bar, Panel , EvidenceBadge } from './local';

export default function PackWeightAnalysis() {
  const k = useKit();
  const items = sel(k.items);
  const total = totalG(k);
  const rows = [{ cat: 'portage_bagagerie', label: 'Sac et modules', g: packG(k.pack), sac: true }, ...byCategory(items).map((r) => ({ ...r, sac: false }))].sort((a, b) => b.g - a.g);
  const dups = duplicates(items);
  const heaviest = [...items].sort((a, b) => b.weightG - a.weightG)[0];
  const gap = total - k.targetG;
  const drop = (id: string) => { kitSet((d) => { d.items.find((i) => i.id === id)!.selected = false; }); packChange(); splitChange(); toast('success', 'Retiré du kit : le poids est recalculé'); };
  return (
    <div className="screen" data-testid="pack-weight-analysis">
      <AppHeader title="Poids du sac" onBack={() => back('gear-inventory')} />
      <div className="screen-scroll">
        <EnvBanners />
        <p className="t-sub c2 px4" style={{ margin: '4px 0 8px' }}>Analyse et optimisation</p>
        {items.length === 0 ? <EmptyState icon="scale" title="Rien à peser" testId="ana-empty" action={<Button variant="secondary" onClick={() => go('gear-inventory')}>Choisir du matériel</Button>}>Sélectionnez du matériel dans votre inventaire : le poids se calcule à partir de ces objets.</EmptyState> : <>
          <div className="px4"><Panel pad={14}>
            <div className="row gap3" style={{ alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
              <WeightGauge valueG={total} targetG={k.targetG} label={`Poids total ${kg(total)} pour un objectif de ${kg(k.targetG)}`} />
              <div data-testid="ana-gap" aria-live="polite" style={{ textAlign: 'center' }}>
                {gap > 0 ? <><span className="t-title3">− {kg(gap)}</span><br /><span className="t-foot c2">à gagner pour tenir l’objectif</span></> : <><span className="t-title3">{kg(-gap)} de marge</span><br /><span className="t-foot c2">sous l’objectif</span></>}
              </div>
            </div>
            <div className="mt2"><Stepper label="Objectif de poids" value={Math.round(k.targetG / 500)} min={4} max={60} format={(v) => kg(v * 500)} onChange={(v) => kitSet((d) => { d.targetG = v * 500; })} /></div>
            <p className="t-foot c2" style={{ margin: '6px 0 0' }}>Sac {k.pack.L} L ({kg(packG(k.pack))}) + {items.length} objet{items.length > 1 ? 's' : ''} ({kg(sumG(items))}). Même calcul que la configuration du sac.</p>
          </Panel></div>
          {gap > 0 ? <div className="px4 mt2"><Banner tone="warning" title="Au-dessus de l’objectif" testId="ana-over">Le sac pèse {kg(gap)} de plus que l’objectif que vous avez fixé.</Banner></div> : null}
          <div className="px4 mt3"><div className="l-group" role="list">{rows.map((r, n) => (
            <button key={r.cat + r.label} type="button" role="listitem" onClick={() => r.sac ? go('pack-configurator') : (kitSet((d) => { d.cat = r.cat; }), go('gear-inventory'))} data-testid={`ana-${r.cat}`}
              style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 0, color: 'inherit', padding: '10px 14px', minHeight: 56, borderTop: n ? '1px solid rgba(255,255,255,0.14)' : 0 }}>
              <span className="row between" style={{ alignItems: 'center' }}>
                <span className="row gap2" style={{ alignItems: 'center' }}><Icon name={catIcon(r.cat)} size={20} /><span className="t-body">{r.label}</span></span>
                <span className="t-body row gap1" style={{ alignItems: 'center', whiteSpace: 'nowrap' }}>{kg(r.g)} · {Math.round((r.g / total) * 100)} %<Icon name="chevron-right" size={16} /></span>
              </span>
              <span style={{ display: 'block', marginTop: 6 }}><Bar pct={(r.g / total) * 100} label={`${r.label} : ${Math.round((r.g / total) * 100)} % du poids`} /></span>
            </button>))}</div></div>
          <Section title="Suggestions d’optimisation" footer="Calculées sur vos objets. Rien n’est retiré sans votre action.">
            {dups.map((g) => { const drop1 = [...g].sort((a, b) => b.weightG - a.weightG)[0]; return (
              <Row key={g[0].sub} icon="layers" title={`Réduire les doublons (− ${num(drop1.weightG / 1000)} kg)`} sub={<>{g.map((x) => x.labelFr).join(' + ')} : même usage. <EvidenceBadge kind="recommended" /></>}
                trailing={<Button size="sm" variant="secondary" onClick={() => drop(drop1.id)} data-testid={`ana-drop-${drop1.id}`}>Retirer {drop1.labelFr.toLowerCase()}</Button>} />); })}
            {heaviest ? <Row icon="scale" title={`Objet le plus lourd : ${heaviest.labelFr} (${kg(heaviest.weightG)})`} sub={heaviest.shared ? <>Matériel collectif : à répartir entre participants. <EvidenceBadge kind="recommended" /></> : <>À comparer à son utilité réelle. <EvidenceBadge kind="recommended" /></>} onClick={() => go(heaviest.shared ? 'group-gear-split' : 'gear-item-detail', heaviest.shared ? undefined : { id: heaviest.id })} /> : null}
            {dups.length === 0 && !heaviest ? <Row icon="check" title="Aucune suggestion" /> : null}
          </Section>
        </>}
      </div>
    </div>
  );
}
