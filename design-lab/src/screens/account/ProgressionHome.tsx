/** Ma progression (planche 14.1) : niveau et XP, statistiques, badges, défi en cours, accès aux points. XP ≠ points (explication). */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { KpiRow, ProgressBar } from '../../ds/Data';
import { Banner } from '../../ds/Banner';
import { Avatar } from '../../ds/Identity';
import { EmptyState } from '../../ds/States';
import { Icon } from '../../ds/Icon';
import { ME } from '../../core/store';
import { useProgress } from './state';
import { HexBadge } from './local';

export default function ProgressionHome() {
  const s = useDemo();
  const p = useProgress();
  const empty = p.statAdventures === 0;
  const pct = Math.round((p.xp / p.nextXp) * 100);
  return (
    <div className="screen" data-testid="progression-home">
      <AppHeader />
      <div className="screen-scroll">
        <LargeTitle title="Ma progression" />
        {s.env.session === 'guest' ? <div className="px4 mt3"><Banner tone="info" title="Mode invité">Progression non synchronisée : rien n’est enregistré sur un compte.</Banner></div> : null}
        {s.env.net === 'offline' ? <div className="px4 mt3"><Banner tone="warning" title="Hors ligne">Affichage des dernières données reçues sur l’appareil.</Banner></div> : null}

        <div className="px4 mt3 stack gap3">
          <div className="l-card row gap3" style={{ alignItems: 'center' }}>
            <Avatar id={ME} size={56} />
            <div className="grow">
              <div className="t-headline">Tony</div>
              <div className="t-sub c2">Explorateur · Niveau {p.level}</div>
            </div>
          </div>

          <div className="l-card stack gap2">
            <div className="row gap3" style={{ alignItems: 'center' }}>
              <span aria-hidden style={{ width: 48, height: 48, display: 'grid', placeItems: 'center', clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)', background: 'var(--theme-forest-accent)' }}><Icon name="mountain" size={20} /></span>
              <div className="grow">
                <div className="t-headline">Niveau {p.level}</div>
                <div className="t-sub c2">{p.xp.toLocaleString('fr-FR').replace(/ | /g, ' ')} XP · prochain niveau à {p.nextXp.toLocaleString('fr-FR').replace(/ | /g, ' ')} XP</div>
              </div>
            </div>
            <ProgressBar value={pct} label={`Progression vers le niveau ${p.level + 1}`} />
            <p className="t-foot c2" style={{ margin: 0 }}>L’XP mesure votre niveau. Les points (monnaie d’échange) se gagnent avec les défis et les sorties : voir Mon portefeuille.</p>
          </div>

          <KpiRow testId="progress-kpi" items={[
            { value: `${p.statKm} km`, label: 'Parcours' },
            { value: String(p.statAdventures), label: 'Aventures' },
            { value: `${p.statDays} j`, label: 'D’activité' },
          ]} />
        </div>

        {empty ? (
          <EmptyState icon="footprints" title="Aucune aventure enregistrée" testId="progress-empty">Vos sorties enregistrées apparaîtront ici, avec vos badges et vos défis.</EmptyState>
        ) : (
          <>
            <Section title="Mes badges">
              <div className="row gap2" style={{ padding: '4px 16px 12px', overflowX: 'auto' }}>
                <HexBadge icon="tent" labelFr="Bivouac" />
                <HexBadge icon="mountain" labelFr="Sommet" />
                <HexBadge icon="trophy" labelFr="Défi" />
                <HexBadge icon="sunrise" labelFr="Lever" />
                <HexBadge icon="lock" labelFr="Verrouillé" locked />
              </div>
            </Section>
            <Section title="Mes défis">
              <Row icon="flag" title={p.challenge.labelFr} sub={`Parcourir ${p.challenge.goalKm} km`} value={`${p.challenge.km} / ${p.challenge.goalKm} km`}
                trailing={<div style={{ width: 90 }}><ProgressBar value={(p.challenge.km / p.challenge.goalKm) * 100} label="Avancement du défi" /></div>} testId="progress-challenge" />
            </Section>
            <Section title="Mon compte de points">
              <Row icon="wallet" title="Mon portefeuille" sub={`${s.points.toLocaleString('fr-FR').replace(/ | /g, ' ')} points`} onClick={() => go('points-rewards')} testId="progress-wallet" />
              <Row icon="clock" title="Historique d’activité" sub="Non construit dans cette maquette" />
            </Section>
          </>
        )}
      </div>
    </div>
  );
}
