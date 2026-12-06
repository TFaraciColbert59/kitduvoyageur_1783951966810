/** Mon profil (01.4) : lignes éditables via feuille ; brouillon conservé dans la tranche (survit à l'expiration de session) ; enregistrement refusé si session expirée. */
import { useState } from 'react';
import { go, back } from '../../core/router';
import { useDemo } from '../../core/store';
import type { ScreenProps } from '../types';
import { useAuth, OnboardShell, Cta, SCRIM } from './local';
import { AppHeader } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Badge } from '../../ds/Badge';
import { Icon } from '../../ds/Icon';
import { Sheet } from '../../ds/Sheet';
import { TextField } from '../../ds/Form';
import { Segmented } from '../../ds/Segmented';
import { EmptyState } from '../../ds/States';
import { PEOPLE } from '../../data/people';
import { ACTIVITY_INDEX } from '../../core/activity';

type Field = 'name' | 'place' | 'level' | 'lang';
const LEVELS = ['Débutant', 'Intermédiaire', 'Confirmé'] as const;
const LANGS = ['Français', 'English', 'Español'] as const;

export default function ProfileEdit({ route }: ScreenProps) {
  const a = useAuth();
  const session = useDemo((s) => s.env.session);
  const net = useDemo((s) => s.env.net);
  const onboarding = a.flow === 'onboarding' || route.query.onboarding === '1';
  const d = a.draft;
  const [edit, setEdit] = useState<Field | null>(null);
  const [val, setVal] = useState('');
  const interests = a.prefs.favorites.map((id) => ACTIVITY_INDEX.activities.find((x) => x.id === id)?.shortFr).filter(Boolean).join(', ') || 'Aucun choisi';

  const guest = session === 'guest' && !onboarding;
  const setField = (k: Field, v: string) => a.set((s) => { s.draft[k] = v; s.draft.dirty = true; });
  const save = () => {
    if (session === 'expired') { go('session-expired', [], { query: { next: 'profile-edit' } }); return; } // refusé : brouillon gardé
    if (net === 'offline') {
      a.set((s) => { s.profile = { ...s.profile, name: s.draft.name, place: s.draft.place, level: s.draft.level, lang: s.draft.lang, syncPending: true }; s.draft.dirty = false; });
      useDemo.getState().toast({ tone: 'warning', textFr: 'Gardé sur l’appareil — synchronisation au retour du réseau' });
      return;
    }
    a.set((s) => { s.profile = { name: s.draft.name, place: s.draft.place, level: s.draft.level, lang: s.draft.lang, syncPending: false }; s.draft.dirty = false; s.flow = 'none'; });
    useDemo.getState().toast({ tone: 'success', textFr: 'Profil enregistré' });
    if (onboarding) go('explorer', [], { replace: true }); else back('explorer');
  };
  const open = (k: Field) => { setVal(d[k]); setEdit(k); };
  const commit = () => { if (edit && ((edit === 'name' || edit === 'place') ? val.trim() : val)) { setField(edit, val.trim()); setEdit(null); } };
  const label: Record<Field, string> = { name: 'Nom', place: 'Lieu', level: 'Niveau', lang: 'Langue' };

  if (guest) return (
    <div className="screen" data-testid="profile-edit"><AppHeader title="Mon profil" />
      <div className="screen-scroll no-tabbar"><EmptyState icon="user" title="Connectez-vous pour modifier votre profil" testId="profile-guest" action={<Button onClick={() => go('auth-login', [], { query: { next: 'profile-edit' } })}>Se connecter</Button>}>Vous naviguez en invité : explorer et préparer restent possibles.</EmptyState></div></div>
  );
  const body = (
    <>
      {session === 'expired' ? <div className="mt2"><Banner tone="warning" title="Session expirée" testId="profile-expired" actions={<Button size="sm" variant="secondary" onClick={() => go('session-expired', [], { query: { next: 'profile-edit' } })}>Se reconnecter</Button>}>Vos modifications sont conservées sur l’appareil.</Banner></div> : null}
      {net === 'offline' ? <div className="mt2"><Banner tone="warning" title="Hors ligne">L’enregistrement sera mis en attente jusqu’au retour du réseau.</Banner></div> : null}
      {a.profile.syncPending ? <div className="mt2"><Badge tone="warning" icon="hourglass">En attente de synchronisation</Badge></div> : null}
      <div className="row gap3" style={{ padding: '10px 4px 18px' }}>
        <div style={{ position: 'relative', flex: 'none' }}>
          <span aria-hidden style={{ width: 104, height: 104, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,0.18)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.55)', fontSize: 38, fontWeight: 500 }}>{(d.name[0] ?? '?').toUpperCase()}</span>
          <button type="button" className="l-iconbtn" aria-label="Modifier la photo (importer depuis l’appareil)" data-variant="glass" style={{ position: 'absolute', right: -2, bottom: 0, width: 44, height: 44 }} onClick={() => useDemo.getState().toast({ tone: 'info', textFr: 'Choix de photo : nécessite l’accès aux photos (à vérifier)' })}><Icon name="pencil" size={16} /></button>
        </div>
        <div style={{ minWidth: 0, ...SCRIM, padding: '10px 14px', flex: 1 }}><div className="t-title2 ellipsis" style={{ fontWeight: 400 }}>{d.name}</div><div className="row gap2 c2 t-body"><Icon name="map-pin" size={16} />{d.place}</div></div>
      </div>
      <Section>
        <Row icon="user" title="Nom" value={d.name} onClick={() => open('name')} testId="row-name" />
        <Row icon="map-pin" title="Lieu" value={d.place} onClick={() => open('place')} testId="row-place" />
        <Row icon="mountain" title="Centres d’intérêt" sub={interests} onClick={() => go('activity-preferences')} testId="row-interests" />
        <Row icon="bars" title="Niveau" value={d.level} onClick={() => open('level')} testId="row-level" />
        <Row icon="globe" title="Langue" value={d.lang} onClick={() => open('lang')} testId="row-lang" />
      </Section>
      <p className="t-foot" style={{ ...SCRIM, padding: '8px 14px', margin: '10px 0 0' }} aria-live="polite" data-testid="profile-draft-state">{d.dirty ? 'Modifications non enregistrées — brouillon conservé.' : 'Aucune modification en attente.'}</p>
      <p className="t-foot" style={{ ...SCRIM, padding: '8px 14px', margin: '8px 0 0' }}>Identité de démonstration : {PEOPLE['u-tony'].handle}.</p>
    </>
  );
  const footer = <Button block size="lg" onClick={save} data-testid="profile-save"><Cta icon="check">Enregistrer</Cta></Button>;
  return (
    <>
      {onboarding ? <OnboardShell step={4} title="Mon profil" testId="profile-edit" back={() => go('permissions-primer')} footer={footer}>{body}</OnboardShell> : (
        <div className="screen" data-testid="profile-edit"><AppHeader title="Mon profil" />
          <div className="screen-scroll no-tabbar">{body}<div className="mt4">{footer}</div></div></div>
      )}
      {edit ? (
        <Sheet label={`Modifier ${label[edit].toLowerCase()}`} detents={['medium']} modal onClose={() => setEdit(null)}
          footer={<Button block disabled={(edit === 'name' || edit === 'place') && !val.trim()} onClick={commit} data-testid="field-apply">Appliquer</Button>}>
          <h2 className="t-title3" style={{ margin: '0 0 12px' }}>{label[edit]}</h2>
          {edit === 'name' || edit === 'place' ? <TextField label={label[edit]} value={val} onChange={(e) => setVal(e.target.value)} maxLength={40} error={!val.trim() ? 'Ce champ ne peut pas être vide.' : undefined} data-testid="field-input" />
            : <Segmented label={label[edit]} value={val} onChange={setVal} options={(edit === 'level' ? LEVELS : LANGS).map((x) => ({ id: x, label: x }))} />}
        </Sheet>
      ) : null}
    </>
  );
}
