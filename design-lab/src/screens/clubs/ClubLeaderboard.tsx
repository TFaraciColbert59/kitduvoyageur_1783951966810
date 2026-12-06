/** club-leaderboard — planche 34.3 : classement du club, « Mon rang » recalculé (les points du défi n’entrent qu’après complétion). Réservé aux membres. */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { PEOPLE } from '../../data/people';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Icon } from '../../ds/Icon';
import { Avatar } from '../../ds/Identity';
import { Badge, DemoBadge } from '../../ds/Badge';
import { EmptyState } from '../../ds/States';
import { Button } from '../../ds/Button';
import { BOARD, MY_BASE_PTS, clubById, isMember, membersOf, myPoints, useClubs } from './data';
import { CThumb, useSimGate } from './local';
import type { ScreenProps } from '../types';

const pts = (n: number) => `${n.toLocaleString('fr-FR')} pts`;
const rankOf = (rows: { id: string; pts: number }[], id: string) => [...rows].sort((a, b) => b.pts - a.pts).findIndex((r) => r.id === id) + 1;

export default function ClubLeaderboard({ route }: ScreenProps) {
  const s = useDemo(); const sl = useClubs();
  const clubId = route.params[0] ?? 'club-vanoise';
  const club = clubById(clubId, sl.created);
  const gate = useSimGate();
  if (!club) return <div className="screen"><AppHeader title="Classement du club" /><div className="screen-scroll"><EmptyState icon="users" title="Club introuvable" testId="lb-missing" /></div></div>;
  const member = isMember(club.id, s.clubs);
  const rows = BOARD.map((r) => (r.id === 'u-tony' ? { ...r, pts: myPoints(sl.challenge) } : r)).sort((a, b) => b.pts - a.pts);
  const baseRank = rankOf(BOARD, 'u-tony'), rank = rankOf(rows, 'u-tony'), up = baseRank - rank;

  return (
    <div className="screen" data-testid="club-leaderboard">
      <AppHeader title="Classement du club" />
      <div className="screen-scroll">
        <LargeTitle title="Classement du club" sub={<DemoBadge>Données de démonstration</DemoBadge>} />
        <button type="button" className="cl-item cl-card" onClick={() => go('club-detail', [club.id])}>
          <CThumb seed={club.id} kind={club.kind} src={club.src} w={64} h={52} />
          <span className="cl-item-main"><span className="cl-item-t">{club.nameFr}</span><span className="cl-item-s">{membersOf(club, s.clubs)} membres · Défis · Sorties · Classement</span></span>
          <Icon name="chevron-right" size={18} className="l-row-chev" />
        </button>
        {gate ?? (!member ? <EmptyState icon="lock" title="Classement réservé aux membres" testId="lb-locked" action={<Button variant="secondary" onClick={() => go('club-detail', [club.id])}>Voir le club</Button>}>Rejoignez le club pour voir le classement et votre rang.</EmptyState>
          : sl.board.empty ? <EmptyState icon="trophy" title="Saison vide" testId="lb-empty" action={<Button variant="secondary" onClick={() => go('challenge-detail')}>Voir le défi en cours</Button>}>Aucun point cette saison. Terminez une sortie ou un défi pour ouvrir le classement.</EmptyState>
          : <>
            <div className="cl-stack"><div className="row gap2"><span className="l-chip"><Icon name="calendar" size={15} />Période : Saison 2026</span><span className="l-chip"><Icon name="trophy" size={15} />Défis : tous</span></div>
              <p className="t-cap c2" style={{ margin: '0 4px' }}>Autres périodes : pas encore disponibles dans la maquette.</p></div>
            <div className="l-card mt3" data-testid="my-rank" style={{ background: 'rgba(233,240,184,.2)' }}>
              <div className="row gap2 t-sub"><Icon name="medal" size={18} />Mon rang</div>
              <div className="row between mt2"><div className="row gap3"><Avatar id="u-tony" size={48} /><div><div className="t-headline">Tony</div><div className="t-sub" data-testid="my-rank-text">{rank}{rank === 1 ? 'er' : 'e'} · {pts(myPoints(sl.challenge))}</div></div></div>
                {up > 0 ? <Badge tone="success" icon="trending-up">+{up}</Badge> : <Badge tone="neutral">Stable</Badge>}</div>
              {sl.challenge.credited ? <p className="t-cap c2 mt2">Inclut +500 pts du défi « Tour des lacs alpins ».</p> : <p className="t-cap c2 mt2">Le défi en cours ne compte qu’une fois terminé ({MY_BASE_PTS.toLocaleString('fr-FR')} pts aujourd’hui).</p>}
            </div>
            <div className="cl-board mt3" role="table" aria-label="Classement">
              <div className="cl-board-head" role="row"><span role="columnheader">#</span><span role="columnheader">Membre</span><span role="columnheader">Points</span></div>
              {rows.map((r, i) => (
                <div key={r.id} className="cl-board-row" role="row" data-me={r.id === 'u-tony'} data-testid={`lb-${r.id}`}>
                  <span role="cell"><span className="cl-rank" data-m={i < 3 ? i + 1 : undefined}>{i + 1}</span></span>
                  <span role="cell" className="row gap2" style={{ minWidth: 0 }}><Avatar id={r.id} size={34} /><span className="ellipsis">{PEOPLE[r.id]?.nameFr.split(' ')[0]}{r.id === 'u-tony' ? ' (vous)' : ''}</span></span>
                  <span role="cell">{pts(r.pts)}</span>
                </div>))}
            </div>
          </>)}
      </div>
    </div>
  );
}
