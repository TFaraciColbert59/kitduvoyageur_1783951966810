/**
 * Explorer — carte réelle plein écran + feuille de résultats synchronisée (non modale, crans peek/medium/large).
 * Filtres = profil d'activité du dépôt (activityMapSync) + durée/difficulté. Carte ↔ liste : même sélection, même filtrage.
 * Surface : verre UNIQUEMENT sur la recherche, les chips et les contrôles posés sur la carte ; la liste est sur surface opaque.
 */
import { useMemo, useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { useProfile, geoFor, activityMeta } from '../../core/activity';
import { LabMap, MapAttribution } from '../../map/LabMap';
import { Sheet, type Detent } from '../../ds/Sheet';
import { Chip, ChipRow } from '../../ds/Chip';
import { IconButton, Button } from '../../ds/Button';
import { SearchField } from '../../ds/Form';
import { Segmented } from '../../ds/Segmented';
import { EvidenceBadge, DemoBadge, Badge } from '../../ds/Badge';
import { Banner } from '../../ds/Banner';
import { EmptyState, Skeleton } from '../../ds/States';
import { Thumb } from '../../ds/Thumb';
import { Icon } from '../../ds/Icon';
import { PermissionPrimer } from '../../ds/PermissionPrimer';
import { km, dur, dplus } from '../../core/format';
import type { DemoRoute } from '../../map/demoGeo';
import type { ScreenProps } from '../types';

function difficultyOf(r: DemoRoute): 'easy' | 'medium' | 'hard' {
  if (r.gainM > 900 || r.durationMin > 300) return 'hard';
  if (r.gainM > 350 || r.durationMin > 150) return 'medium';
  return 'easy';
}
const DIFF_FR = { easy: 'Facile', medium: 'Intermédiaire', hard: 'Difficile' } as const;

export function useMapSource() {
  const net = useDemo((s) => s.env.net), tiles = useDemo((s) => s.env.tiles);
  const zones = useDemo((s) => s.downloads);
  const zoneOk = zones.vanoise?.state === 'installed';
  const source: 'online' | 'fallback' = tiles === 'failed' || (net === 'offline' && !zoneOk) ? 'fallback' : 'online';
  return { source, offlineCached: net === 'offline' && zoneOk };
}

export default function Explorer(_: ScreenProps) {
  const s = useDemo();
  const profile = useProfile(s.activityId);
  const meta = activityMeta(s.activityId);
  const geo = useMemo(() => geoFor(profile), [profile]);
  const { source, offlineCached } = useMapSource();
  const [detent, setDetent] = useState<Detent>('peek');
  const [locate, setLocate] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const ex = s.explorer;

  const filters = profile?.filters ?? [];
  const active = (k: string, def: boolean) => ex.filters[k] ?? def;
  const visibleLayers = Object.fromEntries(filters.map((f: any) => [f.key, active(f.key, f.defaultOn)]));
  const results = geo.routes.filter((r) => r.kind !== 'fallback')
    .filter((r) => ex.difficulty === 'all' || difficultyOf(r) === ex.difficulty)
    .filter((r) => r.durationMin <= ex.maxHours * 60)
    .filter((r) => !ex.query || r.nameFr.toLowerCase().includes(ex.query.toLowerCase()) || (profile?.demo.placeFr ?? '').toLowerCase().includes(ex.query.toLowerCase()));
  const shownRoutes = geo.routes.filter((r) => results.some((x) => x.id === r.id));
  const loading = s.env.net === 'slow' && !profile;
  const user = s.perms.location === 'granted' && s.env.gpsSignal !== 'none' ? { coord: [geo.center[0] - 0.012, geo.center[1] - 0.006] as [number, number], accuracyM: s.env.gpsSignal === 'weak' ? 80 : 5 } : null;

  const select = (id: string) => { s.set((d) => { d.explorer.selectedRouteId = id; }); go('route-detail', [id]); };
  const sheetBottom = detent === 'peek' ? 0.2 : detent === 'medium' ? 0.52 : 0.92;

  return (
    <div className="screen" style={{ background: 'var(--color-map-land)' }}>
      <LabMap
        ariaLabel={`Carte ${meta?.labelFr ?? ''} — ${results.length} itinéraire(s) de démonstration`}
        routes={shownRoutes} pois={geo.pois} areas={geo.areas as any} mode={profile?.terrain.mapMode} source={source}
        selectedRouteId={ex.selectedRouteId} selectedSegmentId={ex.selectedSegmentId} selectedPoiId={ex.selectedPoiId}
        visibleLayers={visibleLayers} user={user} reducedMotion={s.prefs.motion === 'reduced'}
        padding={{ top: 190, bottom: 200, left: 30, right: 70 }} fitKey={`${s.activityId}-${results.length}`}
        onSelectSegment={(rid, sid) => s.set((d) => { d.explorer.selectedRouteId = rid; d.explorer.selectedSegmentId = sid; })}
        onSelectPoi={(pid) => { s.set((d) => { d.explorer.selectedPoiId = pid; }); go('poi-detail', [pid]); }}
        onTileError={() => s.setEnv({ tiles: 'failed' })}
      />

      {/* Chrome flottant (verre) */}
      <div className="explorer-top" style={{ position: 'absolute', top: 'calc(var(--safe-top) + 6px)', left: 12, right: 12, zIndex: 'var(--layer-hud)' as any }}>
        <div className="row gap2">
          <div className="grow"><SearchField onMap value={ex.query} onChange={(v) => s.set((d) => { d.explorer.query = v; })} placeholder="Un lieu, une activité…" label="Rechercher un lieu ou une activité" /></div>
          <IconButton icon="user" label="Mon monde" variant="glass" onClick={() => go('world')} />
        </div>
        <div className="mt2">
          <ChipRow label="Filtres">
            <button type="button" className="l-chip" data-on-map="true" onClick={() => go('activity-picker')} data-testid="activity-chip" aria-label={`Activité : ${meta?.labelFr}. Changer`}>
              <Icon name="activity" size={15} />{meta?.shortFr ?? 'Activité'}<Icon name="chevron-down" size={14} />
            </button>
            <Chip onMap label={ex.maxHours < 8 ? `≤ ${ex.maxHours} h` : 'Durée'} icon="clock" pressed={ex.maxHours < 8} onToggle={() => s.set((d) => { d.explorer.maxHours = d.explorer.maxHours === 8 ? 3 : 8; })} />
            <Chip onMap label={ex.difficulty === 'all' ? 'Difficulté' : DIFF_FR[ex.difficulty]} icon="gauge" pressed={ex.difficulty !== 'all'} onToggle={() => s.set((d) => { const o = ['all', 'easy', 'medium', 'hard'] as const; d.explorer.difficulty = o[(o.indexOf(d.explorer.difficulty) + 1) % 4]; })} />
            {filters.map((f: any) => (
              <Chip key={f.key} onMap label={f.labelFr} pressed={active(f.key, f.defaultOn)} data-testid={`filter-${f.key}`} onToggle={() => s.set((d) => { d.explorer.filters[f.key] = !active(f.key, f.defaultOn); })} />
            ))}
          </ChipRow>
        </div>
      </div>

      <div className="l-mapctl" style={{ top: 'calc(var(--safe-top) + 112px)' }}>
        <IconButton icon="layers" label="Couches et fond de carte" variant="glass" onClick={() => setLayersOpen(true)} />
        <IconButton icon="locate-fixed" label="Me localiser" variant="glass" onClick={() => setLocate(true)} data-testid="locate" />
      </div>
      <MapAttribution source={source} style={{ left: 12, bottom: `calc(var(--safe-bottom) + var(--layout-tabbar-height) + 22px + ${Math.round(sheetBottom * 100)}cqh)` }} />

      {/* Feuille de résultats synchronisée */}
      <Sheet label="Résultats" detents={['peek', 'medium', 'large']} initial="peek" docked dismissible={false} onDetentChange={setDetent} testId="results-sheet">
        <div className="row between gap2" style={{ marginBottom: 8 }}>
          <div style={{ minWidth: 0 }}>
            <div className="t-headline">{results.length} itinéraire{results.length > 1 ? 's' : ''} · {meta?.shortFr}</div>
            <div className="t-foot c2 ellipsis">{profile?.demo.placeFr} · {profile?.demo.regionFr}</div>
          </div>
          <DemoBadge />
        </div>
        {source === 'fallback' ? (
          <Banner tone="warning" title={s.env.net === 'offline' ? 'Hors ligne · zone non téléchargée' : 'Fond de carte indisponible'} testId="map-fallback-banner"
            actions={s.env.net === 'offline' ? <Button size="sm" variant="tertiary" onClick={() => go('offline-downloads-manager')}>Mes zones</Button> : <Button size="sm" variant="tertiary" icon="refresh" onClick={() => s.setEnv({ tiles: 'ok' })}>Réessayer</Button>}>
            Tracés, points d’intérêt et position restent affichés. Le relief et les noms de lieux ne le sont pas.
          </Banner>
        ) : offlineCached ? <Banner tone="success" title="Carte hors ligne (Vanoise)">Zone téléchargée · conditions non actualisées.</Banner> : null}
        {s.env.net === 'slow' ? <p className="t-foot c2 row gap1" style={{ display: 'flex' }}><Icon name="signal-low" size={14} /> Réseau faible : résultats en cache, mises à jour différées.</p> : null}
        {loading ? <div className="stack gap3 mt3"><Skeleton h={72} /><Skeleton h={72} /></div> : results.length === 0 ? (
          <EmptyState icon="filter" title="Aucun itinéraire avec ces filtres" testId="explorer-empty"
            action={<Button variant="secondary" onClick={() => s.set((d) => { d.explorer.difficulty = 'all'; d.explorer.maxHours = 8; d.explorer.query = ''; })}>Réinitialiser les filtres</Button>}>
            Élargissez la durée ou la difficulté. Les itinéraires masqués restent consultables.
          </EmptyState>
        ) : (
          <ul className="stack gap2" style={{ listStyle: 'none', padding: 0, margin: '8px 0 0' }} aria-label="Itinéraires">
            {results.map((r) => (
              <li key={r.id}>
                <button type="button" className="l-card row gap3" data-interactive="true" onClick={() => select(r.id)} aria-current={ex.selectedRouteId === r.id || undefined} data-testid={`result-${r.id}`}
                  style={{ display: 'flex', outline: ex.selectedRouteId === r.id ? '2px solid var(--action)' : undefined }}>
                  <Thumb seed={r.id} kind={profile?.terrain.mapMode === 'marine' ? 'sea' : profile?.terrain.mapMode === 'winter' ? 'snow' : 'mountain'} w={64} h={64} />
                  <span className="grow stack gap1" style={{ minWidth: 0 }}>
                    <span className="t-headline clamp2">{r.nameFr}</span>
                    <span className="t-foot c2 t-num">{km(r.distanceKm)} · {dur(r.durationMin)}{profile?.terrain.mapMode !== 'marine' ? ` · ${dplus(r.gainM)}` : ''}</span>
                    <span className="row gap1 wrap"><Badge tone={difficultyOf(r) === 'hard' ? 'warning' : 'neutral'}>{DIFF_FR[difficultyOf(r)]}</Badge><EvidenceBadge kind={r.evidence} /></span>
                  </span>
                  <span className="l-iconbtn" aria-hidden style={{ color: ex.favorites.includes(r.id) ? 'var(--action)' : 'var(--ink-4)' }}><Icon name={ex.favorites.includes(r.id) ? 'bookmark-check' : 'bookmark'} /></span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {results.length > 1 ? <div className="mt3"><Button variant="tertiary" block icon="scale" onClick={() => { s.set((d) => { d.explorer.compare = results.slice(0, 3).map((r) => r.id); }); go('explorer-compare'); }} data-testid="open-compare">Comparer ces itinéraires</Button></div> : null}
        <p className="t-cap c2 mt3">{profile?.demo.disclaimerFr} Un tracé populaire ou bien noté ne prouve pas qu’il est ouvert ou praticable.</p>
      </Sheet>

      {locate ? (
        <Sheet modal label="Autoriser la position" detents={['medium']} onClose={() => setLocate(false)} testId="locate-sheet">
          {s.perms.location === 'granted' ? <div className="stack gap3"><h2 className="t-title3" style={{ margin: 0 }}>Position active</h2><p className="t-body" style={{ margin: 0 }}>{s.env.gpsSignal === 'weak' ? 'Signal faible : précision ±80 m. Le cercle montre la zone probable.' : 'Précision ±5 m.'}</p><Button onClick={() => setLocate(false)}>OK</Button></div>
            : <PermissionPrimer kind="location" onDone={() => setLocate(false)} />}
        </Sheet>
      ) : null}
      {layersOpen ? (
        <Sheet modal label="Couches" detents={['medium', 'large']} onClose={() => setLayersOpen(false)} testId="layers-sheet">
          <h2 className="t-title3" style={{ margin: '0 0 4px' }}>Couches · {meta?.shortFr}</h2>
          <p className="t-foot c2" style={{ marginTop: 0 }}>{profile?.terrain.legendFr}</p>
          <div className="l-group">
            {filters.map((f: any) => (
              <label key={f.key} className="l-row" style={{ cursor: 'pointer' }}>
                <span className="l-row-main"><span className="l-row-title" style={{ display: 'block' }}>{f.labelFr}</span><span className="l-row-sub">{f.hintFr}</span></span>
                <input type="checkbox" checked={active(f.key, f.defaultOn)} onChange={() => s.set((d) => { d.explorer.filters[f.key] = !active(f.key, f.defaultOn); })} style={{ width: 24, height: 24, accentColor: 'var(--action)' }} />
              </label>
            ))}
          </div>
          <p className="t-cap c2 mt3">Fond recommandé : {profile?.terrain.recommendedBaseStyle} · Style dépôt : <code>{profile?.terrain.mapStyle}</code></p>
        </Sheet>
      ) : null}
    </div>
  );
}
