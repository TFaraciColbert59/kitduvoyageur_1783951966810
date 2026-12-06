/**
 * ConfirmDialog — confirmation destructive ou engageante. Action destructive à droite, libellé explicite (« Supprimer le brouillon »,
 * jamais « OK »). Focus initial sur l'action la MOINS risquée. Échap = annuler.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from './Button';

export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel = 'Annuler', destructive, onConfirm, onCancel, testId }: { open: boolean; title: string; children?: ReactNode; confirmLabel: string; cancelLabel?: string; destructive?: boolean; onConfirm: () => void; onCancel: () => void; testId?: string }) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('keydown', k); prev?.focus?.(); };
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="l-dialog-wrap" onClick={onCancel}>
      <div className="l-dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" onClick={(e) => e.stopPropagation()} data-testid={testId}>
        <h2 id="dlg-t" className="t-title3" style={{ margin: '0 0 8px' }}>{title}</h2>
        {children ? <div className="t-sub c2">{children}</div> : null}
        <div className="row gap2 mt4" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Button ref={cancelRef as any} variant="tertiary" size="sm" onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={destructive ? 'destructive' : 'primary'} size="sm" onClick={onConfirm} data-testid="dialog-confirm">{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
