/** Sécurité du compte (planche 35.4). Déconnexion d'un appareil réelle dans la tranche ; changement de mot de passe SIMULÉ (aucun e-mail envoyé). */
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { transition } from '../../core/transition';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { Toggle } from '../../ds/Form';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { EmptyState } from '../../ds/States';
import { Icon } from '../../ds/Icon';
import { DELETION, useAccount } from './state';

export default function AccountSecurity() {
  const s = useDemo();
  const a = useAccount();
  const offline = s.env.net === 'offline';

  if (s.env.session === 'guest') {
    return (
      <div className="screen" data-testid="account-security">
        <AppHeader title="Sécurité du compte" />
        <div className="screen-scroll">
          <EmptyState icon="lock" title="Connectez-vous pour gérer la sécurité" testId="security-guest">Mot de passe, validation en deux étapes et appareils sont liés à votre compte.</EmptyState>
        </div>
      </div>
    );
  }

  const revoke = (id: string) => {
    const ss = a.sessions.find((x) => x.id === id);
    if (!ss) return;
    if (ss.current) { s.toast({ tone: 'warning', textFr: 'Vous ne pouvez pas déconnecter cet appareil' }); return; }
    useAccount.getState().set((d) => { d.sessions = d.sessions.filter((x) => x.id !== id); });
    s.toast({ tone: 'success', textFr: `${ss.labelFr} déconnecté` });
  };

  const cancelDeletion = () => {
    const nxt = transition(DELETION, a.deletion, 'CANCEL', 'account');
    if (!nxt) return;
    useAccount.getState().set((d) => { d.deletion = nxt; });
    s.toast({ tone: 'success', textFr: 'Suppression annulée' });
  };

  return (
    <div className="screen" data-testid="account-security">
      <AppHeader title="Sécurité du compte" />
      <div className="screen-scroll">
        <LargeTitle title="Sécurité du compte" sub="Protégez votre compte, gérez vos appareils et vos données." />
        <div className="px4 mt3 stack gap2">
          {s.env.session === 'expired' ? <Banner tone="warning" title="Session expirée" testId="security-expired">Reconnectez-vous pour modifier la sécurité du compte.</Banner> : null}
          {offline ? <Banner tone="warning" title="Hors ligne">Les modifications de sécurité demandent une connexion.</Banner> : null}
          {a.deletion === 'scheduled' ? (
            <Banner tone="danger" title="Suppression du compte programmée (simulée)" testId="security-deletion"
              actions={<Button size="sm" variant="secondary" onClick={cancelDeletion} data-testid="cancel-deletion">Annuler la suppression</Button>}>
              Rien n’est effacé dans cette maquette.
            </Banner>
          ) : null}
        </div>

        <Section title="Connexion">
          <Row icon="lock" title="Modifier mon mot de passe" sub="Un lien de changement serait envoyé par e-mail (simulé)" disabled={offline || s.env.session === 'expired'}
            onClick={() => s.toast({ tone: 'info', textFr: 'Demande simulée : aucun e-mail envoyé (démo)' })} testId="security-password" />
          <Row icon="shield-check" title="Validation en deux étapes" value={a.twoFactor ? 'Activée' : 'Désactivée'}
            trailing={<Toggle label="Validation en deux étapes" testId="security-2fa" checked={a.twoFactor} onChange={(v) => useAccount.getState().set((d) => { d.twoFactor = v; })} />} />
        </Section>

        <Section title="Appareils connectés" footer="Déconnecter un appareil l’oblige à se reconnecter.">
          {a.sessions.map((ss) => (
            <Row key={ss.id} icon={ss.labelFr.startsWith('iPhone') || ss.labelFr.startsWith('iPad') ? 'smartphone' : 'globe'} title={ss.labelFr} sub={ss.subFr}
              value={ss.current ? <span className="row gap1" style={{ alignItems: 'center' }}><Icon name="check" size={14} />Actuel</span> : undefined}
              trailing={ss.current ? null : <Button size="sm" variant="plain" onClick={() => revoke(ss.id)} data-testid={`revoke-${ss.id}`}>Déconnecter</Button>} />
          ))}
        </Section>

        <Section title="Données">
          <Row icon="trash" title="Supprimer mon compte" onClick={() => go('account-delete-confirm')} testId="security-delete"
            value={<span style={{ color: 'var(--color-evidence-blocked)' }}>Action définitive</span>} />
        </Section>
      </div>
    </div>
  );
}
