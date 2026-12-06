/**
 * Détail d'itinéraire (feuille sur la carte Explorer). Sélection de tronçon synchronisée : profil ↔ liste ↔ carte.
 * Chaque info terrain porte son niveau de preuve. Aucune action ne prétend vérifier l'accès.
 */
import { useMemo } from 'react';
import { useDemo } from '../../core/store';
import { go, back } from '../../core/router';
import { useProfile, geoFor } from '../../core/activity';
import { Sheet } from '../../ds/Sheet';
import { Button, IconButton } from '../../ds/Button';
import { EvidenceBadge, DemoBadge } from '../../ds/Badge';
import { KpiRow, ElevationProfile } from '../../ds/Data';
import { Section, Row } from '../../ds/List';
import { Banner } from '../../ds/Banner';
import { km, dur, dplus } from '../../core/format';
import type { ScreenProps } from '../types';

export default function RouteDetail({ route }: ScreenProps) {
  const s = useDemo();
  const profile = useProfile(s.activityId);
  const geo = useMemo(() => geoFor(profile), [profile]);
  const r = geo.routes.find((x) => x.id === (route.params[0] ?? s.explorer.selectedRouteId)) ?? geo.routes[0];
  if (!r) return null;
  const fav = s.explorer.favorites.includes(r.id);
  const seg = r.segments.find((x) => x.id === s.explorer.selectedSegmentId);
  const marine = profile?.terrain.mapMode === 'marine';
  const onRoutePois = geo.pois.slice(0, 6);
  const longText = s.prefs.longContent;

  return (
    <Sheet label={`Itinéraire ${r.nameFr}`} detents={['medium', 'large']} initial="medium" onClose={() => { s.set((d) => { d.explorer.selectedSegmentId = null; }); back('explorer'); }} testId="route-detail"
      footer={
        <div className="row gap2">
          <IconButton icon={fav ? 'bookmark-check' : 'bookmark'} label={fav ? 'Retirer des favoris' : 'Enregistrer'} variant="tinted" data-testid="fav-toggle"
            onClick={() => { s.set((d) => { d.explorer.favorites = fav ? d.explorer.favorites.filter((x) => x !== r.id) : [...d.explorer.favorites, r.id]; }); s.toast({ tone: 'success', textFr: fav ? 'Retiré des favoris' : 'Ajouté à vos favoris' }); }} />
          <IconButton icon="download" label="Télécharger hors ligne" variant="tinted" onClick={() => go('offline-zone-download')} />
          <Button block icon="sparkles" onClick={() => { s.set((d) => { d.compas.brief.whereFr = `${r.nameFr}`; }); go('compas-brief'); }} data-testid="prepare-with-compas">Préparer avec Compas</Button>
        </div>
      }>
      <div className="row between gap2" style={{ alignItems: 'flex-start' }}>
        <h2 className="t-title2" style={{ margin: 0 }}>{r.nameFr}{longText ? ' — boucle panoramique par les alpages et le belvédère des glaciers, retour par le sentier balcon' : ''}</h2>
        <DemoBadge />
      </div>
      <div className="row gap2 wrap mt2"><EvidenceBadge kind={r.evidence} detail={r.evidence === 'observed' ? 'il y a 3 j' : undefined} />{r.kind === 'variant' ? <EvidenceBadge kind="recommended" detail="variante" /> : null}</div>
      <p className="t-sub c2" style={{ margin: '8px 0 0' }}>{r.noteFr}</p>
      <div className="l-card mt3" style={{ padding: 6 }}>
        <KpiRow testId="route-kpis" items={[{ value: km(r.distanceKm), label: 'Distance' }, { value: dur(r.durationMin), label: 'Durée estimée' }, marine ? { value: `${Math.round(r.distanceKm / 1.852 * 10) / 10} MN`, label: 'Milles nautiques' } : { value: dplus(r.gainM), label: 'Dénivelé +' }]} />
      </div>
      {!marine && r.coords.length > 3 ? (
        <div className="mt3">
          <ElevationProfile alts={r.coords.map((c) => c[2])} distanceKm={r.distanceKm} highlight={seg ? [seg.from, seg.to] : null}
            onSelect={(i) => { const sg = r.segments.find((x) => i >= x.from && i <= x.to); if (sg) s.set((d) => { d.explorer.selectedSegmentId = sg.id; }); }} />
          <p className="t-cap c2" style={{ margin: '4px 0 0' }}>Touchez le profil ou la carte pour sélectionner un tronçon. Durée : estimation de démo (règle de Munter), pas une garantie.</p>
        </div>
      ) : null}
      <Section title="Tronçons">
        {r.segments.map((x) => (
          <Row key={x.id} icon={x.id === seg?.id ? 'circle-check' : 'route'} title={x.labelFr} sub={`${x.surfaceFr} · pente moyenne ${x.gradePct} %`} testId={`segment-${x.id}`}
            onClick={() => s.set((d) => { d.explorer.selectedSegmentId = d.explorer.selectedSegmentId === x.id ? null : x.id; })} chevron={false} value={x.id === seg?.id ? 'Sélectionné' : undefined} />
        ))}
      </Section>
      <Section title="Sur le parcours">
        {onRoutePois.map((p) => <Row key={p.id} icon={p.icon} title={p.labelFr} sub={<span className="row gap1 wrap" style={{ display: 'flex' }}><EvidenceBadge kind={p.evidence} detail={p.updatedFr} />{p.noteFr ? <span>{p.noteFr}</span> : null}</span>} onClick={() => go('poi-detail', [p.id])} />)}
      </Section>
      <Section title="Accès et conditions">
        <Row icon="bus" title="Accès en transport" sub="Train jusqu’à Moûtiers puis bus vers Pralognan" value={<EvidenceBadge kind="unconfirmed" detail="horaires d’été non publiés" />} />
        <Row icon="cloud-lightning" title="Prévision orage samedi après-midi" sub="Prévision Open-Meteo (démo) · actualisée il y a 2 h" value={<EvidenceBadge kind="recommended" detail="prévision" />} onClick={() => go('weather-forecast-map')} />
        <Row icon="report" title="3 signalements récents" sub="Pont des Barmettes emporté — passage à gué délicat" value={<EvidenceBadge kind="observed" detail="hier" />} onClick={() => go('field-reports')} />
      </Section>
      <Banner tone="neutral" title="Ce que LKDV ne sait pas">Ouverture des refuges hors réservation, état des névés, fermetures temporaires non signalées. Vérifiez auprès des sources officielles avant de partir.</Banner>
    </Sheet>
  );
}
