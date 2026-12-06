/** Bienvenue : globe décoratif (SVG généré, aucune image distante), « Commencer » et lien « Se connecter ». */
import { go } from '../../core/router';
import { useAuth, SCRIM, Cta } from './local';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';

function Globe() {
  return (
    <svg viewBox="0 0 200 200" width="100%" style={{ maxWidth: 250, display: 'block', margin: '0 auto', filter: 'drop-shadow(0 12px 24px rgba(10,24,16,0.35))' }} role="img" aria-label="Globe terrestre (illustration)">
      <defs>
        <radialGradient id="gl-sea" cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#6FA3C9" /><stop offset="0.6" stopColor="#2F6A99" /><stop offset="1" stopColor="#173F63" /></radialGradient>
        <radialGradient id="gl-shade" cx="35%" cy="30%" r="75%"><stop offset="0.55" stopColor="rgba(255,255,255,0)" /><stop offset="1" stopColor="rgba(10,24,40,0.5)" /></radialGradient>
        <clipPath id="gl-clip"><circle cx="100" cy="100" r="96" /></clipPath>
      </defs>
      <circle cx="100" cy="100" r="96" fill="url(#gl-sea)" />
      <g clipPath="url(#gl-clip)" fill="#5E9A54" opacity="0.95">
        <path d="M70 52c14-6 26 2 34 8 8-4 18-2 22 6-6 8-4 14-14 16-6 10-18 8-26 14-10-4-22 0-30-8 2-12 4-24 14-36Z" />
        <path d="M60 104c10-6 20-2 28 4 6 10 2 22-6 30-8-2-18-4-22-14 0-8-2-14 0-20Z" />
        <path d="M114 96c12-4 26 2 32 12-2 12-12 20-24 22-8-8-14-20-8-34Z" fill="#7BAE62" />
      </g>
      <g clipPath="url(#gl-clip)" fill="rgba(255,255,255,0.75)"><ellipse cx="60" cy="70" rx="22" ry="7" /><ellipse cx="140" cy="62" rx="26" ry="6" /><ellipse cx="120" cy="140" rx="24" ry="7" /><ellipse cx="72" cy="150" rx="18" ry="5" /></g>
      <circle cx="100" cy="100" r="96" fill="url(#gl-shade)" />
    </svg>
  );
}

export default function Welcome() {
  const set = useAuth((s) => s.set);
  return (
    <div className="screen" data-testid="onboarding-welcome">
      <AppHeader />
      <div className="screen-scroll no-tabbar" style={{ display: 'flex', flexDirection: 'column', paddingBottom: 0 }}>
        <div style={{ flex: '1 1 auto', display: 'grid', alignContent: 'center', minHeight: 0, padding: '8px 0' }}><Globe /></div>
        <div style={{ ...SCRIM, textAlign: 'center', padding: '16px 14px' }}>
          <h1 className="t-large" style={{ margin: 0, fontWeight: 400, fontSize: "calc(30px * var(--text-scale))", lineHeight: 1.15 }}>Bienvenue dans LKDV</h1>
          <p className="t-body c2" style={{ margin: '10px auto 0', maxWidth: 300 }}>L’app outdoor pour explorer, préparer et vivre vos aventures.</p>
        </div>
        <div className="stack gap2" style={{ padding: '22px 0 calc(var(--safe-bottom) + 18px)', alignItems: 'center' }}>
          <Button block size="lg" onClick={() => { set((d) => { d.flow = 'onboarding'; }); go('onboarding-activities'); }} data-testid="welcome-start"><Cta>Commencer</Cta></Button>
          <Button variant="plain" onClick={() => go('auth-login')} data-testid="welcome-login">Se connecter</Button>
        </div>
      </div>
    </div>
  );
}
