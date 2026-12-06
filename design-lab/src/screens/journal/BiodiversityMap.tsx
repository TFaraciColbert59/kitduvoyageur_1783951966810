/** biodiversity-map — « Biodiversité près de moi » (planche 33.1) sur LabMap : pins espèces, onglets Carte/Liste/Collections, feuille « espèces observées ». */
import { useMemo, useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { LabMap, MapAttribution } from '../../map/LabMap';
import type { DemoPoi } from '../../map/demoGeo';
import { Brand } from '../../ds/Header';
import { IconButton } from '../../ds/Button';
import { Segmented } from '../../ds/Segmented';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { Section, Row } from '../../ds/List';
import { Sheet } from '../../ds/Sheet';
import { PermissionPrimer } from '../../ds/PermissionPrimer';
import { EmptyState, ErrorState } from '../../ds/States';
import { useJournal, jset, retryMode } from './state';
import { SPECIES } from './data';
import { SpeciesThumb, useMapSrc } from './local';
import type { ScreenProps } from '../types';

const ANNECY: [number, number] = [6.129, 45.899];
const PINS: { sp: string; d: [number, number]; icon: string }[] = [
  { sp: 'sp-mesange', d: [0.012, 0.016], icon: 'bird' }, { sp: 'sp-orchis', d: [-0.024, 0.004], icon: 'leaf' }, { sp: 'sp-renard', d: [0.03, -0.006], icon: 'dog' },
  { sp: 'sp-chamois', d: [-0.012, -0.02], icon: 'mountain' }, { sp: 'sp-knautie', d: [0.006, -0.012], icon: 'leaf' }, { sp: 'sp-marmotte', d: [0.034, 0.014], icon: 'mountain' },
];
export default function BiodiversityMap(_: ScreenProps) {
  const s = useDemo(); const j = useJournal(); const source = useMapSrc();
  const [primer, setPrimer] = useState(false);
  const mode = j.mode['biodiversity-map'];
  const granted = s.perms.location === 'granted';
  const pins = mode === 'empty' ? [] : PINS;
  const pois: DemoPoi[] = useMemo(() => pins.map((p) => { const sp = SPECIES.find((x) => x.id === p.sp)!; return { id: sp.id, kind: 'species', labelFr: `${sp.nameFr} (observation de la communauté)`, icon: p.icon, layerKey: 'species', coord: [ANNECY[0] + p.d[0], ANNECY[1] + p.d[1]], evidence: 'observed' as const }; }), [pins.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const nearby = pins.map((p) => SPECIES.find((x) => x.id === p.sp)!);
  return (
    <div className="screen" data-bare="true" data-testid="biodiversity-map">
      <LabMap ariaLabel={`Carte de la biodiversité autour d’Annecy — ${pins.length} observations de démonstration`} routes={[]} pois={pois} source={source} reducedMotion={s.prefs.motion === 'reduced'}
        onSelectPoi={(id) => go('species-detail', [id])} user={granted ? { coord: [ANNECY[0], ANNECY[1]], accuracyM: 20 } : null}
        padding={{ top: 260, bottom: 300, left: 40, right: 60 }} fitKey={`bio-${pins.length}`} pitch={30} onTileError={() => s.setEnv({ tiles: 'failed' })} />
      <div className="jr-mapshade" aria-hidden />
      <header className="jr-maphead" style={{ padding: 'calc(var(--safe-top) + 8px) 14px 0' }}>
        <div className="row between"><Brand /><IconButton icon="locate-fixed" label="Me localiser" variant="glass" onClick={() => (granted ? s.toast({ tone: 'info', textFr: 'Position centrée sur Annecy (démo)' }) : setPrimer(true))} data-testid="locate" /></div>
        <h1 className="t-large" style={{ margin: '10px 4px 0', textShadow: '0 1px 10px rgba(10,24,16,.5)' }}>Biodiversité près de moi</h1>
        <p className="t-body row gap2" style={{ margin: '2px 4px 10px' }}><Icon name="map-pin" size={18} />Annecy · Rayon 5 km</p>
        <Segmented label="Vue" value={j.atlasTab} onChange={(v) => jset((d) => { d.atlasTab = v; })} options={[{ id: 'map', label: 'Carte' }, { id: 'list', label: 'Liste' }, { id: 'collections', label: 'Collections' }]} />
        {s.perms.location === 'denied' ? <div style={{ marginTop: 8 }}><Banner tone="info" icon="map-pin-off" title="Position refusée">Zone choisie manuellement : Annecy, rayon 5 km.</Banner></div> : null}
        {s.env.net === 'offline' ? <div style={{ marginTop: 8 }}><Banner tone="warning" icon="wifi-off" title="Hors ligne">Observations en cache, peut-être incomplètes.</Banner></div> : null}
      </header>
      <div className="jr-mapbottom">
        <MapAttribution source={source} style={{ position: 'static', alignSelf: 'flex-start' }} />
        {mode === 'error' ? <div className="jr-glass" style={{ padding: 8 }}><ErrorState title="Observations indisponibles" onRetry={() => retryMode('biodiversity-map')} testId="bio-error">Réessayez dans un instant.</ErrorState></div> : null}
        {j.atlasTab === 'map' && mode !== 'error' ? (
          pins.length === 0 ? <div className="jr-glass"><EmptyState icon="leaf" title="Aucune observation ici" testId="bio-empty">Élargissez le rayon ou ajoutez la vôtre.</EmptyState></div> : (
            <div className="jr-glass" style={{ padding: 12 }}>
              <div className="row between"><span className="row gap3"><Icon name="leaf" size={22} /><span><span className="t-headline" style={{ display: 'block' }}>{pins.length} espèces observées</span><span className="t-sub c2">récemment · Rayon 5 km · communauté (démo)</span></span></span><Icon name="chevron-right" size={18} /></div>
              <div className="row gap2 mt2" style={{ overflowX: 'auto' }} data-hscroll="true">{nearby.slice(0, 4).map((sp) => <button key={sp.id} type="button" onClick={() => go('species-detail', [sp.id])} style={{ border: 0, background: 'transparent', color: 'inherit', width: 84, flex: 'none', minHeight: 44, textAlign: 'center' }} aria-label={sp.nameFr}><SpeciesThumb seed={sp.id} kind={sp.kind} size={80} /><span className="t-foot" style={{ display: 'block' }}>{sp.nameFr}</span></button>)}</div>
            </div>
          )
        ) : null}
      </div>
      {j.atlasTab === 'list' ? <Sheet label="Espèces autour d’Annecy" detents={['medium', 'large']} initial="medium" docked testId="bio-list" onClose={() => jset((d) => { d.atlasTab = 'map'; })}><Section title="Observées près de vous">{nearby.map((sp) => <Row key={sp.id} title={sp.nameFr} sub={`${sp.latin} · ${sp.group}`} onClick={() => go('species-detail', [sp.id])} />)}</Section></Sheet> : null}
      {j.atlasTab === 'collections' ? <Sheet label="Mes collections" detents={['medium']} initial="medium" docked testId="bio-collections" onClose={() => jset((d) => { d.atlasTab = 'map'; })}><Section title="Collections"><Row icon="layers" title="Flore des Alpes" sub="Plantes observées" onClick={() => go('discoveries-collection')} /><Row icon="bird" title="Oiseaux des Alpes" sub="Oiseaux observés" onClick={() => go('discoveries-collection')} /></Section></Sheet> : null}
      {primer ? <Sheet label="Autoriser la position" modal detents={['medium']} initial="medium" onClose={() => setPrimer(false)}><PermissionPrimer kind="location" onDone={() => setPrimer(false)} /></Sheet> : null}
    </div>
  );
}
