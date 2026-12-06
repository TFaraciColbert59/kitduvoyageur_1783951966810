/** Mes points LKDV (planche 34.4). Solde = store global. Un défi non terminé ne crédite rien ; l'échange est simulé. */
import { useDemo } from '../../core/store';
import { transition } from '../../core/transition';
import { CHALLENGE, useProgress } from './state';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { Button } from '../../ds/Button';
import { ProgressBar } from '../../ds/Data';
import { Thumb } from '../../ds/Thumb';
import { Icon } from '../../ds/Icon';

const REWARDS = [
  { id: 'gourde', labelFr: 'Gourde LKDV (750 ml)', cost: 2500, kind: 'product' as const, seed: 'gourde' },
  { id: 'casquette', labelFr: 'Casquette LKDV', cost: 1800, kind: 'product' as const, seed: 'casquette' },
];
const fmt = (n: number) => n.toLocaleString('fr-FR').replace(/ | /g, ' ');

export default function PointsRewards() {
  const s = useDemo();
  const p = useProgress();
  const ch = p.challenge;
  const reachable = ch.km >= ch.goalKm;
  const gained = p.ledger.reduce((a, e) => a + e.pts, 0);

  const claim = () => {
    let st = ch.state;
    if (reachable) st = transition(CHALLENGE, st, 'REACH', 'challenge') ?? st;
    const next = transition(CHALLENGE, st, 'CLAIM', 'challenge');
    if (!next) {
      s.toast({ tone: 'warning', textFr: `Défi non terminé : ${ch.goalKm - ch.km} km restants. Rien n’est crédité.` });
      return;
    }
    useProgress.getState().set((d) => {
      d.challenge.state = next;
      d.ledger.unshift({ id: `ch-${ch.labelFr}`, labelFr: `Défi : ${ch.labelFr}`, pts: ch.rewardPts, atFr: 'aujourd’hui' });
    });
    s.set((d) => { d.points += ch.rewardPts; });
    s.toast({ tone: 'success', textFr: `+${ch.rewardPts} points crédités` });
  };

  const redeem = (id: string, label: string, cost: number) => {
    if (s.points < cost) {
      s.toast({ tone: 'danger', textFr: `Points insuffisants : il manque ${fmt(cost - s.points)} pts` });
      return;
    }
    s.set((d) => { d.points -= cost; });
    useProgress.getState().set((d) => { d.redeemed.unshift(id); });
    s.toast({ tone: 'success', textFr: `Échange enregistré (simulé) : ${label}` });
  };

  const claimed = ch.state === 'claimed';
  return (
    <div className="screen" data-testid="points-rewards">
      <AppHeader title="Mes points LKDV" />
      <div className="screen-scroll">
        <LargeTitle title="Mes points LKDV" sub="Cumulés grâce à mes aventures, défis et club." />
        <div className="px4 mt3 stack gap3">
          <div className="l-card row between" style={{ alignItems: 'center' }} aria-live="polite">
            <div>
              <div className="t-cap c2">Solde</div>
              <div className="t-title2 t-num" data-testid="points-balance">{fmt(s.points)} points</div>
            </div>
            <Button variant="glass" size="sm" icon="gift" onClick={() => document.getElementById('echange')?.scrollIntoView()}>Échanger</Button>
          </div>
          <div className="row gap2">
            <div className="l-card stack gap1 grow"><span className="t-cap c2">Gagnés (historique)</span><b className="t-num">+{fmt(gained)} pts</b></div>
            <div className="l-card stack gap1 grow"><span className="t-cap c2">Défis réussis</span><b className="t-num">{claimed ? 1 : 0}</b></div>
          </div>
        </div>

        <Section title="Défi en cours" footer={reachable ? 'Défi terminé : vous pouvez réclamer les points.' : 'Les points ne sont crédités qu’à la fin du défi.'}>
          <div className="l-card stack gap2" style={{ margin: '0 0 0' }} data-testid="points-challenge">
            <div className="row between"><b>{ch.labelFr}</b><span className="t-num c2">{ch.km} / {ch.goalKm} km</span></div>
            <ProgressBar value={(ch.km / ch.goalKm) * 100} label="Avancement du défi" />
            <div className="row gap2" style={{ alignItems: 'center' }}>
              {claimed ? <><Icon name="circle-check" size={18} /><span>Défi réclamé · {ch.rewardPts} pts crédités</span></>
                : reachable ? <span>Défi terminé · {ch.rewardPts} pts à réclamer</span>
                  : <span className="c2">Encore {ch.goalKm - ch.km} km · {ch.rewardPts} pts à la clé (rien crédité)</span>}
            </div>
            {claimed ? null : <Button block variant="primary" icon="gift" onClick={claim} disabled={!reachable} data-testid="points-claim">{reachable ? `Réclamer ${ch.rewardPts} points` : 'Réclamer (défi non terminé)'}</Button>}
          </div>
        </Section>

        <Section title="Historique">
          {p.ledger.map((e) => <Row key={e.id} icon="trophy" title={e.labelFr} sub={e.atFr} value={<span className="t-num">+{e.pts} pts</span>} />)}
        </Section>

        <div id="echange">
          <Section title="Échanger mes points" footer="Échange simulé : aucune commande n’est passée dans cette maquette.">
            <div className="row gap2 px4" style={{ flexWrap: 'wrap' }}>
              {REWARDS.map((r) => {
                const short = s.points < r.cost;
                return (
                  <div key={r.id} className="l-card stack gap2 grow" style={{ minWidth: 150 }} data-testid={`reward-${r.id}`}>
                    <Thumb seed={r.seed} kind={r.kind} w="100%" h={72} label={r.labelFr} />
                    <b>{r.labelFr}</b>
                    <span className="t-num c2">{fmt(r.cost)} pts</span>
                    <Button size="sm" variant="secondary" disabled={short} onClick={() => redeem(r.id, r.labelFr, r.cost)}>{short ? `Il manque ${fmt(r.cost - s.points)} pts` : 'Échanger'}</Button>
                  </div>
                );
              })}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
