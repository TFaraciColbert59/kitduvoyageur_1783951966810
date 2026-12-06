/** Étape 2/4 — Créer mon compte. Validation inline (erreurs reliées par aria-describedby), CGU obligatoires, fournisseurs externes = dépendance (non disponibles ici). */
import { useEffect, useRef } from 'react';
import { go } from '../../core/router';
import { useDemo } from '../../core/store';
import { transition } from '../../core/transition';
import { useAuth, Cta, SCRIM, OnboardShell, PasswordField, SocialRow, SIGNUP, DEMO_ACCOUNT, EMAIL_RE, PWD_RE, type SignupEvent } from './local';
import { TextField } from '../../ds/Form';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';

export default function CreateAccount() {
  const a = useAuth();
  const net = useDemo((s) => s.env.net);
  const f = a.signup;
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const ev = (e: SignupEvent) => { const n = transition(SIGNUP, useAuth.getState().signup.state, e, 'signup'); if (n) a.set((d) => { d.signup.state = n; }); return n; };
  const upd = (k: 'email' | 'password', v: string) => { a.set((d) => { d.signup[k] = v; }); if (f.state === 'offlineError' || f.state === 'existsError') ev('EDIT'); };
  const errEmail = f.submitted || f.email ? (!f.email ? 'Saisissez votre adresse e-mail.' : !EMAIL_RE.test(f.email) ? 'Adresse e-mail incomplète : il manque « @ » ou le domaine.' : '') : '';
  const emailErr = f.submitted ? errEmail : (f.email && !EMAIL_RE.test(f.email) && f.email.includes('@') && f.email.split('@')[1]?.includes('.') ? errEmail : '');
  const errPwd = f.submitted ? (!f.password ? 'Choisissez un mot de passe.' : !PWD_RE.test(f.password) ? 'Au moins 8 caractères, avec une lettre et un chiffre.' : '') : '';
  const errTos = f.submitted && !f.tos ? 'Acceptez les conditions pour créer votre compte.' : '';
  const busy = f.state === 'submitting';
  const submit = () => {
    a.set((d) => { d.signup.submitted = true; });
    if (!EMAIL_RE.test(f.email) || !PWD_RE.test(f.password) || !f.tos) return;
    if (!ev('SUBMIT')) return;
    timer.current = window.setTimeout(() => {
      if (useDemo.getState().env.net === 'offline') { ev('FAIL_OFFLINE'); return; }
      if (f.email.trim().toLowerCase() === DEMO_ACCOUNT.email) { ev('FAIL_EXISTS'); return; }
      if (ev('OK')) {
        a.set((d) => { d.account.exists = true; d.account.email = f.email.trim(); d.signup.password = ''; });
        useDemo.getState().toast({ tone: 'success', textFr: 'Compte créé (simulation) — étape suivante' });
        go('permissions-primer');
      }
    }, 900);
  };
  return (
    <OnboardShell step={2} title="Créer mon compte" sub="Un compte gratuit pour retrouver vos aventures sur tous vos appareils." testId="onboarding-create-account" back={() => go('onboarding-activities')}
      footer={<Button block size="lg" busy={busy} onClick={submit} data-testid="signup-submit">{busy ? <span>Création…</span> : <Cta>Continuer</Cta>}</Button>}>
      <form className="stack gap3" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }} aria-describedby="signup-status">
        <div id="signup-status" aria-live="polite" className="stack gap2">
          {f.state === 'offlineError' ? <Banner tone="warning" title="Hors ligne" testId="signup-offline">Impossible de créer le compte sans réseau. Votre saisie est conservée : appuyez sur Continuer au retour du réseau.</Banner> : null}
          {f.state === 'existsError' ? <Banner tone="danger" title="Un compte existe déjà avec cette adresse" testId="signup-exists" actions={<Button size="sm" variant="secondary" onClick={() => go('auth-login')}>Se connecter</Button>}>Connectez-vous, ou utilisez une autre adresse.</Banner> : null}
        </div>
        <div className="stack gap3" style={{ ...SCRIM, padding: 14 }}>
        <TextField label="Adresse e-mail" type="email" inputMode="email" autoComplete="email" enterKeyHint="next" placeholder="vous@exemple.fr" value={f.email} onChange={(e) => upd('email', e.target.value)} error={emailErr || undefined} data-testid="signup-email" />
        <PasswordField label="Mot de passe" value={f.password} autoComplete="new-password" onChange={(v) => upd('password', v)} error={errPwd || undefined} hint="Au moins 8 caractères, avec une lettre et un chiffre." testId="signup-password" />
        </div>
        <div className="row gap2" style={{ justifyContent: 'center', margin: '4px 0 0' }}><span aria-hidden style={{ flex: 1, height: 1, background: 'var(--line-soft)' }} /><span className="t-sub">Ou continuer avec</span><span aria-hidden style={{ flex: 1, height: 1, background: 'var(--line-soft)' }} /></div>
        <SocialRow onPick={(n) => useDemo.getState().toast({ tone: 'info', textFr: `${n} : connexion non disponible dans la maquette (fournisseur à vérifier)` })} />
        <p className="t-foot" style={{ ...SCRIM, padding: '8px 14px', margin: 0 }}><Icon name="circle-help" size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} /><b>À vérifier</b> : Apple et Google ne sont pas encore branchés.</p>
        <div className="row gap2" style={{ alignItems: 'flex-start' }}>
          <button type="button" role="checkbox" aria-checked={f.tos} aria-describedby={errTos ? 'tos-err' : undefined} aria-label="J’accepte les Conditions d’utilisation et la Politique de confidentialité" data-testid="signup-tos"
            onClick={() => { a.set((d) => { d.signup.tos = !d.signup.tos; }); }} style={{ minWidth: 44, minHeight: 44, border: 0, background: 'transparent', display: 'grid', placeItems: 'center', flex: 'none' }}>
            <span className="l-check" data-on={f.tos} style={{ borderRadius: 7, width: 26, height: 26 }}>{f.tos ? <Icon name="check" size={16} stroke={3} /> : null}</span>
          </button>
          <p className="t-sub" style={{ ...SCRIM, padding: '8px 14px', margin: 0, flex: 1 }}>J’accepte les <u>Conditions d’utilisation</u> et la <u>Politique de confidentialité</u> de LKDV.</p>
        </div>
        {errTos ? <span id="tos-err" className="l-error" role="alert"><Icon name="circle-alert" size={14} />{errTos}</span> : null}
      </form>
    </OnboardShell>
  );
}
