/**
 * Confidentialité (planche 35.3) + zone d'exclusion du domicile + IA santé (opt-in RGPD art. 9, désactivé par défaut).
 * La localisation passe par la machine PERMISSION du store ; la permission native reste « à vérifier ».
 */
import { useDemo } from '../../core/store';
import { useAccount } from './state';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { Toggle } from '../../ds/Form';
import { Segmented } from '../../ds/Segmented';
import { Banner } from '../../ds/Banner';
import { Avatar } from '../../ds/Identity';
import { Icon } from '../../ds/Icon';
import { EmptyState } from '../../ds/States';
import { ME } from '../../core/store';

const ZONES: { id: '0' | '200' | '400' | '800'; label: string }[] = [
  { id: '0', label: 'Désactivée' }, { id: '200', label: '200 m' }, { id: '400', label: '400 m' }, { id: '800', label: '800 m' },
];

export default function PrivacySettings() {
  const s = useDemo();
  const acc = useAccount();
  const pv = s.privacy;
  const loc = s.perms.location;

  if (s.env.session === 'guest') {
    return (
      <div className="screen" data-testid="privacy-settings">
        <AppHeader title="Confidentialité" />
        <div className="screen-scroll">
          <EmptyState icon="lock" title="Connectez-vous pour gérer la confidentialité">Les réglages de profil et de partage sont liés à votre compte.</EmptyState>
        </div>
      </div>
    );
  }

  const setLocation = (on: boolean) => {
    if (!on) { if (s.permission('location', 'REVOKE')) s.toast({ tone: 'info', textFr: 'Localisation coupée (simulé)' }); return; }
    if (loc === 'notAsked') { s.permission('location', 'EXPLAIN'); s.permission('location', 'ALLOW'); }
    else if (loc === 'explained') s.permission('location', 'ALLOW');
    else { s.toast({ tone: 'warning', textFr: 'Réactivez la localisation dans les réglages du téléphone (à vérifier)' }); return; }
    s.toast({ tone: 'success', textFr: 'Localisation autorisée (simulé)' });
  };

  return (
    <div className="screen" data-testid="privacy-settings">
      <AppHeader title="Confidentialité" />
      <div className="screen-scroll">
        <LargeTitle title="Confidentialité" sub="Choisissez ce qui est visible sur votre profil et comment l’app utilise votre position." />
        {s.env.net === 'offline' ? <div className="px4 mt3"><Banner tone="warning" title="Hors ligne">Les changements seront enregistrés au retour du réseau.</Banner></div> : null}
        {loc === 'denied' ? <div className="px4 mt3"><Banner tone="warning" title="Localisation refusée" testId="privacy-denied">Réactivez-la dans les réglages du téléphone (à vérifier : permission native).</Banner></div> : null}

        <div className="px4 mt3">
          <div className="l-card row gap3" style={{ alignItems: 'center' }}>
            <Avatar id={ME} size={52} />
            <div className="grow"><b>Tony Martin</b><div className="t-sub c2">{pv.profilePublic ? 'Profil public : visible par la communauté LKDV' : 'Visible par les participants de mes voyages'}</div></div>
          </div>
        </div>

        <Section title="Visibilité de mon profil">
          <Row icon="users" title="Profil public" sub="Votre nom et vos aventures publiques" trailing={<Toggle label="Profil public" testId="privacy-public" checked={pv.profilePublic} onChange={(v) => s.set((d) => { d.privacy.profilePublic = v; })} />} />
          <Row icon="trending-up" title="Afficher mes statistiques" trailing={<Toggle label="Afficher mes statistiques" testId="privacy-stats" checked={acc.statsVisible} onChange={(v) => useAccount.getState().set((d) => { d.statsVisible = v; })} />} />
        </Section>

        <Section title="Localisation" footer="Permission native : à vérifier sur iOS et Android.">
          <Row icon="map-pin" title="Autoriser la localisation" sub={loc === 'granted' ? 'Pour les cartes, itinéraires et la sécurité' : 'Non autorisée'} testId="privacy-location"
            trailing={<Toggle label="Autoriser la localisation" checked={loc === 'granted'} onChange={setLocation} />} />
          <Row icon="navigation" title="Partage de position en voyage" value={pv.liveShare ? 'Actif' : 'Sur invitation'}
            trailing={<Toggle label="Partage de position en voyage" testId="privacy-liveshare" checked={pv.liveShare} onChange={(v) => s.set((d) => { d.privacy.liveShare = v; })} />} />
          <div className="l-row" style={{ flexWrap: 'wrap', cursor: 'default' }}>
            <span className="l-row-icon"><Icon name="map-pin-off" size={18} /></span>
            <span className="l-row-main"><span className="l-row-title" style={{ display: 'block' }}>Zone d’exclusion du domicile</span><span className="l-row-sub" style={{ display: 'block' }}>Votre position n’est pas partagée à moins de cette distance.</span></span>
            <div style={{ width: '100%', marginTop: 8 }}>
              <Segmented label="Zone d’exclusion du domicile" value={String(pv.exclusionZoneM) as '400'} options={ZONES}
                onChange={(v) => s.set((d) => { d.privacy.exclusionZoneM = Number(v); })} />
            </div>
          </div>
        </Section>

        <Section title="Données de santé et IA" footer="Désactivé par défaut. Révocable à tout moment ; sans effet sur les données déjà traitées (à vérifier avec le DPO).">
          <Row icon="heart-pulse" title="Analyse IA de mes données de santé" sub="Fréquence cardiaque et effort, uniquement si vous l’acceptez explicitement (RGPD art. 9)."
            trailing={<Toggle label="Analyse IA de mes données de santé" testId="privacy-health-ai" checked={pv.healthAi} onChange={(v) => s.set((d) => { d.privacy.healthAi = v; })} />} />
        </Section>
        <div className="px4 mt3 t-foot c2">Vos données restent privées et ne sont jamais partagées sans votre accord.</div>
      </div>
    </div>
  );
}
