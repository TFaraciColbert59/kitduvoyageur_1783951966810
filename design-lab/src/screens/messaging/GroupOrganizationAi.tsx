/**
 * Organisation du groupe : proposition de l'assistant LKDV (étiquette « Suggestion », cases NON cochées par défaut),
 * tâches du groupe, vote. Rien n'est appliqué sans action explicite ; l'accord du groupe n'est jamais simulé comme acquis.
 */
import { useDemo } from '../../core/store';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Checkbox } from '../../ds/Form';
import { EvidenceBadge, type Evidence } from '../../ds/Badge';
import { Banner } from '../../ds/Banner';
import { EmptyState, ErrorState } from '../../ds/States';
import { Icon } from '../../ds/Icon';
import { Thumb } from '../../ds/Thumb';
import { PEOPLE } from '../../data/people';
import { useMessaging } from './state';
import { GlassPanel } from './local';
import type { ScreenProps } from '../types';

const LINES: { id: string; labelFr: string; ev: Evidence; detail: string }[] = [
  { id: 'lig-itin', labelFr: 'Itinéraire : boucle de 12,4 km (≈ 4 h 30)', ev: 'recommended', detail: 'à valider par le groupe' },
  { id: 'lig-bivouac', labelFr: 'Bivouac : spot du lac', ev: 'unconfirmed', detail: 'règlement non sourcé' },
  { id: 'lig-kit', labelFr: 'Kit allégé : −1,2 kg (estimation)', ev: 'recommended', detail: 'estimation' },
];

export default function GroupOrganizationAi({ route }: ScreenProps) {
  const threadId = route.params[0] ?? 't-alpes';
  const s = useDemo();
  const ms = useMessaging();
  const offline = s.env.net === 'offline';
  const picked = LINES.filter((l) => ms.picks[l.id]);
  const locked = ms.applied;

  const setPick = (id: string, v: boolean) => useMessaging.getState().set((d) => { d.picks[id] = v; });
  const apply = () => {
    if (!picked.length || locked) return;
    useMessaging.getState().set((d) => { d.applied = true; });
    s.toast({ tone: 'info', textFr: 'Choix appliqué — en attente de l’accord du groupe' });
  };

  let proposal;
  if (ms.proposal === 'none') {
    proposal = (
      <EmptyState icon="sparkles" title="Pas encore de proposition" testId="proposal-empty"
        action={<Button variant="secondary" icon="sparkles" disabled={offline} onClick={() => useMessaging.getState().set((d) => { d.proposal = 'ready'; })} data-testid="proposal-ask">Demander une proposition</Button>}>
        {offline ? 'Hors ligne : la demande est impossible pour le moment.' : 'Démo : la proposition est simulée, pas générée à partir de données réelles.'}
      </EmptyState>
    );
  } else if (ms.proposal === 'error') {
    proposal = (
      <ErrorState title="Proposition indisponible" testId="proposal-error" retryLabel="Réessayer" onRetry={() => useMessaging.getState().set((d) => { d.proposal = 'ready'; })}>
        La proposition n’a pas pu être préparée. Votre organisation n’a rien changé.
      </ErrorState>
    );
  } else {
    proposal = (
      <GlassPanel testId="proposal" className="px4-inner">
        <div style={{ padding: '14px 14px 6px' }}>
          <div className="row gap2" style={{ display: 'flex' }}><Icon name="sparkles" size={20} /><span style={{ fontWeight: 700 }}>Proposition de l’assistant LKDV</span></div>
          <p className="t-sub c2" style={{ margin: '6px 0 0' }}>Calcul sur la météo, le niveau du groupe et vos préférences. Une suggestion n’est pas un fait : cochez seulement ce que le groupe retient.</p>
          <div style={{ marginTop: 6 }}><EvidenceBadge kind="recommended" detail="proposition non validée" /></div>
        </div>
        <fieldset disabled={locked} style={{ border: 0, margin: 0, padding: 0 }}>
          {LINES.map((l) => (
            <div key={l.id} className="row gap2" style={{ display: 'flex', padding: '8px 14px', minHeight: 56, alignItems: 'flex-start' }}>
              <Checkbox checked={!!ms.picks[l.id]} onChange={(v) => setPick(l.id, v)} label={`Retenir : ${l.labelFr}`} />
              <span style={{ minWidth: 0, paddingTop: 10 }}>
                <span style={{ display: 'block' }}>{l.labelFr}</span>
                <EvidenceBadge kind={l.ev} detail={l.detail} />
              </span>
            </div>
          ))}
        </fieldset>
      </GlassPanel>
    );
  }

  return (
    <div className="screen msg-screen" data-testid="group-organization-ai">
      <AppHeader title="Organisation" />
      <div className="screen-scroll">
        <LargeTitle title="Organisation du groupe" />
        <div className="px4 mt3" style={{ borderRadius: 22, overflow: 'hidden' }}>
          <Thumb seed={threadId} kind="mountain" w="100%" h={84} radius={22} label="Les Alpes · 12–15 juillet" />
        </div>
        {offline ? <div className="px4 mt3"><Banner tone="warning" title="Hors ligne">Les choix sont enregistrés sur l’appareil ; rien n’est envoyé au groupe.</Banner></div> : null}
        <div className="px4 mt3">{proposal}</div>

        {ms.proposal === 'ready' ? (
          <div className="px4 mt3">
            {locked ? (
              <Banner tone="info" title="Appliqué par vous, à confirmer">
                {picked.length} choix retenu{picked.length > 1 ? 's' : ''}. Accord du groupe : 1 voix sur 5 (la vôtre), rien n’est validé tant que les autres ne votent pas.
              </Banner>
            ) : (
              <Button block icon="check" disabled={!picked.length} onClick={apply} data-testid="apply-plan">Appliquer au voyage</Button>
            )}
          </div>
        ) : null}

        <div className="px4 mt4">
          <h3 className="t-eyebrow c2" style={{ margin: '0 0 8px' }}>Tâches ({ms.tasks.length})</h3>
          <GlassPanel testId="tasks">
            {ms.tasks.map((t) => (
              <div key={t.id} className="row gap2" style={{ display: 'flex', padding: '8px 14px', minHeight: 56 }}>
                <Checkbox checked={t.done} label={`Terminé : ${t.labelFr}`}
                  onChange={(v) => useMessaging.getState().set((d) => { const x = d.tasks.find((y) => y.id === t.id); if (x) x.done = v; })} />
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', textDecoration: t.done ? 'line-through' : 'none' }}>{t.labelFr}</span>
                  <span className="t-cap c2">{PEOPLE[t.ownerId]?.nameFr ?? 'Membre'}</span>
                </span>
              </div>
            ))}
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}
