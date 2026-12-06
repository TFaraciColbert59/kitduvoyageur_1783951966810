/** Réglages (planche 14.4) : accès aux sous-réglages ; les deux interrupteurs modifient réellement s.prefs. */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { Toggle } from '../../ds/Form';
import { Banner } from '../../ds/Banner';

export default function SettingsHome() {
  const s = useDemo();
  const p = s.prefs;
  return (
    <div className="screen" data-testid="settings-home">
      <AppHeader />
      <div className="screen-scroll">
        <LargeTitle title="Réglages" />
        {s.env.session === 'guest' ? <div className="px4 mt3"><Banner tone="info" title="Mode invité">Connectez-vous pour synchroniser vos réglages.</Banner></div> : null}
        <Section>
          <Row icon="user" title="Accessibilité" onClick={() => go('accessibility-settings')} testId="set-accessibility" />
          <Row icon="shield-check" title="Confidentialité" onClick={() => go('privacy-settings')} testId="set-privacy" />
          <Row icon="lock" title="Autorisations" sub="Position, données d’activité, photos" onClick={() => go('devices')} testId="set-permissions" />
          <Row icon="globe" title="Langue et unités" value={p.units === 'metric' ? 'Français · Métrique' : 'Français · Impérial'} />
          <Row icon="plane" title="Mode hors ligne" value={s.env.net === 'offline' ? 'Activé' : 'Désactivé'} />
          <Row icon="wallet" title="Abonnements" value="Non disponible (démo)" />
          <Row icon="circle-help" title="Assistance" onClick={() => go('help-center')} testId="set-help" />
          <Row icon="lock" title="Sécurité du compte" onClick={() => go('account-security')} testId="set-security" />
        </Section>
        <Section footer="Les deux interrupteurs ci-dessous s’appliquent immédiatement à toute l’app.">
          <Row icon="activity" title="Réduire les animations" sub="Limite les mouvements de l’interface"
            trailing={<Toggle label="Réduire les animations" testId="set-motion" checked={p.motion === 'reduced'} onChange={(v) => s.setPrefs({ motion: v ? 'reduced' : 'normal' })} />} />
          <Row icon="eye" title="Contraste renforcé" sub="Améliore la lisibilité"
            trailing={<Toggle label="Contraste renforcé" testId="set-contrast" checked={p.contrast === 'more'} onChange={(v) => s.setPrefs({ contrast: v ? 'more' : 'normal' })} />} />
        </Section>
      </div>
    </div>
  );
}
