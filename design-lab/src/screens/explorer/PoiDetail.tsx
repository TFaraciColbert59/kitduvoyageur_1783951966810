/** Fiche d'un point d'intérêt : niveau de preuve, source datée, signalement. Pas d'affirmation d'ouverture sans source. */
import { useMemo } from 'react';
import { useDemo } from '../../core/store';
import { go, back } from '../../core/router';
import { useProfile, geoFor } from '../../core/activity';
import { Sheet } from '../../ds/Sheet';
import { EvidenceBadge } from '../../ds/Badge';
import { Button } from '../../ds/Button';
import { Section, Row } from '../../ds/List';
import { Icon } from '../../ds/Icon';
import type { ScreenProps } from '../types';

export default function PoiDetail({ route }: ScreenProps) {
  const s = useDemo();
  const profile = useProfile(s.activityId);
  const geo = useMemo(() => geoFor(profile), [profile]);
  const p = geo.pois.find((x) => x.id === (route.params[0] ?? s.explorer.selectedPoiId)) ?? geo.pois[0];
  if (!p) return null;
  const isRefuge = p.kind === 'refuge' && p.evidence === 'confirmed';
  return (
    <Sheet label={p.labelFr} detents={['medium', 'large']} onClose={() => { s.set((d) => { d.explorer.selectedPoiId = null; }); back('explorer'); }} testId="poi-detail"
      footer={isRefuge ? <Button block icon="bed" onClick={() => go('booking-detail')} data-testid="open-booking">Réserver une nuit</Button> : <Button block variant="secondary" icon="flag" onClick={() => go('field-reports')}>Signaler une observation</Button>}>
      <div className="row gap3"><span className="l-row-icon" style={{ width: 44, height: 44 }}><Icon name={p.icon} size={22} /></span><h2 className="t-title2" style={{ margin: 0 }}>{p.labelFr}</h2></div>
      <div className="row gap2 wrap mt2"><EvidenceBadge kind={p.evidence} detail={p.updatedFr} /></div>
      {p.noteFr ? <p className="t-body" style={{ margin: '10px 0 0' }}>{p.noteFr}</p> : null}
      <Section title="Provenance">
        <Row icon="info" title="Source" sub={p.sourceFr ?? 'Aucune source officielle — contribution communautaire de démo'} />
        <Row icon="clock" title="Dernière mise à jour" sub={p.updatedFr ?? 'Inconnue'} />
      </Section>
      {p.evidence === 'unknown' || p.evidence === 'unconfirmed' ? <p className="t-foot c2">Information non confirmée : ne planifiez pas votre sortie en comptant dessus.</p> : null}
    </Sheet>
  );
}
