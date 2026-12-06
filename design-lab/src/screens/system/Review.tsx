/**
 * Index de revue — ouvre directement n'importe quel écran × état × activité (lien profond déterministe : réinitialise puis applique l'état).
 * Source : SCREEN_META (même source que registry/screen-registry.json).
 */
import { useMemo, useState } from 'react';
import { SCREEN_META } from '../meta';
import { href } from '../../core/router';
import { ACTIVITY_INDEX } from '../../core/activity';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { SearchField } from '../../ds/Form';
import { Segmented } from '../../ds/Segmented';
import { Badge } from '../../ds/Badge';

const STATUS_FR: Record<string, { l: string; tone: string }> = {
  'existing-verified': { l: 'Existant vérifié', tone: 'success' }, target: { l: 'Cible', tone: 'info' }, dependency: { l: 'Dépendance à vérifier', tone: 'warning' }, 'out-of-scope': { l: 'Hors périmètre', tone: 'neutral' },
};
const STEPS = ['discover', 'prepare', 'check', 'go', 'track', 'finish', 'share'];

export default function Review() {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'screens' | 'activities'>('screens');
  const n = q.trim().toLowerCase();
  const groups = useMemo(() => {
    const m = new Map<string, typeof SCREEN_META>();
    for (const s of SCREEN_META) if (!n || `${s.id} ${s.titleFr} ${s.domain}`.toLowerCase().includes(n)) m.set(s.domain, [...(m.get(s.domain) ?? []), s]);
    return [...m.entries()];
  }, [n]);
  const states = SCREEN_META.reduce((a, s) => a + s.states.length, 0);
  return (
    <div className="screen" data-testid="review">
      <AppHeader title="Index de revue" />
      <div className="screen-scroll" style={{ paddingBottom: 40 }}>
        <LargeTitle title="Index de revue" sub={`${SCREEN_META.length} écrans · ${states} états · ${ACTIVITY_INDEX.count} activités`} eyebrow="Démo hors prod" />
        <div className="px4 stack gap3">
          <Segmented value={tab} onChange={(v) => setTab(v as typeof tab)} options={[{ id: 'screens', label: 'Écrans' }, { id: 'activities', label: 'Activités' }]} label="Vue" />
          <SearchField value={q} onChange={setQ} placeholder="Filtrer (id, titre, domaine)" />
        </div>
        {tab === 'screens' ? groups.map(([dom, list]) => (
          <section key={dom} className="l-section">
            <div className="l-section-title"><h2 className="t-headline" style={{ margin: 0 }}>{dom} · {list.length}</h2></div>
            <div className="l-group">
              {list.map((s) => (
                <div key={s.id} className="l-row" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 6 }} data-testid={`review-${s.id}`}>
                  <div className="row between gap2" style={{ width: '100%' }}>
                    <a href={href(s.id, s.params?.length ? [] : [], { reset: 1 })} className="t-headline" style={{ color: 'var(--ink)' }}>{s.titleFr}</a>
                    <Badge tone={STATUS_FR[s.status].tone as never}>{STATUS_FR[s.status].l}</Badge>
                  </div>
                  <span className="t-cap c2">#{s.id} · {s.kind}{s.repoRoute ? ` · dépôt ${s.repoRoute}` : ' · sans route dépôt'}</span>
                  <div className="row gap1 wrap">
                    {s.states.map((st) => <a key={st.id} className="l-chip" data-size="sm" href={href(s.id, [], { state: st.id })} data-testid={`review-${s.id}-${st.id}`}>{st.labelFr}</a>)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )) : ACTIVITY_INDEX.families.map((f) => (
          <section key={f.id} className="l-section">
            <div className="l-section-title"><h2 className="t-headline" style={{ margin: 0 }}>{f.labelFr} · {f.count}</h2></div>
            <div className="l-group">
              {ACTIVITY_INDEX.activities.filter((a) => a.family === f.id && (!n || `${a.id} ${a.labelFr}`.toLowerCase().includes(n))).map((a) => (
                <div key={a.id} className="l-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                  <a className="t-headline" style={{ color: 'var(--ink)' }} href={href('explorer', [], { activity: a.id, reset: 1 })}>{a.labelFr}</a>
                  <span className="t-cap c2">{a.id}</span>
                  <div className="row gap1 wrap">{STEPS.map((st) => <a key={st} className="l-chip" data-size="sm" href={href('activity', [a.id, st], { activity: a.id })}>{st}</a>)}</div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
