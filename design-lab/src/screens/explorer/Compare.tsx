/** Comparer 2-3 itinéraires : mêmes colonnes, niveau de preuve par ligne. Aucun « meilleur choix » affirmé. */
import { useMemo } from 'react';
import { useDemo } from '../../core/store';
import { go, back } from '../../core/router';
import { useProfile, geoFor } from '../../core/activity';
import { Sheet } from '../../ds/Sheet';
import { EvidenceBadge } from '../../ds/Badge';
import { Button } from '../../ds/Button';
import { EmptyState } from '../../ds/States';
import { km, dur, dplus } from '../../core/format';

export default function Compare() {
  const s = useDemo();
  const profile = useProfile(s.activityId);
  const geo = useMemo(() => geoFor(profile), [profile]);
  const ids = s.explorer.compare.length ? s.explorer.compare : geo.routes.slice(0, 3).map((r) => r.id);
  const rs = geo.routes.filter((r) => ids.includes(r.id));
  return (
    <Sheet label="Comparer les itinéraires" detents={['large']} modal onClose={() => back('explorer')} testId="explorer-compare">
      <h2 className="t-title2" style={{ margin: 0 }}>Comparer</h2>
      <p className="t-sub c2" style={{ margin: '4px 0 12px' }}>Mêmes critères pour chaque tracé. Les durées sont des estimations de démo.</p>
      {rs.length < 2 ? <EmptyState icon="git-compare" title="Il faut au moins deux itinéraires">Ajoutez des itinéraires depuis la liste de résultats.</EmptyState> : (
        <div className="l-cmp" role="table" aria-label="Comparaison">
          {rs.map((r) => (
            <div key={r.id} className="l-card" role="row" data-testid={`cmp-${r.id}`} style={{ padding: 12, marginBottom: 8 }}>
              <div className="row between gap2"><b className="t-headline">{r.nameFr}</b><EvidenceBadge kind={r.evidence} /></div>
              <div className="row gap3 wrap t-sub mt2" role="cell"><span>{km(r.distanceKm)}</span><span>{dplus(r.gainM)}</span><span>{dur(r.durationMin)}</span><span>{r.kind === 'main' ? 'Tracé principal' : r.kind === 'variant' ? 'Variante' : 'Repli'}</span></div>
              <p className="t-foot c2" style={{ margin: '6px 0 0' }}>{r.noteFr}</p>
              {r.kind === 'fallback' && r.evidence !== 'confirmed' ? <p className="t-foot" style={{ margin: '6px 0 0', color: 'var(--color-evidence-blocked, #9A3B2E)' }}>Repli non confirmé : non proposé comme option viable.</p> : null}
              <Button variant="secondary" size="sm" className="mt2" onClick={() => go('route-detail', [r.id])} disabled={r.kind === 'fallback' && r.evidence !== 'confirmed'}>Voir le détail</Button>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  );
}
