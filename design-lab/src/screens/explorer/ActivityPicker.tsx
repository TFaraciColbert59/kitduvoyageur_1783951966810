/** Sélecteur d'activité : 88 profils canoniques groupés par famille, recherche. Change réellement le profil actif (carte, filtres, KPIs). */
import { useState } from 'react';
import { useDemo } from '../../core/store';
import { back } from '../../core/router';
import { ACTIVITY_INDEX } from '../../core/activity';
import { Sheet } from '../../ds/Sheet';
import { SearchField } from '../../ds/Form';
import { Section, Row } from '../../ds/List';
import { EmptyState } from '../../ds/States';

export default function ActivityPicker() {
  const s = useDemo();
  const [q, setQ] = useState('');
  const n = q.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const match = (a: { id: string; labelFr: string }) => !n || a.labelFr.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').includes(n) || a.id.includes(n);
  const fams = ACTIVITY_INDEX.families.map((f) => ({ f, items: ACTIVITY_INDEX.activities.filter((a) => a.family === f.id && match(a)) })).filter((x) => x.items.length);
  return (
    <Sheet label="Choisir une activité" detents={['large']} modal onClose={() => back('explorer')} testId="activity-picker">
      <h2 className="t-title2" style={{ margin: '0 0 8px' }}>Activité</h2>
      <SearchField value={q} onChange={setQ} placeholder="Rechercher parmi 88 activités" />
      {fams.length === 0 ? <EmptyState icon="search" title="Aucune activité">Essayez un autre mot.</EmptyState> : fams.map(({ f, items }) => (
        <Section key={f.id} title={`${f.labelFr} · ${items.length}`}>
          {items.map((a) => <Row key={a.id} title={a.labelFr} sub={a.id} value={a.id === s.activityId ? 'Actif' : undefined} testId={`pick-${a.id}`} chevron={false}
            onClick={() => { s.setActivity(a.id); back('explorer'); }} />)}
        </Section>
      ))}
    </Sheet>
  );
}
