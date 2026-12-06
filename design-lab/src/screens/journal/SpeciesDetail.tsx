/** species-detail — fiche espèce (planche 33.3). Les faits (protection, fréquence) sont d'une base de démo : étiquetés « À confirmer ». */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Button, IconButton } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { Thumb } from '../../ds/Thumb';
import { Section, Row } from '../../ds/List';
import { EvidenceBadge } from '../../ds/Badge';
import { EmptyState, Skeleton } from '../../ds/States';
import { useJournal, jset, speciesStat, decideObservation } from './state';
import { SPECIES } from './data';
import type { ScreenProps } from '../types';

export default function SpeciesDetail({ route }: ScreenProps) {
  const s = useDemo(); const j = useJournal();
  const mode = j.mode['species-detail'];
  const sp = mode === 'empty' ? undefined : SPECIES.find((x) => x.id === (route.params[0] ?? 'sp-mesange'));
  if (mode === 'loading') return <div className="screen"><AppHeader title="Espèce" /><div className="screen-scroll"><div className="jr-stack" style={{ paddingTop: 12 }}><Skeleton h={220} r={22} /><Skeleton h={28} w="60%" /><Skeleton h={80} /></div></div></div>;
  if (!sp) return <div className="screen"><AppHeader title="Espèce" /><div className="screen-scroll"><EmptyState icon="circle-help" title="Espèce introuvable" testId="species-missing" action={<Button variant="secondary" onClick={() => go('discoveries-collection')}>Voir ma collection</Button>}>Cette fiche n’existe pas dans la base de démonstration.</EmptyState></div></div>;
  const st = speciesStat(sp, s.observations);
  const saved = j.savedSpecies.includes(sp.id);
  const inCollection = st.done;
  return (
    <div className="screen" data-testid="species-detail">
      <AppHeader title={sp.nameFr} actions={<IconButton icon={saved ? 'bookmark-check' : 'bookmark'} label={saved ? 'Retirer des espèces enregistrées' : 'Enregistrer cette espèce'} variant="glass" onClick={() => jset((d) => { d.savedSpecies = saved ? d.savedSpecies.filter((x) => x !== sp.id) : [...d.savedSpecies, sp.id]; })} data-testid="save-species" />} />
      <div className="screen-scroll">
        <div className="jr-stack" style={{ paddingTop: 10 }}>
          <div className="jr-hero" aria-hidden={false}><Thumb seed={sp.id} kind={sp.kind} w="100%" h={230} label={`Illustration générative : ${sp.nameFr}`} /></div>
          <div><h1 className="t-large" style={{ margin: '6px 4px 0' }}>{sp.nameFr}</h1><p className="t-body" style={{ margin: '0 4px', fontStyle: 'italic' }}>{sp.latin}</p></div>
          <div className="row gap2 wrap"><span className="jr-pill"><Icon name={sp.group === 'Oiseau' ? 'bird' : sp.group === 'Plante' ? 'leaf' : 'mountain'} size={16} />{sp.group}</span><span className="jr-pill"><Icon name="calendar" size={16} />{sp.presenceFr}</span><span className="jr-pill"><Icon name="signal" size={16} />{sp.frequencyFr}</span></div>
          <p className="t-body" style={{ margin: '0 4px' }}>{sp.descFr}</p>
          {st.pending.map((o) => (
            <Banner key={o.id} tone="warning" icon="circle-help" title={`Observation à confirmer · confiance ${Math.round(o.confidence * 100)} %`} testId="pending-obs"
              actions={<span className="row gap2"><Button size="sm" onClick={() => { decideObservation(o.id, 'confirmed'); s.toast({ tone: 'success', textFr: `${sp.nameFr} confirmée par vous` }); }} data-testid="obs-confirm">Confirmer</Button><Button size="sm" variant="secondary" onClick={() => { decideObservation(o.id, 'rejected'); s.toast({ tone: 'info', textFr: 'Observation rejetée' }); }} data-testid="obs-reject">Rejeter</Button></span>}>{o.atFr} : identifiée automatiquement, jamais confirmée sans vous.</Banner>
          ))}
          <Section><Row icon="image" title="Habitat" sub={sp.habitatFr} /><Row icon="shield-check" title="Protection" sub={<>{sp.protectionFr}<br /><EvidenceBadge kind="unconfirmed" detail="base de démo" /></>} /><Row icon="info" title="À savoir" sub={sp.infoFr} /></Section>
          <Section title="Dans mes collections"><Row icon={inCollection ? 'circle-check' : 'circle-help'} title={sp.group === 'Oiseau' ? 'Oiseaux des Alpes' : 'Flore des Alpes'} sub={inCollection ? `${st.count} observation${st.count > 1 ? 's' : ''} confirmée${st.count > 1 ? 's' : ''}` : 'Pas encore confirmée par vous'} onClick={() => go('discoveries-collection')} /></Section>
          <Button icon="plus" block onClick={() => go('observation-add', [], { query: { species: sp.id } })} data-testid="add-observation">Ajouter une observation</Button>
        </div>
      </div>
    </div>
  );
}
