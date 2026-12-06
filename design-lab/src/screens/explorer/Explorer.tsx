/**
 * Explorer — reproduction de la planche 02-Ecrans-principaux/02-Explorer.png : vue aérienne 3D réelle (orthophoto + relief),
 * en-tête LKDV, pastilles « ‹ Explorer » / lieu / couches, recherche, 3 filtres à chevron, aperçu flottant, barre d'onglets.
 * Filtres et aperçu synchronisés avec la carte (même filtrage, tracé courant mis en avant). Couches POI : feuille « Couches ».
 */
import { useMemo, useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { useProfile, geoFor, activityMeta } from '../../core/activity';
import { LabMap, MapAttribution } from '../../map/LabMap';
import { Sheet } from '../../ds/Sheet';
import { Button } from '../../ds/Button';
import { EvidenceBadge } from '../../ds/Badge';
import { Brand } from '../../ds/Header';
import { RoutePreviewCard } from '../../ds/RoutePreviewCard';
import './explorer.css';
import { Banner } from '../../ds/Banner';
import { EmptyState, Skeleton } from '../../ds/States';
import { Icon } from '../../ds/Icon';
import { PermissionPrimer } from '../../ds/PermissionPrimer';
import type { DemoRoute } from '../../map/demoGeo';
import type { ScreenProps } from '../types';

function difficultyOf(r: DemoRoute): 'easy' | 'medium' | 'hard' {
  if (r.gainM > 900 || r.durationMin > 300) return 'hard';
  if (r.gainM > 350 || r.durationMin > 150) return 'medium';
  return 'easy';
}
const DIFF_FR = { easy: 'Facile', medium: 'Intermédiaire', hard: 'Difficile' } as const;
/** Vignettes rendues depuis les vraies tuiles (scripts/render-imagery.mjs). */
const IMAGERY = new Set(['vanoise-col', 'vanoise-bochor', 'vanoise-lac']);
const activityChip = (m: { shortFr?: string; labelFr?: string } | undefined) => (m?.shortFr === 'Rando' ? 'Randonnée' : m?.shortFr ?? m?.labelFr ?? 'Activité');

export function useMapSource() {
  const net = useDemo((s) => s.env.net), tiles = useDemo((s) => s.env.tiles);
  const zones = useDemo((s) => s.downloads);
  const zoneOk = zones.vanoise?.state === 'installed';
  const source: 'online' | 'fallback' = tiles === 'failed' || (net === 'offline' && !zoneOk) ? 'fallback' : 'online';
  return { source, offlineCached: net === 'offline' && zoneOk };
}

export default function Explorer({ route: rt }: ScreenProps) {
  const overlayOpen = rt.id !== 'explorer';
  const s = useDemo();
  const profile = useProfile(s.activityId);
  const meta = activityMeta(s.activityId);
  const geo = useMemo(() => geoFor(profile), [profile]);
  const { source, offlineCached } = useMapSource();
  const [locate, setLocate] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const ex = s.explorer;

  const filters = profile?.filters ?? [];
  const active = (k: string, _def: boolean) => ex.filters[k] ?? false; // couches POI masquées par défaut (planche : tracé seul)
  const visibleLayers = Object.fromEntries(filters.map((f: any) => [f.key, active(f.key, f.defaultOn)]));
  const results = geo.routes.filter((r) => r.kind !== 'fallback')
    .filter((r) => ex.difficulty === 'all' || difficultyOf(r) === ex.difficulty)
    .filter((r) => r.durationMin <= ex.maxHours * 60)
    .filter((r) => !ex.query || r.nameFr.toLowerCase().includes(ex.query.toLowerCase()) || (profile?.demo.placeFr ?? '').toLowerCase().includes(ex.query.toLowerCase()));
  const shownRoutes = geo.routes.filter((r) => results.some((x) => x.id === r.id));
  const loading = s.env.net === 'slow' && !profile;
  const user = s.perms.location === 'granted' && s.env.gpsSignal !== 'none' ? { coord: [geo.center[0] - 0.012, geo.center[1] - 0.006] as [number, number], accuracyM: s.env.gpsSignal === 'weak' ? 80 : 5 } : null;

  const select = (id: string) => { s.set((d) => { d.explorer.selectedRouteId = id; }); go('route-detail', [id]); };

  const [idx, setIdx] = useState(0);
  const cur = results[Math.min(idx, Math.max(0, results.length - 1))];
  const region = (profile?.demo.regionFr ?? '').split(',').pop()?.trim() || 'Région';
  const durLabel = ex.maxHours >= 99 ? 'Durée' : `${ex.maxHours} h`;
  const showPois = filters.some((f: any) => ex.filters[f.key] === true);
  const thumbFor = (id: string) => (IMAGERY.has(id) ? `./imagery/${id}.jpg` : undefined);

  return (
    <div className="screen" data-bare="true">
      <LabMap
        ariaLabel={`Carte ${meta?.labelFr ?? ''} — ${results.length} itinéraire(s) de démonstration`}
        routes={cur ? [{ ...cur, kind: 'main' as const }] : shownRoutes} pois={showPois ? geo.pois : []} areas={geo.areas as any} mode={profile?.terrain.mapMode} source={source}
        selectedRouteId={cur?.id ?? null} selectedSegmentId={ex.selectedSegmentId} selectedPoiId={ex.selectedPoiId}
        visibleLayers={visibleLayers} user={user} reducedMotion={s.prefs.motion === 'reduced'} endpoints
        padding={{ top: 250, bottom: 330, left: 70, right: 70 }} bearing={15} fitKey={`${s.activityId}-${results.length}-${cur?.id ?? ''}`}
        onSelectSegment={(rid, sid) => s.set((d) => { d.explorer.selectedRouteId = rid; d.explorer.selectedSegmentId = sid; })}
        onSelectPoi={(pid) => { s.set((d) => { d.explorer.selectedPoiId = pid; }); go('poi-detail', [pid]); }}
        onTileError={() => s.setEnv({ tiles: 'failed' })}
      />
      <div className="xp-shade" aria-hidden />

      {/* En-tête des planches : logo, « ‹ Explorer », lieu, couches */}
      <header className="xp-head">
        <Brand />
        <div className="xp-row2">
          <button type="button" className="xp-pill" onClick={() => go('explore-home-globe')} aria-label="Retour à l’accueil (globe)" data-testid="explorer-back">
            <Icon name="chevron-left" size={20} stroke={1.5} /><span>Explorer</span>
          </button>
          <span className="grow" />
          <button type="button" className="xp-pill" onClick={() => go('search-global-suggestions')} aria-label={`Lieu : ${region}. Changer`} data-testid="explorer-place">
            <Icon name="map-pin" size={19} stroke={1.5} /><span>{region}</span><Icon name="chevron-down" size={15} stroke={1.6} />
          </button>
          <button type="button" className="xp-round" onClick={() => setLayersOpen(true)} aria-label="Couches et fond de carte" data-testid="explorer-layers"><Icon name="layers" size={18} stroke={1.5} /></button>
        </div>
        <label className="xp-search">
          <Icon name="search" size={20} stroke={1.5} />
          <input value={ex.query} onChange={(e) => s.set((d) => { d.explorer.query = e.target.value; })} placeholder="Un lieu, une activité…" aria-label="Rechercher un lieu ou une activité" data-testid="explorer-search" />
        </label>
        <div className="xp-chips" role="group" aria-label="Filtres" data-hscroll="true">
          <button type="button" className="xp-chip" onClick={() => go('activity-picker')} data-testid="activity-chip" aria-label={`Activité : ${meta?.labelFr}. Changer`}>
            <Icon name="hiker" size={16} stroke={1.5} /><span>{activityChip(meta)}</span><Icon name="chevron-down" size={14} stroke={1.6} />
          </button>
          <button type="button" className="xp-chip" aria-pressed={ex.maxHours < 99} data-testid="duration-chip" aria-label={`Durée maximale : ${durLabel}. Changer`}
            onClick={() => s.set((d) => { const o = [2, 4, 8, 99]; d.explorer.maxHours = o[(o.indexOf(d.explorer.maxHours) + 1) % o.length] ?? 99; })}>
            <Icon name="clock" size={16} stroke={1.5} /><span>{durLabel}</span><Icon name="chevron-down" size={14} stroke={1.6} />
          </button>
          <button type="button" className="xp-chip" aria-pressed={ex.difficulty !== 'all'} data-testid="difficulty-chip" aria-label={`Difficulté : ${ex.difficulty === 'all' ? 'toutes' : DIFF_FR[ex.difficulty]}. Changer`}
            onClick={() => s.set((d) => { const o = ['all', 'easy', 'medium', 'hard'] as const; d.explorer.difficulty = o[(o.indexOf(d.explorer.difficulty) + 1) % 4]; })}>
            <Icon name="bars" size={16} stroke={1.5} /><span>{ex.difficulty === 'all' ? 'Niveau' : DIFF_FR[ex.difficulty]}</span><Icon name="chevron-down" size={14} stroke={1.6} />
          </button>
        </div>
      </header>

      <button type="button" className="xp-round xp-locate" onClick={() => setLocate(true)} aria-label="Me localiser" data-testid="locate"><Icon name="locate-fixed" size={18} stroke={1.5} /></button>
      <MapAttribution source={source} style={{ left: 14, bottom: 'calc(var(--safe-bottom) + 3px + 55px + 40px + 195px)' }} />

      {/* Aperçu flottant : un itinéraire à la fois (balayage horizontal = itinéraire suivant, tracé synchronisé sur la carte) */}
      <section className="xp-bottom" aria-label="Résultats" data-testid="results-sheet" hidden={overlayOpen}>
        {source === 'fallback' ? (
          <Banner tone="warning" title={s.env.net === 'offline' ? 'Hors ligne · zone non téléchargée' : 'Fond de carte indisponible'} testId="map-fallback-banner"
            actions={s.env.net === 'offline' ? <Button size="sm" variant="tertiary" onClick={() => go('offline-downloads-manager')}>Mes zones</Button> : <Button size="sm" variant="tertiary" icon="refresh" onClick={() => s.setEnv({ tiles: 'ok' })}>Réessayer</Button>}>
            Tracés et position restent affichés ; relief et photo aérienne non.
          </Banner>
        ) : offlineCached ? <Banner tone="success" title="Carte hors ligne (Vanoise)">Zone téléchargée · conditions non actualisées.</Banner> : null}
        {s.env.net === 'slow' ? <p className="xp-note"><Icon name="signal-low" size={14} /> Réseau faible : résultats en cache.</p> : null}
        {loading ? <div className="l-routecard"><Skeleton h={99} /><div className="mt3"><Skeleton h={38} /></div></div> : results.length === 0 ? (
          <div className="l-routecard"><EmptyState icon="filter" title="Aucun itinéraire avec ces filtres" testId="explorer-empty"
            action={<Button variant="secondary" size="sm" onClick={() => s.set((d) => { d.explorer.difficulty = 'all'; d.explorer.maxHours = 99; d.explorer.query = ''; })}>Réinitialiser les filtres</Button>}>
            Élargissez la durée ou la difficulté.
          </EmptyState></div>
        ) : cur ? (
          <div className="xp-pager" onTouchStart={(e) => { (e.currentTarget as any)._x = e.touches[0].clientX; }}
            onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - (e.currentTarget as any)._x; if (Math.abs(dx) > 50) setIdx((i) => (i + (dx < 0 ? 1 : -1) + results.length) % results.length); }}>
            <RoutePreviewCard testId={`result-${cur.id}`} title={cur.nameFr} distanceKm={cur.distanceKm} durationMin={cur.durationMin} gainM={cur.gainM} alts={cur.coords.map((c) => c[2])}
              thumbSeed={cur.id} thumbSrc={thumbFor(cur.id)} thumbKind={profile?.terrain.mapMode === 'marine' ? 'sea' : profile?.terrain.mapMode === 'winter' ? 'snow' : 'lake'} marine={profile?.terrain.mapMode === 'marine'}
              badge={cur.evidence !== 'observed' && cur.evidence !== 'confirmed' ? <EvidenceBadge kind={cur.evidence} /> : undefined}
              onOpen={() => select(cur.id)} favorite={ex.favorites.includes(cur.id)}
              onFavorite={() => { const f = ex.favorites.includes(cur.id); s.set((d) => { d.explorer.favorites = f ? d.explorer.favorites.filter((x) => x !== cur.id) : [...d.explorer.favorites, cur.id]; }); s.toast({ tone: 'success', textFr: f ? 'Retiré des favoris' : 'Ajouté à vos favoris' }); }} />
            {results.length > 1 ? (
              <div className="xp-dots" role="tablist" aria-label="Itinéraires">
                {results.map((r, i) => <button key={r.id} type="button" role="tab" aria-selected={r.id === cur.id} aria-label={r.nameFr} onClick={() => setIdx(i)} data-testid={`dot-${r.id}`} />)}
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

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
