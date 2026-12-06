/** discoveries-collection — « Mes découvertes » (planche 13.4). Compteur et anneaux dérivés de s.observations : une espèce n'est « confirmée » que si l'utilisateur l'a confirmée. */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Chip, ChipRow } from '../../ds/Chip';
import { SearchField } from '../../ds/Form';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { EmptyState, ErrorState, Skeleton } from '../../ds/States';
import { useJournal, jset, speciesStat, collectionCount, retryMode } from './state';
import { SPECIES, GROUPS, groupMatch } from './data';
import { Ring, SpeciesThumb } from './local';
import type { ScreenProps } from '../types';

export default function Discoveries(_: ScreenProps) {
  const s = useDemo(); const j = useJournal();
  const mode = j.mode['discoveries-collection'];
  const total = mode === 'empty' ? 0 : collectionCount(s.observations);
  const rows = mode === 'empty' ? [] : SPECIES.map((sp) => ({ sp, st: speciesStat(sp, s.observations) })).filter((r) => r.st.visible && groupMatch(j.groupFilter, r.sp) && (!j.query || r.sp.nameFr.toLowerCase().includes(j.query.toLowerCase())));
  return (
    <div className="screen" data-testid="discoveries-collection">
      <AppHeader title="Mes découvertes" actions={<Button size="sm" variant="glass" icon="camera" onClick={() => go('species-identify-camera')} data-testid="identify">Identifier</Button>} />
      <div className="screen-scroll">
        <div className="jr-stack" style={{ paddingTop: 10 }}>
          {s.env.net === 'offline' ? <Banner tone="warning" icon="wifi-off" title="Hors ligne">Votre collection est consultable ; les nouvelles observations seront synchronisées plus tard.</Banner> : null}
          {s.env.session === 'guest' ? <Banner tone="info" icon="lock" title="Mode invité">Les observations ne sont pas enregistrées sur un compte.</Banner> : null}
          {mode === 'loading' ? <><Skeleton h={84} r={22} /><Skeleton h={44} r={22} /><Skeleton h={72} r={16} /><Skeleton h={72} r={16} /></> : null}
          {mode === 'error' ? <ErrorState title="Collection indisponible" onRetry={() => retryMode('discoveries-collection')} testId="collection-error">Impossible de charger vos découvertes. Rien n’a été supprimé.</ErrorState> : null}
          {mode !== 'loading' && mode !== 'error' ? (
            <>
              <div className="jr-glass" style={{ padding: 14 }}>
                <div className="row between"><span className="row gap3"><Icon name="leaf" size={28} stroke={1.4} /><span><span className="t-headline" style={{ display: 'block' }}>Ma collection</span><span className="t-sub c2" data-testid="count-label">{total} espèces confirmées</span></span></span><span className="t-headline" data-testid="count">{total} / 100</span></div>
                <div className="jr-progbar mt2" role="progressbar" aria-valuenow={total} aria-valuemin={0} aria-valuemax={100} aria-label="Progression de la collection"><i style={{ width: `${total}%` }} /></div>
              </div>
              <SearchField value={j.query} onChange={(v) => jset((d) => { d.query = v; })} placeholder="Rechercher une espèce" label="Rechercher une espèce" />
              <ChipRow label="Filtrer par groupe">{GROUPS.map((g) => <Chip key={g} label={g} pressed={j.groupFilter === g} onToggle={() => jset((d) => { d.groupFilter = g; })} icon={g === 'Animaux' ? 'dog' : g === 'Plantes' ? 'leaf' : g === 'Oiseaux' ? 'bird' : undefined} data-testid={`grp-${g}`} />)}</ChipRow>
              {rows.length === 0 ? (
                <EmptyState icon="leaf" title={mode === 'empty' ? 'Aucune découverte' : 'Aucune espèce trouvée'} testId="collection-empty" action={<Button variant="secondary" icon="camera" onClick={() => go('species-identify-camera')}>Identifier une espèce</Button>}>{mode === 'empty' ? 'Photographiez une plante, un animal ou un oiseau pour démarrer votre collection.' : 'Modifiez la recherche ou le filtre.'}</EmptyState>
              ) : (
                <div className="jr-glass" role="list" aria-label="Espèces observées">
                  {rows.map(({ sp, st }) => (
                    <button key={sp.id} type="button" role="listitem" className="jr-sprow" onClick={() => go('species-detail', [sp.id])} data-testid={`sp-${sp.id}`}>
                      <SpeciesThumb seed={sp.id} kind={sp.kind} size={56} />
                      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 'calc(17px * var(--text-scale))' }}>{sp.nameFr}</span><span className="t-sub c2" style={{ display: 'block' }}>{sp.group}{st.pending.length ? ' · à confirmer' : ''}</span></span>
                      <span className="t-sub">{st.count} obs.</span>
                      <Ring done={st.done} label={st.done ? 'Confirmée' : 'Non confirmée'} />
                      <Icon name="chevron-right" size={18} className="l-row-chev" />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
