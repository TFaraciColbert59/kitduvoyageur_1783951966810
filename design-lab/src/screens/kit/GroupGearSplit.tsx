/** Matériel collectif (planche 07.4) : répartition entre les 5 participants. Un objet non attribué = conflit, validation refusée. */
import { go, back } from '../../core/router';
import { transition } from '../../core/transition';
import { kg } from '../../core/format';
import { PEOPLE } from '../../data/people';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Segmented } from '../../ds/Segmented';
import { Avatar } from '../../ds/Identity';
import { Banner } from '../../ds/Banner';
import { Badge } from '../../ds/Badge';
import { EmptyState } from '../../ds/States';
import { Icon } from '../../ds/Icon';
import { Checkbox } from '../../ds/Form';
import { useState } from 'react';
import { useKit, kitSet, splitItems, unassigned, carried, balance, splitChange, packChange, toast, PARTICIPANTS, SPLIT, ME, catLabel } from './kitData';
import { EnvBanners, Panel, GearGlyph , EvidenceBadge } from './local';

export default function GroupGearSplit() {
  const k = useKit();
  const [tab, setTab] = useState<'split' | 'shared'>('split');
  const items = splitItems(k);
  const missing = unassigned(k);
  const loads = PARTICIPANTS.map((p) => carried(k, p));
  const total = loads.reduce((a, b) => a + b, 0);
  const avg = total / PARTICIPANTS.length;
  const assign = (id: string, pid: string | null) => { kitSet((d) => { d.split.assign[id] = pid; }); splitChange(); };
  const doBalance = () => {
    if (!missing.length) { toast('info', 'Tout est déjà attribué : rien à équilibrer.'); return; }
    const a = balance(k); kitSet((d) => { d.split.assign = a; }); splitChange(); toast('success', `${missing.length} objet${missing.length > 1 ? 's' : ''} attribué${missing.length > 1 ? 's' : ''} aux participants les moins chargés`);
  };
  const validate = () => {
    if (missing.length) { toast('warning', `Répartition refusée : ${missing.length} objet${missing.length > 1 ? 's' : ''} sans porteur.`); return; }
    const n = transition(SPLIT, k.split.state, 'VALIDATE', 'répartition'); if (!n) return;
    kitSet((d) => { d.split.state = n; }); toast('success', 'Répartition validée');
  };
  return (
    <div className="screen" data-testid="group-gear-split">
      <AppHeader title="Matériel collectif" onBack={() => back('gear-inventory')} />
      <div className="screen-scroll">
        <EnvBanners offlineText="Les attributions sont enregistrées sur cet appareil. Les autres participants ne les verront qu’au retour du réseau." />
        <div className="px4 mt2"><Panel pad={10}><div className="row gap2" style={{ alignItems: 'center' }}><Icon name="mountain" size={20} /><span className="t-sub" style={{ flex: 1 }}>Les Alpes en refuge · 12–14 juillet · 5 participants</span></div></Panel></div>
        <div className="px4 mt2"><Segmented<'split' | 'shared'> label="Vue" value={tab} options={[{ id: 'split', label: 'Répartition' }, { id: 'shared', label: 'Matériel partagé' }]} onChange={setTab} /></div>

        {tab === 'split' ? <>
          <div className="px4 mt3 row between"><b className="t-headline">Participants</b><span className="t-foot c2">Poids porté (estimé)</span></div>
          <div className="px4 mt2"><div className="l-group" role="list">{PARTICIPANTS.map((p, n) => (
            <div key={p} role="listitem" className="row gap3" style={{ alignItems: 'center', padding: '8px 14px', minHeight: 56, borderTop: n ? '1px solid rgba(255,255,255,0.14)' : 0 }} data-testid={`part-${p}`}>
              <Avatar id={p} size={40} /><span className="t-body" style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{PEOPLE[p].nameFr.split(' ')[0]}{p === ME ? ' (vous)' : ''}</span>
              <span className="t-body" data-testid={`load-${p}`}>{kg(loads[n])}</span>
            </div>))}</div>
            <p className="t-foot c2" style={{ margin: '6px 4px 0' }}>Le matériel personnel des autres participants est une <EvidenceBadge kind="unconfirmed" detail="déclaré, non vérifié" />. Le vôtre est calculé depuis votre inventaire.</p></div>
          <div className="px4 mt2"><Panel pad={12}><div className="row between" style={{ alignItems: 'center' }}><span><span className="t-body" style={{ display: 'block' }}>Poids total du groupe</span><span className="t-foot c2">Moyenne par personne</span></span><span style={{ textAlign: 'right' }}><b className="t-title3" data-testid="split-total">{kg(total)}</b><br /><span className="t-foot c2">{kg(avg)}</span></span></div></Panel></div>

          <div className="px4 mt3"><b className="t-headline">Répartition du matériel collectif</b></div>
          {missing.length ? <div className="px4 mt2"><Banner tone="warning" title={`${missing.length} objet${missing.length > 1 ? 's' : ''} sans porteur`} testId="split-conflict">{missing.map((i) => i.labelFr).join(', ')}. Attribuez-les ou équilibrez automatiquement avant de valider.</Banner></div> : null}
          {items.length === 0 ? <EmptyState icon="users" title="Aucun matériel partagé" testId="split-empty">Marquez des objets comme « partagés » dans l’onglet Matériel partagé pour les répartir.</EmptyState> :
            <div className="px4 mt2"><div className="l-group" role="list">{items.map((i, n) => (
              <div key={i.id} role="listitem" className="row gap2" style={{ alignItems: 'center', padding: '8px 12px', minHeight: 60, borderTop: n ? '1px solid rgba(255,255,255,0.14)' : 0 }} data-testid={`split-${i.id}`}>
                <GearGlyph item={i} size={40} />
                <span style={{ flex: 1, minWidth: 0 }}><span className="t-body" style={{ display: 'block', overflowWrap: 'anywhere' }}>{i.labelFr}</span><span className="t-foot c2">{kg(i.weightG)}</span></span>
                <select aria-label={`Porteur de ${i.labelFr}`} className="l-input" style={{ width: 128, minHeight: 44, padding: '0 10px' }} value={k.split.assign[i.id] ?? ''} onChange={(e) => assign(i.id, e.target.value || null)} data-testid={`assign-${i.id}`}>
                  <option value="">Non attribué</option>{PARTICIPANTS.map((p) => <option key={p} value={p}>{PEOPLE[p].nameFr.split(' ')[0]}</option>)}
                </select>
              </div>))}</div></div>}
          <div className="px4 mt3 row gap2"><Button block variant="secondary" icon="scale" onClick={doBalance} data-testid="split-balance">Équilibrer les charges</Button></div>
          <div className="px4 mt2"><Button block variant="primary" icon={k.split.state === 'validated' ? 'circle-check' : 'check'} onClick={validate} disabled={k.split.state === 'validated'} data-testid="split-validate">{k.split.state === 'validated' ? 'Répartition validée' : 'Valider la répartition'}</Button></div>
          {k.split.state === 'validated' ? <p className="t-foot c2 px4" style={{ margin: '6px 0 0' }} aria-live="polite">Toute modification repassera la répartition en brouillon.</p> : null}
        </> : <div className="px4 mt3 stack gap2">
          <p className="t-sub c2" style={{ margin: 0 }}>Cochez ce qui se partage dans le groupe (tente, réchaud, trousse…). Seuls les objets sélectionnés dans votre inventaire sont listés.</p>
          <div className="l-group" style={{ padding: '4px 8px' }}>{k.items.filter((i) => i.selected).map((i) => (
            <div key={i.id} style={{ minHeight: 48, display: 'flex', alignItems: 'center' }}><Checkbox checked={i.shared} label={`${i.labelFr} · ${catLabel(i.cat)} · ${kg(i.weightG)}`} onChange={(v) => { kitSet((d) => { d.items.find((x) => x.id === i.id)!.shared = v; if (!v) delete d.split.assign[i.id]; }); splitChange(); packChange(); }} /></div>))}</div>
          <Badge tone="info" icon="info">{items.length} objet{items.length > 1 ? 's' : ''} partagé{items.length > 1 ? 's' : ''}</Badge>
          <Button block variant="secondary" onClick={() => go('gear-inventory')}>Retour à l’inventaire</Button>
        </div>}
      </div>
    </div>
  );
}
