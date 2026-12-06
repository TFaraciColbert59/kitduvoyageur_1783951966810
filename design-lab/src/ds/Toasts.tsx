/** Toasts — retour bref (≤ 4,2 s), role=status ; une action d'annulation possible. Jamais pour une erreur bloquante (→ Banner/Dialog). */
import { useDemo } from '../core/store';
import { Icon } from './Icon';
const ICON = { success: 'circle-check', info: 'info', warning: 'triangle-alert', danger: 'circle-alert' } as const;
const COLOR = { success: 'var(--color-status-success-fg)', info: 'var(--color-status-info-fg)', warning: 'var(--color-status-warning-fg)', danger: 'var(--color-status-danger-fg)' };
export function Toasts() {
  const toasts = useDemo((s) => s.toasts);
  const dismiss = useDemo((s) => s.dismissToast);
  return (
    <div className="l-toasts" aria-live="polite" role="status">
      {toasts.map((t) => (
        <div key={t.id} className="l-toast" data-testid="toast">
          <Icon name={ICON[t.tone]} size={20} style={{ color: COLOR[t.tone], flex: 'none' }} />
          <span className="grow">{t.textFr}</span>
          {t.actionFr ? <button type="button" className="l-btn" data-variant="plain" data-size="sm" onClick={() => { t.action?.(); dismiss(t.id); }}>{t.actionFr}</button> : null}
        </div>
      ))}
    </div>
  );
}
