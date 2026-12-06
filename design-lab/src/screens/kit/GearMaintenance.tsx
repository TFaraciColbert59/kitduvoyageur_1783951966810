/** Entretien & consommables (planche 26.4) : calendrier de rappels, niveaux de consommables ; usure saisie par vous (pas de capteur). */
import { useState } from 'react';
import { go, back } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Segmented } from '../../ds/Segmented';
import { IconButton, Button } from '../../ds/Button';
import { Badge } from '../../ds/Badge';
import { Banner } from '../../ds/Banner';
import { EmptyState } from '../../ds/States';
import { Icon } from '../../ds/Icon';
import { useKit, kitSet, TODAY, fmtDate, isOverdue, setWear, toast, catIcon, type GearItem } from './kitData';
import { EnvBanners, Bar, Panel , EvidenceBadge } from './local';

const DOW = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const monthName = (y: number, m: number) => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m, 1)));
const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

export default function GearMaintenance() {
  const k = useKit();
  const [ym, setYm] = useState<[number, number]>([2026, 6]);
  const tracked = k.items.filter((i) => i.trackWear && i.nextMaint && i.wear !== 'retired').sort((a, b) => a.nextMaint!.localeCompare(b.nextMaint!));
  const cons = k.items.filter((i) => i.consumable);
  const first = (new Date(Date.UTC(ym[0], ym[1], 1)).getUTCDay() + 6) % 7;
  const nDays = new Date(Date.UTC(ym[0], ym[1] + 1, 0)).getUTCDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: nDays }, (_, i) => i + 1)];
  const dueOn = (d: string) => tracked.filter((i) => i.nextMaint === d);
  const list = k.selDay ? tracked.filter((i) => i.nextMaint === k.selDay) : tracked;
  const move = (n: number) => setYm(([y, m]) => { const t = new Date(Date.UTC(y, m + n, 1)); return [t.getUTCFullYear(), t.getUTCMonth()]; });
  const qty = (i: GearItem, delta: number) => {
    const c = i.consumable!; const n = c.qty + delta;
    if (n < 0) { toast('warning', 'Il n’en reste déjà plus : rien n’a été retiré.'); return; }
    if (n > c.max) { toast('warning', `Stock plein (${c.max}) : rien n’a été ajouté.`); return; }
    kitSet((d) => { d.items.find((x) => x.id === i.id)!.consumable!.qty = n; });
  };
  return (
    <div className="screen" data-testid="gear-maintenance-consumables">
      <AppHeader title="Entretien & consommables" onBack={() => back('gear-inventory')} />
      <div className="screen-scroll">
        <EnvBanners />
        <p className="t-sub c2 px4" style={{ margin: '4px 0 8px' }}>Suivi, rappels et niveaux</p>
        <div className="px4"><Segmented<'calendar' | 'consumables'> label="Vue" value={k.mtab} options={[{ id: 'calendar', label: 'Calendrier' }, { id: 'consumables', label: 'Consommables' }]} onChange={(v) => kitSet((d) => { d.mtab = v; })} /></div>

        {k.mtab === 'calendar' ? <>
          <div className="px4 mt3"><Panel pad={10} testId="cal">
            <div className="row between" style={{ alignItems: 'center' }}>
              <IconButton icon="chevron-left" label="Mois précédent" onClick={() => move(-1)} />
              <b className="t-headline" style={{ textTransform: 'capitalize' }} aria-live="polite" data-testid="cal-title">{monthName(ym[0], ym[1])}</b>
              <IconButton icon="chevron-right" label="Mois suivant" onClick={() => move(1)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', rowGap: 2 }}>
              {DOW.map((d) => <span key={d} className="t-cap c2">{d}</span>)}
              {cells.map((d, n) => { if (!d) return <span key={n} />; const s = iso(ym[0], ym[1], d); const due = dueOn(s); const today = s === TODAY; const on = k.selDay === s;
                return <button key={n} type="button" onClick={() => kitSet((x) => { x.selDay = on ? null : s; })} aria-pressed={on} data-testid={`day-${s}`} aria-label={`${d} ${monthName(ym[0], ym[1])}${today ? ', aujourd’hui' : ''}${due.length ? `, ${due.length} rappel${due.length > 1 ? 's' : ''} d’entretien` : ''}`}
                  style={{ minHeight: 44, border: on ? '1.5px solid var(--theme-forest-accent)' : 0, borderRadius: 22, background: today ? 'var(--theme-forest-accent)' : 'transparent', color: today ? 'var(--theme-forest-deep, #17402C)' : 'var(--ink)', position: 'relative', fontWeight: today ? 700 : 400 }}>
                  {d}{due.length ? <span aria-hidden style={{ position: 'absolute', bottom: 5, left: '50%', width: 6, height: 6, marginLeft: -3, borderRadius: 3, background: today ? 'var(--theme-forest-deep, #17402C)' : 'var(--theme-forest-accent)' }} /> : null}</button>; })}
            </div>
            <p className="t-foot c2" style={{ margin: '6px 4px 0' }}>Aujourd’hui = {fmtDate(TODAY)} (date de la démo). Point = entretien prévu.</p>
          </Panel></div>
          <div className="px4 mt3 row between" style={{ alignItems: 'center' }}><b className="t-headline">Rappels d’entretien</b>{k.selDay ? <Button size="sm" variant="plain" onClick={() => kitSet((d) => { d.selDay = null; })}>Tout voir</Button> : null}</div>
          {tracked.length === 0 ? <EmptyState icon="wrench" title="Aucun suivi d’usure" testId="maint-empty">Aucun objet n’a de rappel d’entretien. Ouvrez une fiche matériel pour en suivre l’usure.</EmptyState> :
            list.length === 0 ? <p className="t-sub c2 px4">Aucun entretien prévu ce jour-là.</p> :
            <div className="px4 mt2"><div className="l-group" role="list">{list.map((i, n) => (
              <div key={i.id} role="listitem" className="row gap2" style={{ alignItems: 'center', padding: '8px 12px', minHeight: 64, borderTop: n ? '1px solid rgba(255,255,255,0.14)' : 0 }} data-testid={`rem-${i.id}`}>
                <button type="button" onClick={() => go('gear-item-detail', { id: i.id })} className="row gap2" style={{ flex: 1, minWidth: 0, background: 'none', border: 0, color: 'inherit', textAlign: 'left', alignItems: 'center', minHeight: 48 }}>
                  <Icon name={catIcon(i.cat)} size={22} /><span style={{ flex: 1, minWidth: 0 }}><span className="t-body" style={{ display: 'block', overflowWrap: 'anywhere' }}>{i.labelFr}</span><span className="t-foot c2">{i.maintFr}</span></span>
                  <Badge tone={isOverdue(i) ? 'warning' : 'neutral'} icon={isOverdue(i) ? 'clock' : undefined}>{isOverdue(i) ? 'En retard · ' : ''}{fmtDate(i.nextMaint!)}</Badge></button>
                <Button size="sm" variant="secondary" onClick={() => setWear(i.id, 'SERVICE')} data-testid={`done-${i.id}`}>Fait</Button>
              </div>))}</div>
              <p className="t-foot c2" style={{ margin: '6px 4px 0' }}>Intervalles saisis par vous <EvidenceBadge kind="observed" detail="aucun capteur d’usure" />.</p></div>}
        </> : <div className="px4 mt3">
          <b className="t-headline">Consommables</b>
          {cons.length === 0 ? <EmptyState icon="package" title="Aucun consommable suivi" testId="cons-empty">Gaz, pastilles, pansements : ajoutez-les pour être prévenu avant la rupture.</EmptyState> :
            <div className="l-group mt2" role="list">{cons.map((i, n) => { const c = i.consumable!; const low = c.qty <= c.lowAt; const zero = c.qty === 0;
              return (
                <div key={i.id} role="listitem" style={{ padding: '10px 12px', borderTop: n ? '1px solid rgba(255,255,255,0.14)' : 0 }} data-testid={`cons-${i.id}`}>
                  <div className="row between gap2" style={{ alignItems: 'center' }}>
                    <span style={{ minWidth: 0 }}><span className="t-body" style={{ display: 'block', overflowWrap: 'anywhere' }}>{i.labelFr}</span><span className="t-foot c2" data-testid={`qty-${i.id}`}>{c.qty} restante{c.qty > 1 ? 's' : ''} sur {c.max}</span></span>
                    <span className="row gap1" style={{ alignItems: 'center' }}>
                      <IconButton icon="minus" label={`Utiliser 1 ${c.unitFr} : ${i.labelFr}`} variant="glass" onClick={() => qty(i, -1)} data-testid={`minus-${i.id}`} />
                      <IconButton icon="plus" label={`Ajouter 1 ${c.unitFr} : ${i.labelFr}`} variant="glass" onClick={() => qty(i, 1)} data-testid={`plus-${i.id}`} />
                    </span>
                  </div>
                  <div className="mt2"><Bar pct={(c.qty / c.max) * 100} tone={zero ? 'danger' : low ? 'warn' : 'accent'} label={`Niveau ${i.labelFr}`} /></div>
                  {low ? <div className="mt2"><Badge tone={zero ? 'danger' : 'warning'} icon="triangle-alert">{zero ? 'Épuisé : à racheter avant le départ' : 'Stock bas : à racheter'}</Badge></div> : null}
                </div>); })}</div>}
          {cons.some((i) => i.selected && i.consumable!.qty === 0) ? <div className="mt3"><Banner tone="danger" title="Consommable épuisé" testId="cons-zero">Un objet sélectionné dans votre kit est épuisé. Réapprovisionnez-le avant la sortie.</Banner></div> : null}
        </div>}
      </div>
    </div>
  );
}
