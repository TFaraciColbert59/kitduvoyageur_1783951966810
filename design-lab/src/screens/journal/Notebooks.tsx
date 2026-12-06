/** notebooks-list — « Mes carnets » (planche 13.1) : onglets Mes carnets / Partagés, cartes carnet, « Créer un carnet ». */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Segmented } from '../../ds/Segmented';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { Thumb } from '../../ds/Thumb';
import { EmptyState, ErrorState, Skeleton } from '../../ds/States';
import { useJournal, jset, retryMode } from './state';
import { NOTEBOOKS } from './data';
import type { ScreenProps } from '../types';

export default function Notebooks(_: ScreenProps) {
  const j = useJournal(); const s = useDemo();
  const mode = j.mode['notebooks-list'];
  const guest = s.env.session === 'guest', offline = s.env.net === 'offline';
  const all = [...j.created.map((c) => ({ id: c.id, titleFr: c.titleFr, datesFr: 'Dates à définir', photos: 0, kind: 'forest' as const, shared: false, days: 0 })), ...NOTEBOOKS];
  const list = mode === 'empty' ? [] : all.filter((n) => (j.notebookTab === 'shared' ? n.shared : !n.shared));
  const create = () => {
    if (guest) { s.toast({ tone: 'info', textFr: 'Connectez-vous pour créer un carnet.' }); return; }
    jset((d) => { d.created.unshift({ id: `nb-new-${d.created.length + 1}`, titleFr: `Nouveau carnet ${d.created.length + 1}` }); d.notebookTab = 'mine'; delete d.mode['notebooks-list']; });
    s.toast({ tone: 'success', textFr: offline ? 'Carnet créé sur l’appareil — synchronisation au retour du réseau' : 'Carnet créé' });
  };
  return (
    <div className="screen" data-testid="notebooks-list">
      <AppHeader title="Mes carnets" backLabel="Retour" />
      <div className="screen-scroll">
        <div className="jr-stack" style={{ paddingTop: 12 }}>
          <Segmented label="Type de carnets" value={j.notebookTab} onChange={(v) => jset((d) => { d.notebookTab = v; })} options={[{ id: 'mine', label: 'Mes carnets' }, { id: 'shared', label: 'Partagés' }]} />
          {offline ? <Banner tone="warning" title="Hors ligne" icon="wifi-off">Vos carnets restent consultables. Les modifications partiront au retour du réseau.</Banner> : null}
          {guest ? <Banner tone="info" title="Mode invité" icon="lock">Vous pouvez parcourir les carnets partagés. Connectez-vous pour créer ou modifier un carnet.</Banner> : null}
          {mode === 'loading' ? <><Skeleton h={96} r={22} /><Skeleton h={96} r={22} /><Skeleton h={96} r={22} /></> : null}
          {mode === 'error' ? <ErrorState title="Carnets indisponibles" onRetry={() => retryMode('notebooks-list')} testId="notebooks-error">Impossible de charger vos carnets pour le moment. Vos données locales ne sont pas perdues.</ErrorState> : null}
          {!mode || mode === 'empty' ? (list.length === 0 ? (
            <EmptyState icon="book" title={j.notebookTab === 'shared' ? 'Aucun carnet partagé' : 'Aucun carnet'} testId="notebooks-empty"
              action={<Button variant="secondary" icon="plus" onClick={create}>Créer un carnet</Button>}>Un carnet réunit les étapes, photos et récits d’un voyage.</EmptyState>
          ) : list.map((n) => (
            <button key={n.id} type="button" className="jr-nbcard" onClick={() => go('notebook-timeline', [n.id])} aria-label={`${n.titleFr}, ${n.datesFr}, ${n.photos} photos`} data-testid={`nb-${n.id}`}>
              <Thumb seed={n.id} kind={n.kind} w={64} h={72} radius={14} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <h3>{n.titleFr}</h3>
                <span className="jr-meta"><Icon name="calendar" size={16} stroke={1.5} />{n.datesFr}</span>
                <span className="jr-meta"><Icon name="image" size={16} stroke={1.5} />{n.photos} photos</span>
              </span>
              <span className="jr-minimap" aria-hidden><Icon name="route" size={26} stroke={1.5} /></span>
              <Icon name="chevron-right" size={18} className="l-row-chev" />
            </button>
          ))) : null}
          {!mode && list.length > 0 ? <Button variant="secondary" icon="plus" block onClick={create} data-testid="create-notebook">Créer un carnet</Button> : null}
        </div>
      </div>
    </div>
  );
}
