/**
 * Confirmation de suppression du compte (modale destructive, planche 35.4).
 * L'action reste désactivée tant que le mot « SUPPRIMER » n'est pas tapé. Hors ligne : refusé. Déjà programmée : refusé.
 * Démo : la suppression est seulement PROGRAMMÉE dans la tranche, rien n'est effacé.
 */
import { useDemo } from '../../core/store';
import { back } from '../../core/router';
import { transition } from '../../core/transition';
import { TextField } from '../../ds/Form';
import { Banner } from '../../ds/Banner';
import { DELETE_WORD, DELETION, useAccount } from './state';
import { TypedConfirm } from './local';
import type { ScreenProps } from '../types';

export default function AccountDeleteConfirm(_: ScreenProps) {
  const s = useDemo();
  const a = useAccount();
  const offline = s.env.net === 'offline';
  const scheduled = a.deletion === 'scheduled';
  const typedOk = a.typedWord.trim().toUpperCase() === DELETE_WORD;
  const close = () => back('account-security');

  const confirm = () => {
    if (offline) { s.toast({ tone: 'danger', textFr: 'Hors ligne : suppression refusée, réessayez une fois connecté' }); return; }
    const nxt = transition(DELETION, a.deletion, 'CONFIRM', 'account');
    if (!nxt) { s.toast({ tone: 'warning', textFr: 'Suppression déjà programmée' }); return; }
    useAccount.getState().set((d) => { d.deletion = nxt; d.typedWord = ''; });
    s.toast({ tone: 'success', textFr: 'Suppression programmée (simulée, rien n’est effacé)' });
    close();
  };

  return (
    <div data-testid="account-delete-confirm">
      <TypedConfirm open title="Supprimer mon compte ?" confirmLabel="Supprimer le compte" disabled={!typedOk || offline || scheduled}
        onCancel={close} onConfirm={confirm} testId="delete-dialog">
        <p style={{ margin: '0 0 12px' }}>Cette action est définitive. Vos voyages, préférences et données seront supprimés.</p>
        {offline ? <Banner tone="warning" title="Hors ligne">Connexion requise pour supprimer le compte.</Banner> : null}
        {scheduled ? <Banner tone="danger" title="Déjà programmée">La suppression a déjà été demandée.</Banner> : null}
        <div className="mt3">
          <TextField label={`Tapez ${DELETE_WORD} pour confirmer`} value={a.typedWord} disabled={scheduled}
            onChange={(e) => useAccount.getState().set((d) => { d.typedWord = e.target.value; })} autoComplete="off" data-testid="delete-typed" />
        </div>
        <p className="t-cap c2" style={{ margin: '8px 0 0' }}>Démo : rien n’est effacé.</p>
      </TypedConfirm>
    </div>
  );
}
