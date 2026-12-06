/** Mes préférences d'activités (35.2) : jusqu'à 5 favorites (refus du 6e), effort, dénivelé max. Enregistrer → store.setActivity. */
import { useState } from 'react';
import { back, go } from '../../core/router';
import { useDemo } from '../../core/store';
import { m } from '../../core/format';
import { ACTIVITY_INDEX } from '../../core/activity';
import { useAuth, SCRIM, ACT_ICON, type Effort } from './local';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Icon } from '../../ds/Icon';
import { Segmented } from '../../ds/Segmented';
import { Stepper } from '../../ds/Form';
import { Section, Row } from '../../ds/List';
import { Banner } from '../../ds/Banner';
import { Chip, ChipRow } from '../../ds/Chip';

const SHOWN = ['hiking', 'road_cycling', 'mountaineering', 'trekking_bivouac', 'alpine_ski', 'kayak_sea_lake', 'trail_running', 'gravel_cycling', 'ski_touring', 'snowshoeing', 'mtb_xc_trail', 'running'];
const LEVELS = ['Débutant', 'Intermédiaire', 'Confirmé'];
const DESC: Record<string, string> = { Débutant: 'Je démarre : parcours courts et balisés.', Intermédiaire: 'Je pratique régulièrement et je suis à l’aise sur des parcours modérés.', Confirmé: 'J’enchaîne des sorties longues et techniques.' };

export default function ActivityPrefs() {
  const a = useAuth(); const p = a.prefs;
  const [lvl, setLvl] = useState(false);
  const [msg, setMsg] = useState('');
  const acts = SHOWN.map((id) => ACTIVITY_INDEX.activities.find((x) => x.id === id)).filter(Boolean) as typeof ACTIVITY_INDEX.activities;
  const toggle = (id: string) => {
    if (p.favorites.includes(id)) { a.set((d) => { d.prefs.favorites = d.prefs.favorites.filter((f) => f !== id); }); setMsg(''); return; }
    if (p.favorites.length >= 5) { setMsg('Cinq favorites au maximum : retirez-en une pour en ajouter.'); return; } // refusé
    a.set((d) => { d.prefs.favorites.push(id); }); setMsg('');
  };
  const save = () => {
    if (p.favorites[0]) useDemo.getState().setActivity(p.favorites[0]);
    useDemo.getState().toast({ tone: 'success', textFr: 'Préférences enregistrées' });
    back('profile-edit');
  };
  return (
    <div className="screen" data-testid="activity-preferences">
      <AppHeader title="Mes préférences d’activités" />
      <div className="screen-scroll">
        <p className="t-body" style={{ ...SCRIM, margin: '4px 0 12px' }}>Vos envies et votre profil sportif pour des suggestions adaptées.</p>
        <h2 className="t-headline" style={{ ...SCRIM, padding: '8px 14px', margin: '0 0 8px', display: 'inline-block' }}>Activités favorites <span className="c2" style={{ fontWeight: 400 }}>(jusqu’à 5)</span></h2>
        <div role="group" aria-label="Activités favorites" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(calc(84px * var(--text-scale)), 1fr))', gap: 8 }}>
          {acts.map((x) => { const on = p.favorites.includes(x.id); return (
            <button key={x.id} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(x.id)} data-testid={`pref-${x.id}`}
              style={{ position: 'relative', minHeight: 88, borderRadius: 18, border: 0, color: on ? 'var(--theme-forest-accent-ink)' : 'var(--ink)', background: on ? 'var(--theme-forest-accent)' : 'var(--glass)', backdropFilter: 'var(--glass-blur)', boxShadow: on ? 'none' : 'var(--glass-edge)', display: 'grid', placeItems: 'center', alignContent: 'center', gap: 4, padding: '8px 4px', overflowWrap: 'anywhere' }}>
              {on ? <span aria-hidden style={{ position: 'absolute', top: 6, right: 6 }}><Icon name="check" size={16} stroke={3} /></span> : null}
              <Icon name={ACT_ICON[x.id] ?? 'mountain'} size={26} /><span className="t-sub w6" style={{ lineHeight: 1.1, textAlign: 'center' }}>{x.shortFr}</span>
            </button>); })}
        </div>
        <p className="t-foot" aria-live="polite" style={{ ...SCRIM, padding: '8px 14px', margin: '8px 0 0' }} data-testid="pref-count">{msg ? <b>{msg}</b> : `${p.favorites.length} / 5 choisies`}</p>
        <h2 className="t-headline" style={{ ...SCRIM, padding: '8px 14px', margin: '16px 0 8px', display: 'inline-block' }}>Mon profil sportif</h2>
        <Section>
          <Row icon="bars" title={p.level} sub={DESC[p.level]} onClick={() => setLvl(!lvl)} testId="pref-level" />
          {lvl ? <div style={{ padding: '4px 12px 12px' }}><ChipRow label="Niveau">{LEVELS.map((x) => <Chip key={x} label={x} pressed={x === p.level} onToggle={() => { a.set((d) => { d.prefs.level = x; }); setLvl(false); }} />)}</ChipRow></div> : null}
          <div style={{ padding: '10px 14px 12px' }}>
            <div className="row gap2 t-sub w6" style={{ marginBottom: 8 }}><Icon name="heart-pulse" size={18} />Effort souhaité</div>
            <Segmented label="Effort souhaité" value={p.effort} onChange={(v) => a.set((d) => { d.prefs.effort = v as Effort; })} options={(['Léger', 'Modéré', 'Soutenu'] as Effort[]).map((x) => ({ id: x, label: x }))} />
          </div>
          <div className="row between gap3" style={{ padding: '8px 14px 12px' }}>
            <span className="row gap2 t-sub w6"><Icon name="mountain" size={18} />Dénivelé max. conseillé</span>
            <Stepper label="dénivelé max." value={p.dplusDm} min={2} max={30} onChange={(v) => a.set((d) => { d.prefs.dplusDm = v; })} format={(v) => m(v * 100)} />
          </div>
        </Section>
        <div className="mt3"><Banner tone="info">Ces choix orientent les suggestions : ce sont des préférences, pas des garanties d’accès ou de niveau.</Banner></div>
        <div className="mt4"><Button block size="lg" onClick={save} data-testid="pref-save">Enregistrer mes préférences</Button></div>
      </div>
    </div>
  );
}
