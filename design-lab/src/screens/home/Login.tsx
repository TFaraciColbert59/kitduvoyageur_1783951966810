/** Connexion (planche 35.1) : mot de passe OU lien magique — SIMULÉS. Erreurs : identifiants invalides, hors ligne. Redirection par l'unique paramètre `next`. */
import { useEffect, useRef } from 'react';
import { go } from '../../core/router';
import { useDemo } from '../../core/store';
import { transition } from '../../core/transition';
import type { ScreenProps } from '../types';
import { useAuth, Cta, SCRIM, PasswordField, SocialRow, LOGIN, DEMO_ACCOUNT, EMAIL_RE, safeNext, type LoginEvent } from './local';
import { TextField } from '../../ds/Form';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Segmented } from '../../ds/Segmented';
import { Icon } from '../../ds/Icon';
import { Brand } from '../../ds/Header';
import { DemoBadge } from '../../ds/Badge';

export default function Login({ route }: ScreenProps) {
  const a = useAuth();
  const session = useDemo((s) => s.env.session);
  const l = a.login;
  const nxt = safeNext(route.query.next);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const ev = (e: LoginEvent) => { const n = transition(LOGIN, useAuth.getState().login.state, e, 'login'); if (n) a.set((d) => { d.login.state = n; }); return n; };
  const edit = (k: 'email' | 'password', v: string) => { a.set((d) => { d.login[k] = v; }); if (l.state === 'invalid' || l.state === 'offline') ev('EDIT'); };
  const finish = () => {
    useDemo.getState().set((d) => { d.env.session = 'signedIn'; });
    useDemo.getState().toast({ tone: 'success', textFr: 'Connecté (simulation)' });
    if (nxt) go(nxt.id, nxt.params, { replace: true }); else go('explorer', [], { replace: true });
  };
  const submit = () => {
    if (!EMAIL_RE.test(l.email)) { if (l.state !== 'invalid') ev('INVALID'); return; }
    if (!ev('SUBMIT')) return;
    timer.current = window.setTimeout(() => {
      if (useDemo.getState().env.net === 'offline') { ev('OFFLINE'); return; }
      if (l.email.trim().toLowerCase() === DEMO_ACCOUNT.email && l.password === DEMO_ACCOUNT.password) { if (ev('OK')) finish(); } else ev('BAD');
    }, 700);
  };
  const sendLink = () => {
    if (!EMAIL_RE.test(l.email)) { if (l.state !== 'invalid') ev('INVALID'); return; }
    if (!ev('SEND_LINK')) return;
    timer.current = window.setTimeout(() => { if (useDemo.getState().env.net === 'offline') ev('OFFLINE'); else ev('SEND_LINK'); }, 700);
  };
  const busy = l.state === 'checking';
  const invalid = l.state === 'invalid';
  return (
    <div className="screen" data-testid="auth-login">
      <div className="screen-scroll no-tabbar" style={{ paddingTop: 'calc(var(--safe-top) + 14px)' }}>
        <div style={{ ...SCRIM, textAlign: 'center', margin: '0 0 12px' }}>
          <div style={{ display: 'inline-block', transform: 'scale(1.35)' }}><Brand /></div>
          <p className="t-sub c2" style={{ margin: '8px 0 0' }}>Le Kit du Voyageur</p>
        </div>
        <div style={{ ...SCRIM, margin: '0 0 14px' }}><h1 className="t-title1" style={{ margin: 0, fontWeight: 400 }}>Connexion à mon compte</h1>
        <p className="t-body c2" style={{ margin: '6px 0 0' }}>Retrouvez vos voyages, itinéraires et préférences sur tous vos appareils.</p></div>
        <div className="stack gap3">
          <div aria-live="polite" className="stack gap2">
            {nxt ? <Banner tone="info" testId="login-next">Connectez-vous pour continuer vers « {META_TITLE(nxt.id)} ».</Banner> : null}
            {session === 'signedIn' && l.state !== 'done' ? <Banner tone="success" title="Déjà connecté" actions={<Button size="sm" variant="secondary" onClick={() => useDemo.getState().set((d) => { d.env.session = 'guest'; })}>Se déconnecter</Button>}>Vous pouvez continuer sans ressaisir vos identifiants.</Banner> : null}
            {invalid ? <Banner tone="danger" title={EMAIL_RE.test(l.email) ? 'E-mail ou mot de passe incorrect' : 'Adresse e-mail invalide'} testId="login-invalid">{EMAIL_RE.test(l.email) ? 'Vérifiez votre saisie ou recevez un lien de connexion à la place.' : 'Format attendu : nom@domaine.fr.'}</Banner> : null}
            {l.state === 'offline' ? <Banner tone="warning" title="Hors ligne" testId="login-offline" actions={<Button size="sm" variant="secondary" icon="refresh" onClick={() => (l.mode === 'magic' ? sendLink() : submit())}>Réessayer</Button>}>Connexion impossible sans réseau. Vos données locales restent accessibles.</Banner> : null}
          </div>
          <Segmented label="Mode de connexion" value={l.mode} onChange={(m) => a.set((d) => { d.login.mode = m; d.login.state = 'idle'; })} options={[{ id: 'password', label: 'Mot de passe' }, { id: 'magic', label: 'Lien magique' }]} />
          {l.state === 'linkSent' ? (
            <div className="l-group" style={{ padding: 16, background: 'var(--theme-forest-opaque-strong)' }} data-testid="login-link-sent">
              <div className="row gap2"><Icon name="mail" size={20} /><h2 className="t-headline" style={{ margin: 0 }}>Lien envoyé (simulé)</h2></div>
              <p className="t-sub c2" style={{ margin: '8px 0 12px' }}>Aucun e-mail n’est réellement envoyé dans la maquette. Ouvrez le lien simulé pour vous connecter à « {l.email} ».</p>
              <Button block onClick={() => { if (ev('OPEN_LINK')) finish(); }} data-testid="login-open-link">Ouvrir le lien (simulé)</Button>
              <div className="mt2"><Button variant="plain" onClick={() => ev('EDIT')}>Changer d’adresse</Button></div>
            </div>
          ) : (
            <form className="stack gap3" style={{ ...SCRIM, padding: 14 }} noValidate onSubmit={(e) => { e.preventDefault(); l.mode === 'magic' ? sendLink() : submit(); }}>
              <TextField label="Adresse e-mail" type="email" inputMode="email" autoComplete="username" value={l.email} onChange={(e) => edit('email', e.target.value)} aria-invalid={invalid || undefined} data-testid="login-email" />
              {l.mode === 'password' ? (
                <>
                  <PasswordField label="Mot de passe" value={l.password} onChange={(v) => edit('password', v)} testId="login-password" error={invalid && EMAIL_RE.test(l.email) ? 'Mot de passe ou e-mail incorrect.' : undefined} />
                  <div className="row between" style={{ flexWrap: 'wrap' }}>
                    <button type="button" role="checkbox" aria-checked={l.remember} onClick={() => a.set((d) => { d.login.remember = !d.login.remember; })} className="row gap2" style={{ border: 0, background: 'transparent', minHeight: 44, color: 'var(--ink)', padding: 0 }}>
                      <span className="l-check" data-on={l.remember} style={{ borderRadius: 7 }}>{l.remember ? <Icon name="check" size={16} stroke={3} /> : null}</span><span className="t-sub">Se souvenir de moi</span>
                    </button>
                    <Button variant="plain" size="sm" style={{ whiteSpace: 'nowrap' }} onClick={() => a.set((d) => { d.login.mode = 'magic'; d.login.state = 'idle'; })}>Mot de passe oublié ?</Button>
                  </div>
                  <Button block size="lg" busy={busy} onClick={submit} data-testid="login-submit"><Cta icon="arrow-right">Se connecter</Cta></Button>
                </>
              ) : (
                <Button block size="lg" busy={busy} onClick={sendLink} data-testid="login-send-link"><span>Envoyer le lien de connexion</span></Button>
              )}
            </form>
          )}
          <div className="row gap2" style={{ ...SCRIM, padding: '8px 14px', justifyContent: 'center' }}><DemoBadge>Démo</DemoBadge><span className="t-foot c2">Compte d’essai : {DEMO_ACCOUNT.email} · {DEMO_ACCOUNT.password}</span></div>
          <div className="row gap2" style={{ justifyContent: 'center' }}><span aria-hidden style={{ flex: 1, height: 1, background: 'var(--line-soft)' }} /><span className="t-sub c2">ou</span><span aria-hidden style={{ flex: 1, height: 1, background: 'var(--line-soft)' }} /></div>
          <SocialRow onPick={(n) => useDemo.getState().toast({ tone: 'info', textFr: `${n} : connexion non disponible dans la maquette (fournisseur à vérifier)` })} />
          <p className="t-sub" style={{ ...SCRIM, padding: '6px 14px', textAlign: 'center', margin: '4px 0 0' }}>Pas encore de compte ? <Button variant="plain" size="sm" onClick={() => go('onboarding-welcome')}>Créer un compte</Button></p>
        </div>
      </div>
    </div>
  );
}
import { META_BY_ID } from '../meta';
const META_TITLE = (id: string) => META_BY_ID[id]?.titleFr ?? id;
