/** Mon matériel (planche 26.1) : fiche d'un objet, état, caractéristiques, entretien & suivi. */
import { useState } from 'react';
import { go, back } from '../../core/router';
import { kg } from '../../core/format';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Section, Row } from '../../ds/List';
import { Badge } from '../../ds/Badge';
import { Banner } from '../../ds/Banner';
import { EmptyState } from '../../ds/States';
import { Segmented } from '../../ds/Segmented';
import { ConfirmDialog } from '../../ds/Dialog';
import type { ScreenProps } from '../types';
import { useKit, kitSet, catLabel, SUB_LABEL, setWear, fmtDateLong, isOverdue, packChange, splitChange, toast, type Wear } from './kitData';
import { EnvBanners, GearGlyph, Panel , EvidenceBadge } from './local';

const WEAR_FR: Record<Wear, string> = { ok: 'En bon état', due: 'À entretenir', retired: 'Hors service' };

export default function GearItemDetail({ route }: ScreenProps) {
  const k = useKit();
  const id = route.query.id ?? route.params[0] ?? k.focusId;
  const item = k.items.find((i) => i.id === id);
  const [confirm, setConfirm] = useState<'retire' | null>(null);
  if (!item) return (
    <div className="screen" data-testid="gear-item-detail"><AppHeader title="Mon matériel" onBack={() => back('gear-inventory')} />
      <div className="screen-scroll"><EmptyState icon="package" title="Matériel introuvable" testId="item-missing" action={<Button variant="secondary" onClick={() => go('gear-inventory')}>Voir mon inventaire</Button>}>Cet objet a été supprimé ou n’existe pas dans votre inventaire.</EmptyState></div></div>
  );
  const overdue = isOverdue(item) && item.wear !== 'retired';
  const retired = item.wear === 'retired';
  return (
    <div className="screen" data-testid="gear-item-detail">
      <AppHeader title="Mon matériel" onBack={() => back('gear-inventory')} />
      <div className="screen-scroll">
        <EnvBanners />
        <div className="px4 mt2"><Panel>
          <div className="row gap3" style={{ alignItems: 'center' }}>
            <GearGlyph item={item} size={72} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 className="t-title2" style={{ margin: 0, overflowWrap: 'anywhere' }}>{item.labelFr}</h1>
              <p className="t-foot c2" style={{ margin: '4px 0 0' }}>{catLabel(item.cat)} · {SUB_LABEL[item.sub] ?? 'Divers'}</p>
              <div className="mt2" data-testid="item-wear"><Badge tone={item.wear === 'ok' ? 'success' : item.wear === 'due' ? 'warning' : 'danger'} icon={item.wear === 'ok' ? 'circle-check' : item.wear === 'due' ? 'wrench' : 'ban'}>{WEAR_FR[item.wear]}</Badge></div>
            </div>
          </div>
          <div className="mt3"><Segmented<Wear> label="État du matériel" value={item.wear} options={[{ id: 'ok', label: 'Bon état' }, { id: 'due', label: 'À entretenir' }, { id: 'retired', label: 'Hors service' }]}
            onChange={(w) => { if (w === item.wear) return; if (w === 'retired') { setConfirm('retire'); return; } setWear(item.id, w === 'due' ? 'FLAG' : item.wear === 'retired' ? 'RESTORE' : 'SERVICE'); }} /></div>
        </Panel></div>
        {overdue ? <div className="px4 mt2"><Banner tone="warning" title="Entretien en retard" testId="item-overdue">Prévu le {fmtDateLong(item.nextMaint!)}. Marquez-le comme fait une fois réalisé.</Banner></div> : null}
        {retired ? <div className="px4 mt2"><Banner tone="danger" title="Hors service" testId="item-retired">Cet objet est retiré du kit et des calculs de poids. Remettez-le en service pour l’y remettre.</Banner></div> : null}
        <Section title="Caractéristiques">
          <Row icon="scale" title="Poids" value={kg(item.weightG)} />
          <Row icon="package" title="Volume estimé" value={`${item.volL.toLocaleString('fr-FR')} L`} />
          <Row icon="layers" title="Partage" value={item.shared ? 'Matériel collectif' : 'Personnel'} />
          <Row icon="info" title="Origine de la fiche" value={<EvidenceBadge kind="observed" detail={item.sourceFr} />} />
        </Section>
        <Section title="Entretien & suivi" footer={item.trackWear ? undefined : 'Cet objet n’a pas de suivi d’usure. Les consommables se suivent dans « Entretien & consommables ».'}>
          {item.trackWear ? <>
            <Row icon="wrench" title="Entretien" value={item.maintFr ?? '—'} />
            <Row icon="calendar" title="Dernier entretien" value={item.lastMaint ? fmtDateLong(item.lastMaint) : 'Jamais'} />
            <Row icon="calendar-days" title="Prochain entretien" value={item.nextMaint ? fmtDateLong(item.nextMaint) : '—'} testId="item-next" />
          </> : <Row icon="info" title="Suivi d’usure" value="Non suivi" onClick={() => go('gear-maintenance-consumables')} />}
        </Section>
        <div className="px4 mt3 row gap2">
          <Button block variant="primary" icon="check" disabled={!item.trackWear} onClick={() => setWear(item.id, 'SERVICE')} data-testid="item-mark">Marquer entretenu</Button>
        </div>
        <div className="px4 mt2 row gap2">
          <Button block variant="secondary" icon="history" onClick={() => kitSet((d) => { d.histOpen = d.histOpen === item.id ? null : item.id; })} data-testid="item-history">Historique</Button>
          <Button block variant="tertiary" icon="trash" onClick={() => { kitSet((d) => { d.items = d.items.filter((x) => x.id !== item.id); delete d.split.assign[item.id]; }); packChange(); splitChange(); toast('info', 'Matériel supprimé'); back('gear-inventory'); }}>Supprimer</Button>
        </div>
        {k.histOpen === item.id ? <Section title="Historique d’entretien">
          {item.history.length ? item.history.map((h, n) => <Row key={n} icon="history" title={h.labelFr} value={fmtDateLong(h.date)} />) : <Row icon="info" title="Aucun entretien enregistré" />}
        </Section> : null}
      </div>
      <ConfirmDialog open={confirm === 'retire'} title={`Mettre « ${item.labelFr} » hors service ?`} confirmLabel="Mettre hors service" destructive onCancel={() => setConfirm(null)}
        onConfirm={() => { setConfirm(null); setWear(item.id, 'RETIRE'); packChange(); splitChange(); }}>Il sera retiré du kit, du sac et de la répartition. Vous pourrez le remettre en service.</ConfirmDialog>
    </div>
  );
}
