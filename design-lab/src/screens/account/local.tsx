/**
 * Primitives locales au domaine (manques DS signalés dans le rapport) :
 *  - TypedConfirm : dialogue destructif dont l'action reste désactivée tant que le mot de confirmation n'est pas tapé
 *    (manque DS : ConfirmDialog n'accepte pas `disabled`).
 *  - HexBadge : badge hexagonal de verre (planche 14.1), libellé texte pour l'état verrouillé.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from '../../ds/Button';
import { Icon, type IconName } from '../../ds/Icon';

export function TypedConfirm({ open, title, children, confirmLabel, disabled, onConfirm, onCancel, testId }:
  { open: boolean; title: string; children?: ReactNode; confirmLabel: string; disabled?: boolean; onConfirm: () => void; onCancel: () => void; testId?: string }) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="l-dialog-wrap" onClick={onCancel}>
      <div className="l-dialog" role="alertdialog" aria-modal="true" aria-labelledby="typed-dlg-t" onClick={(e) => e.stopPropagation()} data-testid={testId} style={{ background: 'var(--theme-forest-opaque-strong)', color: 'var(--ink)' }}>
        <h2 id="typed-dlg-t" className="t-title3" style={{ margin: '0 0 8px' }}>{title}</h2>
        {children ? <div className="t-sub c2">{children}</div> : null}
        <div className="row gap2 mt4" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Button ref={cancelRef as any} variant="tertiary" size="sm" onClick={onCancel} data-testid="typed-cancel">Annuler</Button>
          <Button variant="destructive" size="sm" disabled={disabled} onClick={onConfirm} data-testid="typed-confirm">{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}

export function HexBadge({ icon, labelFr, locked }: { icon: IconName; labelFr: string; locked?: boolean }) {
  return (
    <span className="row" style={{ flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 56 }} data-locked={locked ? 'true' : undefined}>
      <span aria-hidden style={{
        width: 52, height: 52, display: 'grid', placeItems: 'center', borderRadius: 14, transform: 'rotate(0deg)',
        background: locked ? 'var(--glass)' : 'var(--theme-forest-accent)', color: locked ? 'var(--ink-2)' : 'var(--ink)',
        clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
      }}>
        <Icon name={locked ? 'lock' : icon} size={20} />
      </span>
      <span className="t-cap c2" style={{ textAlign: 'center' }}>{labelFr}</span>
    </span>
  );
}
