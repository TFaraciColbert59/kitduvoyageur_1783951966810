/** performances — « Mes performances » (planche 06.4). Totaux calculés sur les semaines affichées ; import GPX/FIT simulé (dépendance sélecteur de fichiers + analyse, à vérifier). */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Segmented } from '../../ds/Segmented';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { Thumb } from '../../ds/Thumb';
import { Section, Row } from '../../ds/List';
import { EvidenceBadge } from '../../ds/Badge';
import { EmptyState, ErrorState, Skeleton } from '../../ds/States';
import { useJournal, jset, retryMode } from './state';
import { Bars } from './local';
import { km, dplus, num } from '../../core/format';
import type { ScreenProps } from '../types';

const WEEKS = [
  { l: 'S44', km: 10, n: 1, d: 600 }, { l: 'S45', km: 22, n: 2, d: 1200 }, { l: 'S46', km: 16, n: 2, d: 900 }, { l: 'S47', km: 24, n: 2, d: 1300 }, { l: 'S48', km: 12, n: 1, d: 500 }, { l: 'S49', km: 20, n: 2, d: 1000 },
  { l: 'S50', km: 14, n: 1, d: 900 }, { l: 'S51', km: 19, n: 2, d: 1100 }, { l: 'S52', km: 26, n: 2, d: 1500 }, { l: 'S1', km: 31, n: 2, d: 1700 }, { l: 'S2', km: 48, n: 3, d: 1800 }, { l: 'S3', km: 40, n: 2, d: 1240 },
];
const ACTS = [
  { id: 'a1', t: 'Lac du Lauzon', sub: 'Randonnée', km: 12.8, d: 720, when: 'Il y a 2 j', kind: 'lake' as const },
  { id: 'a2', t: 'Plateau des Glières', sub: 'Vélo', km: 46.1, d: 980, when: 'Il y a 5 j', kind: 'mountain' as const },
  { id: 'a3', t: 'Col de la Vanoise', sub: 'Randonnée', km: 15.6, d: 1580, when: 'Il y a 9 j', kind: 'snow' as const },
];
export default function Performances(_: ScreenProps) {
  const j = useJournal(); const s = useDemo();
  const mode = j.mode['performances'];
  const offline = s.env.net === 'offline';
  const range = j.perfRange;
  const w = WEEKS.slice(-range);
  const extra = j.imported ? { km: 8.4, n: 1, d: 310 } : { km: 0, n: 0, d: 0 };
  const tot = { km: w.reduce((a, x) => a + x.km, 0) + extra.km, n: w.reduce((a, x) => a + x.n, 0) + extra.n, d: w.reduce((a, x) => a + x.d, 0) + extra.d };
  const acts = j.imported ? [{ id: 'a0', t: 'Boucle du Lac Bleu', sub: 'Randonnée · import GPX', km: 8.4, d: 310, when: 'Importé', kind: 'forest' as const }, ...ACTS] : ACTS;
  const importGpx = () => {
    if (j.imported) { s.toast({ tone: 'info', textFr: 'Ce fichier de démonstration est déjà importé.' }); return; }
    jset((d) => { d.gpx = 'importing'; });
    setTimeout(() => { jset((d) => { d.gpx = 'done'; d.imported = true; }); s.toast({ tone: 'success', textFr: 'Fichier GPX de démonstration importé (simulé) : 1 sortie ajoutée.' }); }, 900);
  };
  const watch = s.devices.watch === 'connected';
  return (
    <div className="screen" data-testid="performances">
      <AppHeader title="Mes performances" />
      <div className="screen-scroll">
        <div className="jr-stack" style={{ paddingTop: 10 }}>
          <Segmented label="Vue" value={j.perfTab} onChange={(v) => jset((d) => { d.perfTab = v; })} options={[{ id: 'overview', label: 'Ensemble' }, { id: 'history', label: 'Historique' }, { id: 'records', label: 'Records' }]} />
          {offline ? <Banner tone="warning" icon="wifi-off" title="Hors ligne">Données locales. La synchronisation de la montre attend le retour du réseau.</Banner> : null}
          {j.gpx === 'error' ? <Banner tone="danger" icon="circle-alert" title="Import impossible" testId="gpx-error">Le fichier n’a pas pu être lu.</Banner> : null}
          {mode === 'loading' ? <><Skeleton h={260} r={22} /><Skeleton h={120} r={22} /></> : null}
          {mode === 'error' ? <ErrorState title="Performances indisponibles" onRetry={() => retryMode('performances')} testId="perf-error">Vos sorties enregistrées ne sont pas perdues.</ErrorState> : null}
          {mode === 'empty' ? <EmptyState icon="activity" title="Aucune sortie enregistrée" testId="perf-empty" action={<Button variant="secondary" icon="upload" onClick={importGpx}>Importer GPX/FIT</Button>}>Vos distances, dénivelés et records apparaîtront après votre première sortie.</EmptyState> : null}
          {!mode ? (
            <>
              {j.perfTab === 'overview' ? (
                <div className="jr-glass" style={{ padding: 14 }}>
                  <div className="row between"><span className="row gap2 t-headline"><Icon name="gauge" size={20} />Distances</span>
                    <button type="button" className="jr-pill" onClick={() => jset((d) => { d.perfRange = range === 6 ? 12 : range === 12 ? 4 : 6; })} aria-label={`Période : ${range} dernières semaines. Changer`} data-testid="range" style={{ minHeight: 44 }}>{range} dernières semaines <Icon name="chevron-down" size={14} /></button></div>
                  <Bars values={w.map((x) => x.km)} labels={w.map((x) => x.l)} unit="km" label={`Distance hebdomadaire sur ${range} semaines`} />
                  <div className="jr-kpis" aria-live="polite"><div><b data-testid="tot-km">{num(tot.km)} km</b><span>Total</span></div><div><b data-testid="tot-n">{tot.n} sorties</b><span>Activités</span></div><div><b>{dplus(tot.d)}</b><span>Dénivelé</span></div></div>
                </div>
              ) : null}
              {j.perfTab !== 'records' ? (
                <Section title="Dernières activités" footer={j.perfTab === 'history' ? undefined : undefined}>
                  {(j.perfTab === 'history' ? acts : acts.slice(0, 2)).map((a) => <Row key={a.id} title={a.t} sub={`${a.sub} · ${km(a.km)} · ${dplus(a.d)}`} value={a.when} onClick={() => go('activity-finished')} icon={undefined} trailing={<Thumb seed={a.id} kind={a.kind} w={44} h={44} radius={10} />} />)}
                </Section>
              ) : (
                <Section title="Mes records" footer="Calculés sur les sorties enregistrées dans LKDV.">
                  <Row icon="hiker" title="Plus longue sortie" value="46,1 km" /><Row icon="mountain" title="Plus grand dénivelé" value="+1 580 m" /><Row icon="timer" title="Plus longue durée" value="6 h 12" />
                </Section>
              )}
              <div className="row gap2 wrap"><EvidenceBadge kind="observed" detail="d’après vos sorties" /></div>
              <div className="row gap2">
                <Button variant="secondary" icon="upload" block busy={j.gpx === 'importing'} onClick={importGpx} data-testid="import-gpx">{j.imported ? 'GPX importé (simulé)' : 'Importer GPX/FIT'}</Button>
                <div className="jr-glass" style={{ flex: 1, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }} data-testid="watch"><Icon name="watch" size={22} /><span><span className="t-sub" style={{ display: 'block' }}>Montre connectée</span><span className="t-foot c2" style={{ display: 'block' }}>{watch ? 'Active (démo)' : 'Non connectée'}</span></span></div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
