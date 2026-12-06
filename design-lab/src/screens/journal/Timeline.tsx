/** notebook-timeline — « Carnet de voyage » (planche 32.1) : Chronologie / Récit / Souvenirs / Bilan, jours 1-4, étapes dépliables. */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Segmented } from '../../ds/Segmented';
import { Button } from '../../ds/Button';
import { Badge, EvidenceBadge } from '../../ds/Badge';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { Thumb } from '../../ds/Thumb';
import { Section, Row } from '../../ds/List';
import { KpiRow } from '../../ds/Data';
import { EmptyState, Skeleton } from '../../ds/States';
import { useJournal, jset } from './state';
import { DAYS, STEPS, MEMORIES } from './data';
import type { ScreenProps } from '../types';

export default function Timeline(_: ScreenProps) {
  const j = useJournal(); const s = useDemo();
  const mode = j.mode['notebook-timeline'];
  const steps = mode === 'empty' ? [] : STEPS.filter((x) => x.day === j.day);
  const memCount = MEMORIES.length + j.memories.length;
  return (
    <div className="screen" data-testid="notebook-timeline">
      <AppHeader title="Carnet de voyage" actions={<Badge tone="brand" icon="users">Collaboratif</Badge>} />
      <div className="screen-scroll">
        <div className="jr-stack" style={{ paddingTop: 10 }}>
          <p className="t-body" style={{ margin: '0 6px' }}>Les Alpes · 12 – 15 juillet</p>
          <Segmented label="Volets du carnet" value={j.timelineTab} onChange={(v) => jset((d) => { d.timelineTab = v; })}
            options={[{ id: 'chrono', label: 'Chronologie' }, { id: 'recit', label: 'Récit' }, { id: 'souvenirs', label: 'Souvenirs' }, { id: 'bilan', label: 'Bilan' }]} />
          {s.env.net === 'offline' ? <Banner tone="warning" icon="wifi-off" title="Hors ligne">Carnet disponible sur l’appareil. Les ajouts de vos co-voyageurs apparaîtront au retour du réseau.</Banner> : null}
          {mode === 'loading' ? <><Skeleton h={52} r={14} /><Skeleton h={54} r={16} /><Skeleton h={54} r={16} /></> : null}

          {j.timelineTab === 'chrono' && mode !== 'loading' ? (
            <>
              <div className="jr-days" role="group" aria-label="Jours du voyage">
                {DAYS.map((d) => <button key={d.n} type="button" className="jr-day" aria-pressed={j.day === d.n} onClick={() => jset((x) => { x.day = d.n; })} data-testid={`day-${d.n}`}><span>{d.labelFr}</span><small>{d.dateFr}</small></button>)}
              </div>
              {steps.length === 0 ? <EmptyState icon="calendar-days" title="Aucune étape ce jour-là" testId="timeline-empty" action={<Button variant="secondary" icon="plus" onClick={() => go('memory-add')}>Ajouter une étape</Button>}>Ajoutez un lieu, une photo ou une note pour ouvrir la journée.</EmptyState> : (
                <div className="jr-tl" role="list" aria-label={`Étapes du jour ${j.day}`}>
                  {steps.map((st) => {
                    const open = j.openStep === st.id && !!st.textFr;
                    return (
                      <div key={st.id} className="jr-step" role="listitem">
                        <span className="jr-tl-dot" aria-hidden />
                        <button type="button" aria-expanded={st.textFr ? open : undefined} onClick={() => (st.textFr ? jset((d) => { d.openStep = open ? '' : st.id; }) : go('memory-map'))} data-testid={`step-${st.id}`}>
                          <span className="jr-step-time">{st.timeFr}</span>
                          <Icon name={st.icon} size={20} stroke={1.5} />
                          <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 'calc(17px * var(--text-scale))' }}>{st.titleFr}</span>{st.subFr ? <span className="t-sub c2" style={{ display: 'block' }}>{st.subFr}</span> : null}</span>
                          <Icon name={open ? 'chevron-down' : 'chevron-right'} size={18} />
                        </button>
                        {open ? (
                          <div className="jr-step-body">
                            <p className="t-body" style={{ margin: 0 }}>{st.textFr}</p>
                            <div className="jr-photos" aria-label="Photos de l’étape"><Thumb seed="ph1" kind="lake" w="100%" h={150} radius={12} /><Thumb seed="ph2" kind="mountain" w="100%" h={72} radius={12} /><Thumb seed="ph3" kind="indoor" w="100%" h={72} radius={12} /></div>
                            <div className="row between mt2 c2 t-sub"><span className="row gap2"><Icon name="image" size={16} />{st.photos} photos</span><span className="row gap2"><Icon name="message-circle" size={16} />{st.comments} commentaires</span></div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
              <Button variant="secondary" icon="plus" block onClick={() => go('memory-add')} data-testid="add-step">Ajouter une étape</Button>
            </>
          ) : null}

          {j.timelineTab === 'recit' ? (
            <Section title="Récit collaboratif" footer="Le récit est écrit par vous et vos co-voyageurs. Rien n’est généré automatiquement ici.">
              <Row icon="file-text" title={j.story.title} sub={j.story.save === 'saved' ? `Enregistré à ${j.story.savedAtFr}` : j.story.save === 'failed' ? 'Échec de l’enregistrement' : 'Brouillon non enregistré'} onClick={() => go('story-editor')} testId="open-story" />
            </Section>
          ) : null}

          {j.timelineTab === 'souvenirs' ? (
            <Section title={`${memCount} souvenirs`} action={<Button variant="plain" size="sm" icon="map" onClick={() => go('memory-map')}>Carte</Button>}>
              {[...j.memories.map((m) => ({ ...m, photos: 1, kind: 'photo' as const })), ...MEMORIES].map((m) => <Row key={m.id} icon={m.kind === 'video' ? 'video' : 'image'} title={m.titleFr} sub={`${m.placeFr} · ${m.dateFr}`} onClick={() => go('memory-map')} />)}
            </Section>
          ) : null}

          {j.timelineTab === 'bilan' ? (
            <>
              <div className="jr-glass" style={{ padding: 12 }}><KpiRow items={[{ value: '4', label: 'jours' }, { value: '28', label: 'photos' }, { value: String(memCount), label: 'souvenirs' }]} /></div>
              <div className="row gap2 wrap"><EvidenceBadge kind="observed" detail="décompte de vos souvenirs" /></div>
              <Button icon="sparkles" block onClick={() => go('trip-retrospective')} data-testid="open-retro">Voir la rétrospective</Button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
