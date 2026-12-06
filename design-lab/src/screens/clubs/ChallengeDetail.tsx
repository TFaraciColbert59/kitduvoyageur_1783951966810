/** challenge-detail — planche 34.2 « Tour des lacs alpins » : progression n/5. AUCUN point crédité avant complétion ; à 5/5, 500 points crédités une seule fois. Validation par trace GPS = simulée. */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { ProgressBar } from '../../ds/Data';
import { Banner } from '../../ds/Banner';
import { Badge } from '../../ds/Badge';
import { Icon } from '../../ds/Icon';
import { CHALLENGE_PTS, LAKES, challengeDone, myPoints, useClubs } from './data';
import { CThumb, OfflineNote, blockedReason, refuse, useSimGate } from './local';
import type { ScreenProps } from '../types';

export default function ChallengeDetail(_: ScreenProps) {
  const s = useDemo(); const ch = useClubs((x) => x.challenge);
  const gate = useSimGate();
  const n = ch.done.length, total = LAKES.length, done = challengeDone(ch);
  const next = LAKES.find((l) => !ch.done.includes(l.id));

  const validate = (id: string) => {
    const b = blockedReason(); if (b) return refuse(b);
    if (ch.done.includes(id)) return refuse('Ce lac est déjà validé.');
    const will = ch.done.length + 1 >= LAKES.length;
    useClubs.getState().set((d) => { d.challenge.done.push(id); if (d.challenge.done.length >= LAKES.length && !d.challenge.credited) d.challenge.credited = true; });
    s.toast(will ? { tone: 'success', textFr: `Défi terminé : +${CHALLENGE_PTS} points crédités` } : { tone: 'success', textFr: `Lac validé (${ch.done.length + 1}/${total}). Aucun point avant la fin du défi.` });
  };

  return (
    <div className="screen" data-testid="challenge-detail" data-done={n}>
      <AppHeader title="Défi" />
      <div className="screen-scroll">
        <div className="cl-chips"><span className="l-chip"><Icon name="trophy" size={15} />Défi</span><Badge tone={done ? 'success' : 'neutral'}>{done ? 'Terminé' : 'En cours'}</Badge></div>
        <h1 className="t-title1" style={{ margin: '0 6px' }}>Tour des lacs alpins</h1>
        <p className="t-sub row gap2" style={{ margin: '6px 6px 0' }}><Icon name="calendar" size={15} /><span>Jusqu’au 31 août 2026</span></p>
        <p className="cl-lead mt2">Découvrez {total} lacs d’altitude en montagne et validez le défi pour gagner {CHALLENGE_PTS} points.</p>
        {gate ?? <>
          <div className="l-card" data-testid="challenge-progress">
            <div className="row between"><b>Progression</b><span data-testid="challenge-count" aria-live="polite">{n} / {total} lacs</span></div>
            <div className="mt2"><ProgressBar value={Math.round((n / total) * 100)} label={`Progression du défi : ${n} sur ${total}`} /></div>
            <p className="t-cap c2 mt2" data-testid="challenge-points" role="status">{done ? `+${CHALLENGE_PTS} points crédités à la complétion (total ${myPoints(ch).toLocaleString('fr-FR')} pts).` : `${CHALLENGE_PTS} points seront crédités uniquement à ${total}/${total}. Points déjà crédités par ce défi : 0.`}</p>
          </div>
          <OfflineNote what="La validation d’un lac" />
          <div className="l-group mt3" data-testid="lake-list">{LAKES.map((l) => { const ok = ch.done.includes(l.id); return (
            <div key={l.id} className="cl-lake" data-testid={`lake-${l.id}`} data-done={ok}>
              <span className="cl-tick" data-done={ok} aria-hidden>{ok ? <Icon name="check" size={18} /> : null}</span>
              <CThumb seed={l.id} kind="lake" w={48} h={40} />
              <div style={{ flex: 1, minWidth: 0 }}><div className="t-headline ellipsis">{l.nameFr}</div><div className="t-cap c2">{ok ? `Validé · ${l.sub}` : l.sub}</div></div>
              {ok ? <span className="sr-only">Validé</span> : <Button size="sm" variant="secondary" onClick={() => validate(l.id)} data-testid={`validate-${l.id}`}>Valider</Button>}
            </div>); })}</div>
          <p className="t-foot c2 mt2">Validation par trace GPS d’une sortie terminée : simulée dans la maquette (dépendance : enregistrement de trace, à vérifier).</p>
          {done ? <div className="mt3"><Banner tone="success" title="Défi terminé" testId="challenge-complete">Vos {CHALLENGE_PTS} points sont crédités. Voyez votre rang dans le classement du club.</Banner></div> : null}
          <div className="cl-cta">
            {done ? <Button variant="primary" icon="trophy" onClick={() => go('club-leaderboard')} data-testid="challenge-cta">Voir le classement</Button>
              : <Button variant="primary" icon="flag" onClick={() => go('explorer')} data-testid="challenge-cta">Continuer le défi</Button>}
            {!done && next ? <span className="t-cap c2" style={{ textAlign: 'center' }}>Prochain lac : {next.nameFr}</span> : null}
          </div>
        </>}
      </div>
    </div>
  );
}
