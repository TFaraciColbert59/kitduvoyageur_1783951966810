/** clubs-explore-map — planche 30.1 : carte réelle (LabMap) avec pins de clubs, onglets Clubs/Événements, filtres Tous/Publics/Privés, feuille « Clubs à proximité ». */
import { useMemo, useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { LabMap, MapAttribution } from '../../map/LabMap';
import { haversineKm, type DemoPoi } from '../../map/demoGeo';
import { AppHeader } from '../../ds/Header';
import { Segmented } from '../../ds/Segmented';
import { Chip } from '../../ds/Chip';
import { Icon } from '../../ds/Icon';
import { EmptyState } from '../../ds/States';
import { Banner } from '../../ds/Banner';
import { Badge } from '../../ds/Badge';
import { CLUBS, OUTINGS, enrolledCount, isMember, membersOf, useClubs } from './data';
import { CThumb, useSimGate } from './local';
import type { ScreenProps } from '../types';

const ORIGIN: [number, number] = [6.7236, 45.3825]; // Pralognan : lieu de démonstration (aucune géolocalisation réelle)

export default function ClubsExplore(_: ScreenProps) {
  const s = useDemo(); const sl = useClubs();
  const [tab, setTab] = useState<'clubs' | 'events'>('clubs');
  const [flt, setFlt] = useState<'all' | 'public' | 'private'>('all');
  const [sel, setSel] = useState<string | null>(null);
  const gate = useSimGate();
  const clubs = useMemo(() => [...CLUBS, ...sl.created].filter((c) => flt === 'all' || c.privacy === flt)
    .map((c) => ({ c, d: haversineKm(ORIGIN, c.coord) })).sort((a, b) => a.d - b.d), [flt, sl.created]);
  const pois: DemoPoi[] = clubs.map(({ c }) => ({ id: c.id, kind: 'club', labelFr: `${c.nameFr} — ${c.privacy === 'private' ? 'privé' : 'public'}`, icon: c.privacy === 'private' ? 'lock' : 'users', layerKey: 'clubs', coord: c.coord, evidence: 'observed' }));
  const tiles = s.env.tiles === 'failed' || (s.env.net === 'offline');
  const source: 'online' | 'fallback' = tiles ? 'fallback' : 'online';
  
  return (
    <div className="screen" data-bare="true" data-testid="clubs-explore">
      <div className="cl-map">
        <LabMap ariaLabel={`Carte des clubs — ${clubs.length} club(s) de démonstration`} routes={[]} pois={pois} source={source} selectedPoiId={sel}
          onSelectPoi={(id) => setSel(id)} onTileError={() => s.setEnv({ tiles: 'failed' })} reducedMotion={s.prefs.motion === 'reduced'} pitch={40}
          padding={{ top: 230, bottom: 480, left: 40, right: 50 }} fitKey={`clubs-${flt}-${clubs.length}`} />
      </div>
      <div className="xp-shade" aria-hidden />
      <div className="cl-explore-head">
        <AppHeader title="Explorer les clubs" />
        <div className="mt3"><Segmented label="Clubs ou événements" value={tab} onChange={setTab} options={[{ id: 'clubs', label: 'Clubs' }, { id: 'events', label: 'Événements' }]} /></div>
        <div className="cl-filters" role="group" aria-label="Filtres" data-hscroll="true">
          {(['all', 'public', 'private'] as const).map((k) => <Chip key={k} onMap pressed={flt === k} onToggle={() => setFlt(k)} label={k === 'all' ? 'Tous' : k === 'public' ? 'Publics' : 'Privés'} data-testid={`flt-${k}`} />)}
        </div>
      </div>
      <MapAttribution source={source} style={{ left: 14, bottom: 'calc(var(--safe-bottom) + 3px + 55px + 28px + 46% + 6px)' }} />

      <section className="cl-explore-sheet" aria-label={tab === 'clubs' ? 'Clubs à proximité' : 'Événements à venir'} data-testid="clubs-sheet">
        <header><h2 className="t-headline" style={{ margin: 0 }}>{tab === 'clubs' ? `Clubs à proximité (${clubs.length})` : `Événements (${OUTINGS.length})`}</h2><span className="t-cap c2">{tab === 'clubs' ? 'Distance depuis Pralognan' : 'Date'}</span></header>
        <div className="cl-explore-list">
          {source === 'fallback' ? <Banner tone="warning" title={s.env.net === 'offline' ? 'Hors ligne' : 'Fond de carte indisponible'}>Les pins restent affichés ; relief et photo non. Position des clubs : démonstration.</Banner> : null}
          {gate ?? (tab === 'clubs' ? (clubs.length === 0 ? (
            <EmptyState icon="users" title="Aucun club avec ce filtre" testId="clubs-empty">Changez de filtre ou créez le vôtre.</EmptyState>
          ) : clubs.map(({ c, d }) => (
            <button key={c.id} type="button" className="cl-item" data-sel={sel === c.id} onClick={() => { setSel(c.id); go('club-detail', [c.id]); }} data-testid={`club-${c.id}`}>
              <CThumb seed={c.id} kind={c.kind} src={c.src} />
              <span className="cl-item-main">
                <span className="cl-item-t">{c.privacy === 'private' ? <Icon name="lock" size={15} /> : null} {c.nameFr}</span>
                <span className="cl-item-s"><Icon name="users" size={14} />{c.privacy === 'private' ? 'Privé · sur invitation' : 'Public'} · {membersOf(c, s.clubs)} membres · {Math.round(d)} km {isMember(c.id, s.clubs) ? <Badge tone="success" icon="check">Membre</Badge> : null}</span>
              </span>
              <Icon name="chevron-right" size={18} className="l-row-chev" />
            </button>
          ))) : OUTINGS.map((o) => (
            <button key={o.id} type="button" className="cl-item" onClick={() => go('outing-detail', [o.id])} data-testid={`ev-${o.id}`}>
              <CThumb seed={o.id} kind={o.kind} src={o.src} />
              <span className="cl-item-main"><span className="cl-item-t">{o.nameFr}</span>
                <span className="cl-item-s">{o.dateFr} · {o.timeFr} · {enrolledCount(o, sl, s.clubs.enroll[o.id] ?? 'open')}/{o.capacity} · {o.levelFr}</span></span>
              <Icon name="chevron-right" size={18} className="l-row-chev" />
            </button>
          )))}
        </div>
      </section>
    </div>
  );
}
