/**
 * Domaine onboarding / compte (dossier home) — tranche d'état, machines locales et composition locale.
 * Aucun appel réseau : l'authentification est SIMULÉE (compte de démonstration), étiquetée comme telle.
 */
import { useState, useId, type ReactNode } from 'react';
import { createSlice } from '../../core/slices';
import type { Transition } from '../../core/machines';
import { useDemo } from '../../core/store';
import { AppHeader } from '../../ds/Header';
import { StepDots } from '../../ds/Data';
import { IconButton } from '../../ds/Button';
import { Icon } from '../../ds/Icon';
import { META_BY_ID } from '../meta';

/* ---------- Compte de démonstration (jamais un vrai identifiant) ---------- */
export const DEMO_ACCOUNT = { email: 'tony@lkdv.demo', password: 'Alpes2026' };

/* ---------- Machines locales ---------- */
export type SignupState = 'form' | 'submitting' | 'created' | 'offlineError' | 'existsError';
export type SignupEvent = 'SUBMIT' | 'OK' | 'FAIL_OFFLINE' | 'FAIL_EXISTS' | 'EDIT';
export const SIGNUP: Transition<SignupState, SignupEvent> = {
  form: { SUBMIT: 'submitting' },
  submitting: { OK: 'created', FAIL_OFFLINE: 'offlineError', FAIL_EXISTS: 'existsError' },
  offlineError: { EDIT: 'form', SUBMIT: 'submitting' },
  existsError: { EDIT: 'form' },
  created: {},
};

export type LoginState = 'idle' | 'checking' | 'invalid' | 'offline' | 'linkSent' | 'done';
export type LoginEvent = 'SUBMIT' | 'BAD' | 'OFFLINE' | 'OK' | 'EDIT' | 'SEND_LINK' | 'OPEN_LINK' | 'INVALID';
export const LOGIN: Transition<LoginState, LoginEvent> = {
  idle: { SUBMIT: 'checking', SEND_LINK: 'checking', INVALID: 'invalid' },
  checking: { BAD: 'invalid', OFFLINE: 'offline', OK: 'done', SEND_LINK: 'linkSent' },
  invalid: { EDIT: 'idle', SUBMIT: 'checking' },
  offline: { EDIT: 'idle', SUBMIT: 'checking', SEND_LINK: 'checking', INVALID: 'invalid' },
  linkSent: { OPEN_LINK: 'done', EDIT: 'idle' },
  done: {},
};

/* ---------- Tranche ---------- */
export type Effort = 'Léger' | 'Modéré' | 'Soutenu';
export const useAuth = createSlice('auth', {
  /** Onboarding : familles d'activités choisies (max 5) et activité principale. */
  families: [] as string[],
  mainActivity: '' as string,
  signup: { state: 'form' as SignupState, email: '', password: '', tos: false, submitted: false },
  login: { state: 'idle' as LoginState, mode: 'password' as 'password' | 'magic', email: '', password: '', remember: true },
  reconnect: { password: '', error: '' as '' | 'bad' | 'offline' },
  account: { exists: false, email: DEMO_ACCOUNT.email },
  profile: { name: 'Tony', place: 'Savoie', level: 'Intermédiaire', lang: 'Français', syncPending: false },
  /** Brouillon de profil : conservé même si la session expire. */
  draft: { name: 'Tony', place: 'Savoie', level: 'Intermédiaire', lang: 'Français', dirty: false },
  prefs: { favorites: ['hiking', 'trekking_bivouac'] as string[], effort: 'Modéré' as Effort, dplusDm: 10, level: 'Intermédiaire' },
  flow: 'none' as 'none' | 'onboarding',
});

/* ---------- Utilitaires ---------- */
const BLOCKED_NEXT = new Set(['auth-login', 'onboarding-welcome', 'onboarding-activities', 'onboarding-create-account', 'permissions-primer', 'session-expired']);
/** Un SEUL paramètre `next` (id d'écran[/param]) ; refuse tout id inconnu (pas de redirection ouverte) et les écrans d'auth. */
export function safeNext(next?: string | null): { id: string; params: string[] } | null {
  if (!next) return null;
  const [id, ...params] = next.replace(/^#?\/?/, '').split('/').filter(Boolean);
  if (!id || !META_BY_ID[id] || BLOCKED_NEXT.has(id)) return null;
  return { id, params: params.map(decodeURIComponent) };
}
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PWD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export const FAMILY_VIS: Record<string, { icon: string; kind: 'mountain' | 'lake' | 'sea' | 'forest' | 'snow' | 'city' | 'indoor' }> = {
  running_trail: { icon: 'footprints', kind: 'forest' }, hiking_trekking: { icon: 'hiker', kind: 'mountain' }, cycling_mobility: { icon: 'bike', kind: 'forest' },
  alpinism_vertical: { icon: 'mountain-snow', kind: 'snow' }, snow_winter: { icon: 'snowflake', kind: 'snow' }, swimming_aquatic: { icon: 'waves', kind: 'lake' },
  nautical_wind_glide: { icon: 'sailboat', kind: 'sea' }, overland_vanlife_equestrian: { icon: 'car', kind: 'lake' }, nature_science_photo: { icon: 'leaf', kind: 'forest' },
  indoor_strength_cardio: { icon: 'activity', kind: 'indoor' }, rehab_wellness: { icon: 'heart-pulse', kind: 'indoor' }, multisport_transverse: { icon: 'route', kind: 'city' },
};
export const ACT_ICON: Record<string, string> = {
  hiking: 'hiker', road_cycling: 'bike', mountaineering: 'mountain-snow', trekking_bivouac: 'tent', alpine_ski: 'snowflake', kayak_sea_lake: 'waves',
  trail_running: 'footprints', running: 'footprints', gravel_cycling: 'bike', mtb_xc_trail: 'bike', ski_touring: 'snowflake', snowshoeing: 'footprints',
};

/** Support de lisibilité pour le texte posé sur la photo d'ambiance (verre, jamais de texte nu sur relief). */
export const SCRIM: React.CSSProperties = { background: 'var(--glass)', WebkitBackdropFilter: 'var(--glass-blur)', backdropFilter: 'var(--glass-blur)', borderRadius: 22, boxShadow: 'var(--glass-edge)', padding: '12px 16px' };
/** Contenu de CTA avec icône à droite (la primitive Button n'accepte l'icône qu'à gauche : manque DS). */
export const Cta = ({ children, icon = 'chevron-right' }: { children: ReactNode; icon?: string }) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>{children}<Icon name={icon} size={20} /></span>;

/* ---------- Coquille d'onboarding : logo + stepper à droite, titre, contenu, pied avec CTA au-dessus du clavier ---------- */
export function OnboardShell({ step, title, sub, children, footer, testId, back }: { step?: number; title: string; sub?: ReactNode; children: ReactNode; footer?: ReactNode; testId?: string; back?: () => void }) {
  const kb = useDemo((s) => s.env.keyboard);
  return (
    <div className="screen" data-testid={testId}>
      <AppHeader actions={step ? <div style={{ width: 104, paddingRight: 4 }}><StepDots total={4} done={step} label={`Étape ${step} sur 4`} /></div> : back ? <IconButton icon="chevron-left" label="Retour" variant="glass" onClick={back} /> : undefined} />
      <div className="screen-scroll no-tabbar" style={{ paddingBottom: 16 }}>
        <div style={{ ...SCRIM, margin: '10px 0 14px' }}>
          <h1 className="t-large" style={{ margin: 0, fontWeight: 400, fontSize: "calc(30px * var(--text-scale))", lineHeight: 1.15 }}>{title}</h1>
          {sub ? <p className="t-body c2" style={{ margin: '8px 0 0' }}>{sub}</p> : null}
        </div>
        {children}
      </div>
      {footer ? <div style={{ flex: 'none', padding: '8px var(--layout-gutter)', paddingBottom: kb ? kb + 8 : 'calc(var(--safe-bottom) + 16px)' }}>{footer}</div> : null}
    </div>
  );
}

/* ---------- Champ mot de passe avec bouton œil (sous-composition de TextField : manque DS « suffixe de champ ») ---------- */
export function PasswordField({ label, value, onChange, error, hint, autoComplete = 'current-password', testId, onBlur }: { label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; autoComplete?: string; testId?: string; onBlur?: () => void }) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <div className="l-field">
      <label htmlFor={id}>{label}</label>
      <div style={{ position: 'relative' }}>
        <input id={id} className="l-input" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} autoComplete={autoComplete}
          aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-h` : undefined} style={{ paddingRight: 54 }} data-testid={testId}
          onFocus={(e) => { const el = e.currentTarget; setTimeout(() => el.scrollIntoView({ block: 'center' }), 60); }} />
        <button type="button" className="l-iconbtn" aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} aria-pressed={show} onClick={() => setShow(!show)}
          style={{ position: 'absolute', right: 4, top: 2, width: 44, height: 44 }}><Icon name={show ? 'eye-off' : 'eye'} size={20} /></button>
      </div>
      {error ? <span id={`${id}-h`} className="l-error"><Icon name="circle-alert" size={14} />{error}</span> : hint ? <span id={`${id}-h`} className="l-hint">{hint}</span> : null}
    </div>
  );
}

/** Rangée « Ou continuer avec » : fournisseurs NON disponibles dans la maquette (dépendance à vérifier). */
export function SocialRow({ onPick }: { onPick: (name: string) => void }) {
  return (
    <div className="row gap3" style={{ justifyContent: 'center' }} role="group" aria-label="Fournisseurs externes (à vérifier)">
      {[['Apple', 'smartphone'], ['Google', 'globe']].map(([n, ic]) => (
        <button key={n} type="button" className="l-btn" data-variant="secondary" onClick={() => onPick(n)} aria-label={`Continuer avec ${n} (à vérifier)`} data-testid={`social-${n.toLowerCase()}`} style={{ minWidth: 112, height: 52 }}>
          <Icon name={ic} size={20} /><span>{n}</span>
        </button>
      ))}
    </div>
  );
}
