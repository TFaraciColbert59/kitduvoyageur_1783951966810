/** memory-map — « Carte des souvenirs » (planche 32.3) sur LabMap : marqueurs sur le tracé, filtres Tout/Photos/Vidéos/Étapes, fiche inférieure. */
import { useMemo } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { LabMap, MapAttribution } from '../../map/LabMap';
import { HERO_ROUTES, type DemoPoi } from '../../map/demoGeo';
import { Brand } from '../../ds/Header';
import { IconButton } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { Chip, ChipRow } from '../../ds/Chip';
import { useJournal, jset } from './state';
import { MEMORIES } from './data';
import { Pill, useMapSrc } from './local';
import type { ScreenProps } from '../types';

const ICON = { photo: 'image', video: 'video', step: 'flag' } as const;
export default function MemoryMap(_: ScreenProps) {
  const j = useJournal(); const s = useDemo(); const source = useMapSrc();
  const mode = j.mode['memory-map'];
  const route = HERO_ROUTES[1];
  const mems = mode === 'empty' ? [] : [...MEMORIES, ...j.memories.map((m, i) => ({ id: m.id, titleFr: m.titleFr, placeFr: m.placeFr, dateFr: m.dateFr, kind: 'photo' as const, photos: 1, idx: 8 + i * 3 }))];
  const pois: DemoPoi[] = useMemo(() => mems.map((m) => ({ id: m.id, kind: m.kind, labelFr: `${m.titleFr}, ${m.dateFr}`, icon: ICON[m.kind], layerKey: m.kind, coord: [route.coords[Math.min(m.idx, route.coords.length - 1)][0], route.coords[Math.min(m.idx, route.coords.length - 1)][1]], evidence: 'observed', noteFr: m.placeFr })), [mems.length, route]); // eslint-disable-line react-hooks/exhaustive-deps
  const vis = { photo: j.mapFilter === 'all' || j.mapFilter === 'photo', video: j.mapFilter === 'all' || j.mapFilter === 'video', step: j.mapFilter === 'all' || j.mapFilter === 'step' };
  const shown = mems.filter((m) => vis[m.kind]);
  const sel = mems.find((m) => m.id === j.mapSelected && vis[m.kind]);
  const F: { id: typeof j.mapFilter; l: string; i: string }[] = [{ id: 'all', l: 'Tout', i: 'layers' }, { id: 'photo', l: 'Photos', i: 'image' }, { id: 'video', l: 'Vidéos', i: 'video' }, { id: 'step', l: 'Étapes', i: 'flag' }];
  return (
    <div className="screen" data-bare="true" data-testid="memory-map">
      <LabMap ariaLabel={`Carte des souvenirs — ${shown.length} souvenir(s) sur le tracé de démonstration`} routes={[{ ...route, kind: 'main' }]} pois={pois} source={source} visibleLayers={vis}
        selectedPoiId={sel?.id ?? null} onSelectPoi={(id) => jset((d) => { d.mapSelected = id; })} reducedMotion={s.prefs.motion === 'reduced'} endpoints
        padding={{ top: 250, bottom: 220, left: 40, right: 50 }} fitKey={`mm-${mems.length}`} onTileError={() => s.setEnv({ tiles: 'failed' })} />
      <div className="jr-mapshade" aria-hidden />
      <header className="jr-maphead" style={{ padding: 'calc(var(--safe-top) + 8px) 14px 0' }}>
        <div className="row between"><Brand /><span className="row gap2"><IconButton icon="chevron-left" label="Retour au carnet" variant="glass" onClick={() => go('notebook-timeline')} data-testid="header-back" /></span></div>
        <h1 className="t-large" style={{ margin: '10px 4px 0', textShadow: '0 1px 10px rgba(10,24,16,.5)' }}>Carte des souvenirs</h1>
        <p className="t-body" style={{ margin: '2px 4px 10px' }}>Les Alpes · {mems.length} souvenirs</p>
        <ChipRow label="Filtrer les souvenirs">{F.map((f) => <Chip key={f.id} label={f.l} icon={f.i} pressed={j.mapFilter === f.id} onToggle={() => jset((d) => { d.mapFilter = f.id; })} onMap data-testid={`mf-${f.id}`} />)}</ChipRow>
        {source === 'fallback' ? <div style={{ marginTop: 8 }}><Banner tone="warning" icon="wifi-off" title="Fond de carte indisponible">Seuls le tracé et vos souvenirs sont affichés.</Banner></div> : null}
      </header>
      <div className="jr-mapbottom">
        <MapAttribution source={source} style={{ position: 'static', alignSelf: 'flex-start' }} />
        {mems.length === 0 ? <div className="jr-glass" style={{ padding: 14 }} role="status" data-testid="memory-map-empty"><div className="t-headline">Aucun souvenir sur ce tracé</div><p className="t-sub c2" style={{ margin: '4px 0 8px' }}>Ajoutez une photo ou une note : elle sera placée sur la carte.</p><Pill icon="plus" onClick={() => go('memory-add')}>Ajouter un souvenir</Pill></div>
          : shown.length === 0 ? <div className="jr-glass" style={{ padding: 14 }} role="status"><div className="t-headline">Aucun élément pour ce filtre</div></div>
          : sel ? (
            <button type="button" className="jr-nbcard" style={{ minHeight: 72 }} onClick={() => go('notebook-timeline')} data-testid="memory-card">
              <Icon name={ICON[sel.kind]} size={24} />
              <span style={{ flex: 1, minWidth: 0 }}><h3 style={{ margin: 0 }}>{sel.titleFr}</h3><span className="jr-meta">{sel.dateFr} · {sel.photos} {sel.kind === 'video' ? 'vidéo' : sel.photos > 1 ? 'photos' : 'photo'} · {sel.placeFr}</span></span>
              <Icon name="chevron-right" size={18} />
            </button>
          ) : <div className="jr-glass" style={{ padding: 14 }} role="status"><span className="t-sub">Touchez un marqueur pour ouvrir un souvenir.</span></div>}
      </div>
    </div>
  );
}
