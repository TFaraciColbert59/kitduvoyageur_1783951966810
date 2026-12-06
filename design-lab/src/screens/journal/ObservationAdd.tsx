/** observation-add — « Ajouter une observation » (planche 33.4). Défaut de confidentialité = Privée (la planche montre Publique) ; position floutée. */
import { useEffect, useState } from 'react';
import { useDemo } from '../../core/store';
import { back } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { TextField, TextArea } from '../../ds/Form';
import { Chip, ChipRow } from '../../ds/Chip';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { Thumb } from '../../ds/Thumb';
import { Sheet } from '../../ds/Sheet';
import { Row } from '../../ds/List';
import { useJournal, jset } from './state';
import { SPECIES } from './data';
import type { ScreenProps } from '../types';

const PRIV = [{ id: 'public', l: 'Publique', s: '(Atlas LKDV)', i: 'globe' }, { id: 'shared', l: 'Partagée', s: '(mes contacts)', i: 'users' }, { id: 'private', l: 'Privée', s: '(moi seul)', i: 'lock' }] as const;
import { useKbPad } from './local';
export default function ObservationAdd({ route }: ScreenProps) {
  const kbPad = useKbPad(); const j = useJournal(); const s = useDemo(); const o = j.obs;
  const [pick, setPick] = useState(false); const [err, setErr] = useState('');
  const q = route.query.species;
  useEffect(() => { const sp = q ? SPECIES.find((x) => x.id === q) : undefined; if (sp) jset((d) => { d.obs.speciesId = sp.id; d.obs.speciesFr = sp.nameFr; }); }, [q]);
  const cur = SPECIES.find((x) => x.id === o.speciesId);
  const name = cur?.nameFr ?? o.speciesFr;
  const offline = s.env.net === 'offline';
  const save = () => {
    if (!name.trim()) { setErr('Choisissez une espèce.'); return; }
    s.set((d) => { d.observations.unshift({ id: `o-${d.observations.length + 1}`, speciesFr: cur ? `${cur.nameFr} (${cur.latin})` : name, confidence: 1, status: 'confirmed', atFr: o.dateFr }); });
    s.toast({ tone: 'success', textFr: offline ? 'Observation gardée sur l’appareil — envoi au retour du réseau' : 'Observation enregistrée (déclarée par vous)' });
    back('discoveries-collection');
  };
  const choose = (id: string) => { const sp = SPECIES.find((x) => x.id === id)!; jset((d) => { d.obs.speciesId = sp.id; d.obs.speciesFr = sp.nameFr; }); setPick(false); setErr(''); };
  return (
    <div className="screen" data-testid="observation-add">
      <AppHeader title="Ajouter une observation" />
      <div className="screen-scroll" style={kbPad}>
        <div className="jr-stack" style={{ paddingTop: 10 }}>
          {offline ? <Banner tone="warning" icon="wifi-off" title="Hors ligne">L’observation sera enregistrée sur l’appareil.</Banner> : null}
          <div className="jr-formrow" style={{ padding: 10 }}>
            {o.hasPhoto ? <span style={{ position: 'relative' }}><Thumb seed="obs-photo" kind="forest" w={64} h={64} radius={12} label="Photo de l’observation" /></span> : null}
            <button type="button" className="jr-fr-main" style={{ border: 0, background: 'transparent', color: 'inherit', textAlign: 'left', minHeight: 44 }} onClick={() => setPick(true)} data-testid="pick-species"><span className="jr-fr-v" style={{ fontSize: 'calc(18px * var(--text-scale))' }}>Espèce</span><span className="jr-fr-l">{name || 'Choisir une espèce'}</span></button>
            {o.hasPhoto ? <button type="button" aria-label="Retirer la photo" className="jr-camctl" style={{ minWidth: 44 }} onClick={() => jset((d) => { d.obs.hasPhoto = false; })}><Icon name="x" size={18} /></button> : null}
          </div>
          {err ? <p className="l-error" role="alert"><Icon name="circle-alert" size={14} />{err}</p> : null}
          <div className="jr-glass" style={{ padding: 12 }}>
            <TextField label="Date" value={o.dateFr} onChange={(e) => jset((d) => { d.obs.dateFr = e.target.value; })} />
            <div className="row between" style={{ gap: 8 }}><div><div className="t-body">Localisation (facultative)</div><div className="t-sub c2">{o.locOn ? 'Annecy (env. 5 km) · position floutée' : 'Non renseignée'}</div></div>
              <Button size="sm" variant="secondary" onClick={() => jset((d) => { d.obs.locOn = !d.obs.locOn; })} aria-pressed={o.locOn} data-testid="loc-toggle">{o.locOn ? 'Retirer' : 'Ajouter'}</Button></div>
          </div>
          <div className="jr-glass" style={{ padding: 12 }}>
            <div className="t-headline" style={{ marginBottom: 8 }}>Collection</div>
            <ChipRow label="Collection">{['Flore des Alpes', 'Oiseaux des Alpes', 'Aucune'].map((c) => <Chip key={c} label={c} pressed={o.collection === c} onToggle={() => jset((d) => { d.obs.collection = c; })} />)}</ChipRow>
          </div>
          <div className="jr-glass" style={{ padding: 12 }}><TextArea label="Notes (facultatif)" value={o.noteFr} maxLength={200} rows={3} onChange={(e) => jset((d) => { d.obs.noteFr = e.target.value; })} hint={`${o.noteFr.length} / 200`} /></div>
          <div className="jr-glass" style={{ padding: 12 }} role="radiogroup" aria-label="Confidentialité">
            <div className="t-headline" style={{ marginBottom: 8 }}>Confidentialité</div>
            <div className="jr-privacy">{PRIV.map((p) => <button key={p.id} type="button" role="radio" aria-checked={o.privacy === p.id} onClick={() => jset((d) => { d.obs.privacy = p.id; })} data-testid={`priv-${p.id}`}><Icon name={p.i} size={18} />{p.l}<small>{p.s}</small></button>)}</div>
            {o.privacy === 'public' ? <p className="t-foot c2" style={{ margin: '8px 0 0' }}>Visible dans l’Atlas LKDV. Les espèces sensibles sont toujours floutées.</p> : null}
          </div>
          <Button icon="check" block onClick={save} onMouseDown={(e) => e.preventDefault()} data-testid="obs-save">Enregistrer l’observation</Button>
        </div>
      </div>
      {pick ? <Sheet label="Choisir une espèce" modal detents={['medium', 'large']} initial="medium" onClose={() => setPick(false)} testId="species-picker">
        <div className="l-group">{SPECIES.map((sp) => <Row key={sp.id} title={sp.nameFr} sub={sp.latin} onClick={() => choose(sp.id)} testId={`pick-${sp.id}`} />)}</div></Sheet> : null}
    </div>
  );
}
