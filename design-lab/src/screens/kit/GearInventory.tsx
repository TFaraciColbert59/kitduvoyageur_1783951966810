/** Mon inventaire (planche 07.1) : recherche + scan, catégories de la taxonomie, sélection, poids total recalculé. */
import { useMemo, useState } from 'react';
import { go } from '../../core/router';
import { kg } from '../../core/format';
import { AppHeader } from '../../ds/Header';
import { IconButton, Button } from '../../ds/Button';
import { SearchField } from '../../ds/Form';
import { Chip, ChipRow } from '../../ds/Chip';
import { EmptyState, ErrorState, Skeleton } from '../../ds/States';
import { Badge } from '../../ds/Badge';
import { Icon } from '../../ds/Icon';
import { ConfirmDialog } from '../../ds/Dialog';
import { useKit, kitSet, sel, sumG, catLabel, CATS, SUB_LABEL, packChange, splitChange, toast, type GearItem } from './kitData';
import { EnvBanners, GearGlyph, RoundCheck, Panel } from './local';

export default function GearInventory() {
  const k = useKit();
  const [del, setDel] = useState<GearItem | null>(null);
  const used = useMemo(() => CATS.filter((c) => k.items.some((i) => i.cat === c.id)), [k.items]);
  const shown = k.items.filter((i) => (k.cat === 'all' || i.cat === k.cat) && i.labelFr.toLowerCase().includes(k.q.trim().toLowerCase()));
  const picked = sel(k.items);
  const toggle = (id: string, v: boolean) => { kitSet((d) => { d.items.find((i) => i.id === id)!.selected = v; }); packChange(); splitChange(); };
  return (
    <div className="screen" data-testid="gear-inventory">
      <AppHeader title="Mon inventaire" actions={<IconButton icon="ellipsis" label="Plus d’actions" variant="glass" onClick={() => toast('info', 'Export et tri : à venir dans cette maquette')} />} />
      <div className="screen-scroll">
        <EnvBanners />
        <div className="px4 mt2 row gap2" style={{ alignItems: 'center' }}>
          <div style={{ flex: 1 }}><SearchField value={k.q} onChange={(v) => kitSet((d) => { d.q = v; })} placeholder="Rechercher un matériel" label="Rechercher un matériel" /></div>
          <IconButton icon="scan" label="Scanner un code-barres" variant="glass" onClick={() => go('gear-add-scan')} />
        </div>
        {k.ui === 'loading' ? <div className="px4 mt3 stack gap2" aria-busy="true" aria-label="Chargement de l’inventaire" data-testid="inv-loading">{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={64} r={18} />)}</div> : null}
        {k.ui === 'error' ? <div className="px4 mt3"><ErrorState title="Inventaire illisible" onRetry={() => kitSet((d) => { d.ui = 'ok'; })} testId="inv-error">Les données locales n’ont pas pu être relues. Rien n’a été supprimé.</ErrorState></div> : null}
        {k.ui === 'ok' ? <>
          <div className="mt2"><ChipRow label="Catégories">
            <Chip label="Tout" pressed={k.cat === 'all'} onToggle={() => kitSet((d) => { d.cat = 'all'; })} data-testid="cat-all" />
            {used.map((c) => <Chip key={c.id} label={c.label} pressed={k.cat === c.id} onToggle={() => kitSet((d) => { d.cat = c.id; })} data-testid={`cat-${c.id}`} />)}
          </ChipRow></div>
          <div className="px4 mt2"><Panel pad={12}>
            <div className="row between" style={{ alignItems: 'center' }}>
              <span className="row gap2" style={{ alignItems: 'center' }}><Icon name="circle-check" size={20} /><span className="t-body" data-testid="inv-count">{picked.length} sélectionné{picked.length > 1 ? 's' : ''}</span></span>
              <button type="button" className="t-body" onClick={() => go('pack-weight-analysis')} style={{ background: 'none', border: 0, color: 'inherit', minHeight: 44, display: 'flex', alignItems: 'center', gap: 4 }} aria-label={`Poids total ${kg(sumG(picked))}, ouvrir l’analyse`}>
                Poids total : <b data-testid="inv-total">{kg(sumG(picked))}</b><Icon name="chevron-right" size={18} /></button>
            </div>
            <p className="t-foot c2" style={{ margin: '2px 0 0' }}>Contenu du sac, hors sac lui-même. Le sac se règle dans la configuration.</p>
          </Panel></div>
          {k.items.length === 0 ? <EmptyState icon="backpack" title="Aucun matériel" testId="inv-empty" action={<Button variant="secondary" icon="plus" onClick={() => go("gear-add-scan")}>Ajouter un matériel</Button>}>Ajoutez vos objets un par un : par code-barres ou en saisie manuelle.</EmptyState> :
            shown.length === 0 ? <EmptyState icon="search" title="Aucun résultat" testId="inv-noresult">Aucun matériel ne correspond à « {k.q} ».</EmptyState> : (
              <div className="px4 mt3"><div className="l-group" role="list">
                {shown.map((i, n) => (
                  <div key={i.id} role="listitem" className="row gap2" style={{ alignItems: 'center', padding: '6px 10px 6px 2px', borderTop: n ? '1px solid rgba(255,255,255,0.14)' : 0 }} data-testid={`inv-${i.id}`}>
                    <RoundCheck checked={i.selected} onChange={(v) => toggle(i.id, v)} label={`Inclure ${i.labelFr} dans le kit`} />
                    <button type="button" onClick={() => go('gear-item-detail', { id: i.id })} className="row gap2" style={{ flex: 1, minWidth: 0, background: 'none', border: 0, color: 'inherit', textAlign: 'left', alignItems: 'center', minHeight: 56 }}>
                      <GearGlyph item={i} />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span className="t-body" style={{ display: 'block', overflowWrap: 'anywhere' }}>{i.labelFr}</span>
                        <span className="t-foot c2" style={{ display: 'block' }}>{SUB_LABEL[i.sub] ?? catLabel(i.cat)}{i.wear !== 'ok' ? ' · ' : ''}{i.wear === 'due' ? <Badge tone="warning" icon="wrench">À entretenir</Badge> : i.wear === 'retired' ? <Badge tone="danger" icon="ban">Hors service</Badge> : null}</span>
                      </span>
                      <span className="t-body" style={{ flex: 'none' }}>{kg(i.weightG)}</span>
                    </button>
                    <IconButton icon="trash" label={`Supprimer ${i.labelFr}`} onClick={() => setDel(i)} />
                  </div>
                ))}
              </div></div>
            )}
          <div className="px4 mt3"><button type="button" className="l-card" data-interactive="true" onClick={() => go('pack-configurator')} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 56 }}>
            <Icon name="backpack" size={22} /><span style={{ flex: 1 }}><span className="t-body" style={{ display: 'block' }}>Sac 45 L</span><span className="t-foot c2">Régler la configuration et le chargement</span></span><Icon name="chevron-right" size={18} /></button></div>
          <div className="px4 mt3 row gap2 between" style={{ alignItems: 'center' }}>
            <span className="t-foot c2">Poids sélectionné<br /><b className="t-title3" style={{ color: 'var(--ink)' }}>{kg(sumG(picked))}</b></span>
            <Button icon="plus" onClick={() => go('gear-add-scan')} data-testid="inv-add">Ajouter un matériel</Button>
          </div>
        </> : null}
      </div>
      <ConfirmDialog open={!!del} title={`Supprimer « ${del?.labelFr ?? ''} » ?`} confirmLabel="Supprimer le matériel" destructive onCancel={() => setDel(null)}
        onConfirm={() => { const id = del!.id; kitSet((d) => { d.items = d.items.filter((x) => x.id !== id); delete d.split.assign[id]; d.recent = d.recent.filter((r) => r !== id); }); packChange(); splitChange(); setDel(null); toast('info', 'Matériel supprimé de l’inventaire'); }}>
        Il sera retiré du kit, du sac et de la répartition de groupe. Action définitive sur cet appareil.</ConfirmDialog>
    </div>
  );
}
