/** explored-regions — « Mes régions explorées » (planche 34.1). Une région est « Explorée » à partir de 8 randonnées enregistrées (critère affiché) ; schéma non à l'échelle. */
import { useDemo } from '../../core/store';
import { AppHeader } from '../../ds/Header';
import { Segmented } from '../../ds/Segmented';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { Section, Row } from '../../ds/List';
import { KpiRow } from '../../ds/Data';
import { EvidenceBadge } from '../../ds/Badge';
import { EmptyState, ErrorState, Skeleton } from '../../ds/States';
import { useJournal, jset, retryMode } from './state';
import { REGIONS } from './data';
import { km, num } from '../../core/format';
import type { ScreenProps } from '../types';

const POS: Record<string, [number, number]> = { 'r-alpes-nord': [50, 22], 'r-vanoise': [66, 44], 'r-beaufortain': [38, 40], 'r-chartreuse': [24, 64], 'r-aravis': [54, 58], 'r-ecrins': [72, 76] };
export default function Regions(_: ScreenProps) {
  const j = useJournal(); const s = useDemo();
  const mode = j.mode['explored-regions'];
  const list = mode === 'empty' ? [] : REGIONS.filter((r) => r.hikes > 0);
  const sel = REGIONS.find((r) => r.id === j.regionSel) ?? REGIONS[0];
  const explored = list.filter((r) => r.explored).length;
  const hikes = list.reduce((a, r) => a + r.hikes, 0), dist = list.reduce((a, r) => a + r.km, 0);
  return (
    <div className="screen" data-testid="explored-regions">
      <AppHeader title="Mes régions explorées" />
      <div className="screen-scroll">
        <div className="jr-stack" style={{ paddingTop: 10 }}>
          {s.env.net === 'offline' ? <Banner tone="warning" icon="wifi-off" title="Hors ligne">Statistiques calculées sur l’appareil.</Banner> : null}
          {mode === 'loading' ? <><Skeleton h={80} r={22} /><Skeleton h={300} r={22} /></> : null}
          {mode === 'error' ? <ErrorState title="Statistiques indisponibles" onRetry={() => retryMode('explored-regions')} testId="regions-error">Impossible de calculer vos régions pour l’instant.</ErrorState> : null}
          {mode !== 'loading' && mode !== 'error' ? (
            list.length === 0 ? <EmptyState icon="map" title="Aucune région explorée" testId="regions-empty">Terminez une randonnée pour colorier votre première région.</EmptyState> : (
              <>
                <div className="jr-glass" style={{ padding: 12 }}><KpiRow items={[{ value: String(explored), label: 'régions explorées' }, { value: String(hikes), label: 'randonnées' }, { value: km(dist).replace(' km', ''), label: 'km' }]} /></div>
                <p className="t-foot c2" style={{ margin: '0 6px' }}>« Explorée » = au moins 8 randonnées enregistrées dans la région. <EvidenceBadge kind="observed" detail="d’après vos sorties" /></p>
                <Segmented label="Vue" value={j.regionsTab} onChange={(v) => jset((d) => { d.regionsTab = v; })} options={[{ id: 'map', label: 'Carte' }, { id: 'list', label: 'Liste' }, { id: 'progress', label: 'Progression' }]} />
                {j.regionsTab === 'map' ? (
                  <div className="jr-glass" style={{ position: 'relative', height: 300, overflow: 'hidden' }} role="group" aria-label="Schéma des massifs, non à l’échelle">
                    <div className="jr-regions">{list.map((r) => { const [x, y] = POS[r.id]; return <button key={r.id} type="button" className="jr-region" style={{ left: `${x}%`, top: `${y}%` }} data-explored={r.explored} aria-pressed={sel.id === r.id} onClick={() => jset((d) => { d.regionSel = r.id; })} data-testid={`reg-${r.id}`}>{r.explored ? <Icon name="circle-check" size={16} /> : <Icon name="hourglass" size={16} />}{r.nameFr}</button>; })}</div>
                    <span className="t-foot c2" style={{ position: 'absolute', left: 12, bottom: 8 }}>Schéma non à l’échelle</span>
                  </div>
                ) : null}
                {j.regionsTab === 'list' ? <Section>{list.map((r) => <Row key={r.id} icon={r.explored ? 'circle-check' : 'hourglass'} title={r.nameFr} sub={`${r.hikes} randonnées · ${km(r.km)}`} value={r.explored ? 'Explorée' : 'En cours'} onClick={() => jset((d) => { d.regionSel = r.id; d.regionsTab = 'map'; })} />)}</Section> : null}
                {j.regionsTab === 'progress' ? <Section>{list.map((r) => <div key={r.id} style={{ padding: '10px 16px' }}><div className="row between"><span>{r.nameFr}</span><span className="t-sub c2">{Math.min(r.hikes, 8)} / 8 randonnées</span></div><div className="jr-progbar mt2" role="progressbar" aria-label={`Progression ${r.nameFr}`} aria-valuenow={Math.min(r.hikes, 8)} aria-valuemin={0} aria-valuemax={8}><i style={{ width: `${(Math.min(r.hikes, 8) / 8) * 100}%` }} /></div></div>)}</Section> : null}
                {j.regionsTab === 'map' ? (
                  <div className="jr-glass" style={{ padding: 12 }} role="status" data-testid="region-banner">
                    <div className="row between"><span className="t-headline">{sel.nameFr}</span><span className="row gap2 t-sub">{sel.explored ? <><Icon name="circle-check" size={16} />Explorée</> : <><Icon name="hourglass" size={16} />En cours ({sel.hikes}/8)</>}</span></div>
                    <p className="t-sub c2" style={{ margin: '4px 0 0' }}>{sel.hikes} randonnées · {num(sel.km)} km</p>
                  </div>
                ) : null}
              </>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
