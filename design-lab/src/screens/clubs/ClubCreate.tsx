/** club-create — planche 30.2 : nom*, courte description (n/120), thématique, localisation, confidentialité (radios), « Créer le club ». Création simulée (aucun serveur). */
import { useState } from 'react';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Icon } from '../../ds/Icon';
import { TextField, TextArea } from '../../ds/Form';
import { Banner } from '../../ds/Banner';
import { CLUBS, useClubs, type Club } from './data';
import { FieldPanel, OfflineNote, Radio, Select, blockedReason, refuse, CThumb } from './local';
import type { ScreenProps } from '../types';

const THEMES = ['Randonnée', 'Trail', 'Alpinisme', 'Raquettes', 'Vélo', 'Kayak'].map((x) => ({ id: x, label: x }));
const PLACES: Record<string, { label: string; coord: [number, number] }> = { alpes: { label: 'Alpes', coord: [6.5, 45.5] }, vanoise: { label: 'Pralognan-la-Vanoise', coord: [6.7236, 45.3825] }, annecy: { label: 'Annecy', coord: [6.1294, 45.8992] }, chamonix: { label: 'Chamonix', coord: [6.8694, 45.9237] } };

export default function ClubCreate(_: ScreenProps) {
  const s = useDemo(); const sl = useClubs();
  const [name, setName] = useState(''), [desc, setDesc] = useState(''), [theme, setTheme] = useState('Randonnée'), [place, setPlace] = useState('alpes'), [priv, setPriv] = useState<'public' | 'private'>('public');
  const [tried, setTried] = useState(false);
  const blocked = blockedReason();
  const dup = [...CLUBS, ...sl.created].some((c) => c.nameFr.trim().toLowerCase() === name.trim().toLowerCase());
  const nameErr = tried && !name.trim() ? 'Le nom du club est obligatoire.' : dup && name.trim() ? 'Un club porte déjà ce nom.' : undefined;
  const descErr = tried && !desc.trim() ? 'Ajoutez une courte description.' : undefined;

  const submit = () => {
    setTried(true);
    if (blocked) return refuse(blocked);
    if (!name.trim() || !desc.trim() || dup) return;
    const id = `club-new-${sl.seq}`;
    const club: Club = { id, nameFr: name.trim(), activityFr: theme, placeFr: PLACES[place].label, coord: PLACES[place].coord, privacy: priv, members: 0, perMonthFr: '—', bioFr: desc.trim(), kind: 'mountain', organizerId: 'u-tony' };
    useClubs.getState().set((d) => { d.created.push(club); d.seq += 1; });
    s.set((d) => { d.clubs.joined.push(id); d.clubs.role[id] = 'organisateur'; });
    s.toast({ tone: 'success', textFr: `Club « ${club.nameFr} » créé (démo, local à l’appareil)` });
    go('club-detail', [id], { replace: true });
  };

  return (
    <div className="screen" data-testid="club-create">
      <AppHeader title="Créer un club" />
      <div className="screen-scroll">
        <LargeTitle title="Créer un club" sub="Rassemblez des voyageurs qui partagent vos envies d’aventure." />
        <div className="cl-stack">
          <OfflineNote what="La création d’un club" />
          <div className="cl-panel">
            <button type="button" className="cl-th" style={{ width: 96, height: 96, position: 'relative', border: 0, padding: 0, flex: 'none' }} aria-label="Choisir une photo (dépendance : sélecteur de photos, à vérifier)" onClick={() => s.toast({ tone: 'info', textFr: 'Sélecteur de photos : dépendance native (à vérifier)' })}>
              <CThumb seed="club-new" kind="mountain" w="100%" h="100%" /><span style={{ position: 'absolute', right: 6, bottom: 6, width: 30, height: 30, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'var(--glass-strong)' }}><Icon name="camera" size={16} /></span>
            </button>
            <div className="cl-panel-body"><TextField label="Nom du club *" value={name} onChange={(e) => setName(e.target.value)} placeholder="Alpes Aventure" maxLength={40} error={nameErr} data-testid="club-name" /></div>
          </div>
          <div className="cl-panel"><div className="cl-panel-body"><TextArea label="Courte description *" value={desc} onChange={(e) => setDesc(e.target.value.slice(0, 120))} placeholder="Randonnée, bivouac et nature dans les Alpes." data-testid="club-desc" />
            <div className="cl-count" aria-live="polite">{desc.length} / 120</div>{descErr ? <span className="l-error"><Icon name="circle-alert" size={14} />{descErr}</span> : null}</div></div>
          <FieldPanel icon="mountain" label="Thématique"><Select label="Thématique" value={theme} onChange={setTheme} options={THEMES} /></FieldPanel>
          <FieldPanel icon="map-pin" label="Localisation principale"><Select label="Localisation principale" value={place} onChange={setPlace} options={Object.entries(PLACES).map(([id, p]) => ({ id, label: p.label }))} /></FieldPanel>
        </div>
        <h2 className="t-headline mt3" style={{ margin: '16px 6px 8px' }}>Confidentialité</h2>
        <div className="cl-stack" role="radiogroup" aria-label="Confidentialité">
          <Radio name="priv" checked={priv === 'public'} onChange={() => setPriv('public')} title="Club public" sub="Visible dans la recherche, ouvert à tous" />
          <Radio name="priv" checked={priv === 'private'} onChange={() => setPriv('private')} title="Club privé" sub="Invisible, sur invitation uniquement" />
        </div>
        {tried && (dup || !name.trim() || !desc.trim()) ? <div className="mt3"><Banner tone="danger" title="Formulaire incomplet">Corrigez les champs signalés pour créer le club.</Banner></div> : null}
        <div className="cl-cta"><Button variant="primary" onClick={submit} disabled={!!blocked} data-testid="club-submit">Créer le club</Button>
          <span className="t-cap c2" style={{ textAlign: 'center' }}>Démo : le club est créé localement, sans serveur.</span></div>
      </div>
    </div>
  );
}
