/** memory-add — « Ajouter un souvenir » (planche 13.2). Enregistre réellement dans la tranche journal ; lieu obligatoire. */
import { useState } from 'react';
import { useDemo } from '../../core/store';
import { back } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Button, IconButton } from '../../ds/Button';
import { TextField, TextArea } from '../../ds/Form';
import { Thumb } from '../../ds/Thumb';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { useJournal, jset } from './state';
import type { ScreenProps } from '../types';

const VIS = [{ id: 'private', l: 'Privé (moi uniquement)', i: 'lock' }, { id: 'friends', l: 'Amis du carnet', i: 'users' }, { id: 'public', l: 'Public', i: 'globe' }] as const;

import { useKbPad } from './local';
export default function MemoryAdd(_: ScreenProps) {
  const kbPad = useKbPad(); const j = useJournal(); const s = useDemo(); const m = j.memDraft;
  const [err, setErr] = useState('');
  const offline = s.env.net === 'offline';
  const save = () => {
    if (!m.placeFr.trim()) { setErr('Indiquez un lieu pour situer ce souvenir.'); return; }
    jset((d) => { d.memories.unshift({ id: `mem-${d.memories.length + 1}`, titleFr: d.memDraft.noteFr.slice(0, 40) || 'Souvenir', placeFr: d.memDraft.placeFr, dateFr: d.memDraft.dateFr }); d.memDraft.saved = true; });
    s.toast({ tone: 'success', textFr: offline ? 'Souvenir enregistré sur l’appareil — synchronisation au retour du réseau' : 'Souvenir ajouté au carnet' });
    back('notebook-timeline');
  };
  return (
    <div className="screen" data-testid="memory-add">
      <AppHeader title="Ajouter un souvenir" />
      <div className="screen-scroll" style={kbPad}>
        <div className="jr-stack" style={{ paddingTop: 12 }}>
          {m.hasPhoto ? (
            <div className="jr-glass" style={{ padding: 8, position: 'relative' }}>
              <Thumb seed="roselend" kind="lake" w="100%" h={190} radius={16} label="Photo du souvenir : lac de montagne" />
              <span style={{ position: 'absolute', top: 14, right: 14 }}><IconButton icon="trash" label="Retirer la photo" variant="glass" onClick={() => jset((d) => { d.memDraft.hasPhoto = false; })} data-testid="remove-photo" /></span>
            </div>
          ) : <Button variant="secondary" icon="image" block onClick={() => jset((d) => { d.memDraft.hasPhoto = true; })} data-testid="add-photo">Choisir une photo</Button>}
          {offline ? <Banner tone="warning" icon="wifi-off" title="Hors ligne">Le souvenir sera gardé sur l’appareil puis synchronisé.</Banner> : null}
          <div className="jr-glass" style={{ padding: 12 }}>
            <TextField label="Lieu" value={m.placeFr} error={err || undefined} onChange={(e) => { setErr(''); jset((d) => { d.memDraft.placeFr = e.target.value; }); }} data-testid="mem-place" />
            <TextField label="Date" value={m.dateFr} onChange={(e) => jset((d) => { d.memDraft.dateFr = e.target.value; })} />
            <TextArea label="Note (facultative)" value={m.noteFr} maxLength={200} rows={3} onChange={(e) => jset((d) => { d.memDraft.noteFr = e.target.value; })} hint={`${m.noteFr.length} / 200`} data-testid="mem-note" />
          </div>
          <div className="jr-glass" style={{ padding: 12 }} role="radiogroup" aria-label="Visibilité">
            <div className="t-headline" style={{ marginBottom: 8 }}>Visibilité</div>
            <div className="jr-privacy">
              {VIS.map((v) => <button key={v.id} type="button" role="radio" aria-checked={m.visibility === v.id} onClick={() => jset((d) => { d.memDraft.visibility = v.id; })}><Icon name={v.i} size={18} /><span>{v.l}</span></button>)}
            </div>
            {m.visibility === 'public' ? <p className="t-foot c2" style={{ margin: '8px 0 0' }}>Visible hors du carnet : le lieu exact de la photo sera arrondi.</p> : null}
          </div>
          <Button icon="check" block onClick={save} onMouseDown={(e) => e.preventDefault()} data-testid="mem-save">Enregistrer</Button>
        </div>
      </div>
    </div>
  );
}
