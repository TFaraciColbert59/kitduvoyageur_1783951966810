/** Session expirée (modale) : reconnexion sans perdre le brouillon ; retour à l'écran d'origine par l'unique paramètre `next`. Refusée hors ligne / mauvais mot de passe. */
import { useRef, useEffect } from 'react';
import { back, go } from '../../core/router';
import { useDemo } from '../../core/store';
import type { ScreenProps } from '../types';
import { useAuth, PasswordField, DEMO_ACCOUNT, safeNext } from './local';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';

export default function SessionExpired({ route }: ScreenProps) {
  const a = useAuth();
  const net = useDemo((s) => s.env.net);
  const kb = useDemo((s) => s.env.keyboard);
  const nxt = safeNext(route.query.next);
  const r = a.reconnect;
  const inputRef = useRef<HTMLDivElement>(null);
  useEffect(() => { inputRef.current?.querySelector('input')?.focus({ preventScroll: true }); }, []);
  const dirty = a.draft.dirty;
  const submit = () => {
    if (useDemo.getState().env.net === 'offline') { a.set((d) => { d.reconnect.error = 'offline'; }); return; }
    if (r.password !== DEMO_ACCOUNT.password) { a.set((d) => { d.reconnect.error = 'bad'; }); return; }
    useDemo.getState().set((d) => { d.env.session = 'signedIn'; });
    a.set((d) => { d.reconnect = { password: '', error: '' }; });
    useDemo.getState().toast({ tone: 'success', textFr: 'Reconnecté — votre brouillon est intact' });
    if (nxt) go(nxt.id, nxt.params, { replace: true }); else back('profile-edit');
  };
  return (
    <div className="l-dialog-wrap" style={{ paddingBottom: kb ? kb + 12 : undefined, alignItems: kb ? 'end' : undefined }} data-testid="session-expired">
      <form className="l-dialog" role="alertdialog" aria-modal="true" aria-labelledby="se-t" style={{ maxHeight: '100%', overflowY: 'auto', background: 'var(--theme-forest-opaque-strong)' }} onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div className="row gap2"><Icon name="lock" size={22} /><h2 id="se-t" className="t-title3" style={{ margin: 0 }}>Votre session a expiré</h2></div>
        <p className="t-sub c2" style={{ margin: '8px 0 12px' }}>Pour votre sécurité, reconnectez-vous en tant que {a.account.email}. {dirty ? 'Vos modifications non enregistrées sont conservées.' : 'Rien n’a été perdu.'}</p>
        <div aria-live="polite" className="stack gap2" style={{ marginBottom: r.error || net === 'offline' ? 10 : 0 }}>
          {net === 'offline' || r.error === 'offline' ? <Banner tone="warning" title="Hors ligne" testId="se-offline">Reconnexion impossible sans réseau. Le brouillon reste sur l’appareil.</Banner> : null}
          {r.error === 'bad' ? <Banner tone="danger" title="Mot de passe incorrect" testId="se-bad">Réessayez ou demandez un lien de connexion.</Banner> : null}
        </div>
        <div ref={inputRef}><PasswordField label="Mot de passe" value={r.password} onChange={(v) => a.set((d) => { d.reconnect.password = v; if (d.reconnect.error === 'bad') d.reconnect.error = ''; })} testId="se-password" error={r.error === 'bad' ? 'Mot de passe incorrect.' : undefined} /></div>
        <div className="stack gap2 mt3">
          <Button block type="submit" icon="log-out" data-testid="se-submit" onClick={submit}>Se reconnecter</Button>
          <Button block variant="tertiary" onClick={() => { a.set((d) => { d.reconnect.error = ''; }); back('profile-edit'); }} data-testid="se-later">Plus tard</Button>
          <Button block variant="plain" size="sm" onClick={() => go('auth-login', [], { query: { next: nxt ? [nxt.id, ...nxt.params].join('/') : 'profile-edit' } })}>Utiliser un autre compte</Button>
        </div>
      </form>
    </div>
  );
}
