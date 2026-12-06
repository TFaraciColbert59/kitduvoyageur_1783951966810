/** Étape 1/4 — « Qu'aimez-vous faire ? » : familles d'activités réelles (activity-index.json), jusqu'à 5, puis activité principale → store.setActivity. */
import { go } from '../../core/router';
import { useDemo } from '../../core/store';
import { ACTIVITY_INDEX } from '../../core/activity';
import { useAuth, OnboardShell, FAMILY_VIS, SCRIM, Cta } from './local';
import { Button } from '../../ds/Button';
import { Icon } from '../../ds/Icon';
import { Thumb } from '../../ds/Thumb';
import { Chip, ChipRow } from '../../ds/Chip';

export const MAX_FAMILIES = 5;

export default function Activities() {
  const a = useAuth();
  const setActivity = useDemo((s) => s.setActivity);
  const sel = a.families;
  const acts = ACTIVITY_INDEX.activities.filter((x) => sel.includes(x.family));
  const main = acts.some((x) => x.id === a.mainActivity) ? a.mainActivity : acts[0]?.id ?? '';
  const full = sel.length >= MAX_FAMILIES;
  const toggle = (id: string) => {
    if (sel.includes(id)) a.set((d) => { d.families = d.families.filter((f) => f !== id); });
    else if (full) useDemo.getState().toast({ tone: 'info', textFr: `${MAX_FAMILIES} familles au maximum — retirez-en une pour en ajouter.` });
    else a.set((d) => { d.families.push(id); });
  };
  const next = () => { if (main) setActivity(main); a.set((d) => { d.mainActivity = main; }); go('onboarding-create-account'); };
  return (
    <OnboardShell step={1} title="Qu’aimez-vous faire ?" sub="Sélectionnez vos activités préférées. Vous pourrez les modifier plus tard." testId="onboarding-activities"
      footer={<Button block size="lg" onClick={next} data-testid="activities-next"><Cta>{sel.length ? 'Continuer' : 'Passer cette étape'}</Cta></Button>}>
      <div role="group" aria-label="Familles d’activités" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {ACTIVITY_INDEX.families.map((f) => {
          const on = sel.includes(f.id); const v = FAMILY_VIS[f.id] ?? { icon: 'mountain', kind: 'mountain' as const };
          return (
            <button key={f.id} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(f.id)} data-testid={`family-${f.id}`}
              style={{ position: 'relative', minHeight: 108, border: 0, padding: 0, borderRadius: 22, overflow: 'hidden', textAlign: 'left', color: 'var(--ink)', cursor: 'pointer',
                boxShadow: on ? 'inset 0 0 0 2.5px var(--theme-forest-accent)' : 'inset 0 0 0 1px var(--line)', opacity: !on && full ? 0.6 : 1 }}>
              <span style={{ position: 'absolute', inset: 0 }}><Thumb seed={f.id} kind={v.kind} w="100%" h="100%" /></span>
              <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(20,40,29,0.05) 20%, rgba(18,34,25,0.78) 100%)' }} />
              <span aria-hidden style={{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: '50%', display: 'grid', placeItems: 'center', background: on ? 'var(--theme-forest-accent)' : 'transparent', border: on ? 0 : '1.5px solid rgba(255,255,255,0.8)', color: 'var(--theme-forest-accent-ink)' }}>{on ? <Icon name="check" size={16} stroke={3} /> : null}</span>
              <span className="row gap2" style={{ position: 'absolute', left: 10, right: 10, bottom: 9, alignItems: 'flex-end' }}><Icon name={v.icon} size={20} /><span className="t-sub w6" style={{ lineHeight: 1.15 }}>{f.labelFr}</span></span>
            </button>
          );
        })}
      </div>
      <p className="t-foot c2" aria-live="polite" style={{ ...SCRIM, padding: '8px 14px', margin: '10px 0 0' }} data-testid="activities-count">{sel.length} / {MAX_FAMILIES} famille{sel.length > 1 ? 's' : ''} choisie{sel.length > 1 ? 's' : ''}{full ? ' — maximum atteint' : ''}</p>
      {acts.length ? (
        <section className="mt3" aria-label="Activité principale">
          <h2 className="t-headline" style={{ margin: '0 4px 8px' }}>Activité principale</h2>
          <ChipRow label="Activité principale">
            {acts.slice(0, 24).map((x) => <Chip key={x.id} label={x.shortFr} pressed={x.id === main} onToggle={() => a.set((d) => { d.mainActivity = x.id; })} data-testid={`main-${x.id}`} />)}
          </ChipRow>
          <p className="t-foot c2" style={{ margin: '8px 4px 0' }}>Elle règle la carte et les suggestions au démarrage.</p>
        </section>
      ) : null}
    </OnboardShell>
  );
}
