/** États transverses : EmptyState, ErrorState (récupérable), Skeleton, LoadingSteps (progression par étapes, annulable). */
import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { Button } from './Button';

export function EmptyState({ icon = 'compass', title, children, action, testId }: { icon?: IconName; title: string; children?: ReactNode; action?: ReactNode; testId?: string }) {
  return (
    <div className="l-empty" data-testid={testId}>
      <div className="l-empty-icon"><Icon name={icon} size={28} /></div>
      <h3 className="t-headline" style={{ margin: 0 }}>{title}</h3>
      {children ? <p className="t-sub c2" style={{ margin: 0, maxWidth: 300 }}>{children}</p> : null}
      {action ? <div className="mt3">{action}</div> : null}
    </div>
  );
}
export function ErrorState({ title = 'Impossible de charger', children, onRetry, retryLabel = 'Réessayer', testId }: { title?: string; children?: ReactNode; onRetry?: () => void; retryLabel?: string; testId?: string }) {
  return (
    <EmptyState icon="cloud-off" title={title} testId={testId} action={onRetry ? <Button variant="secondary" icon="refresh" onClick={onRetry}>{retryLabel}</Button> : undefined}>
      {children}
    </EmptyState>
  );
}
export function Skeleton({ h = 16, w = '100%', r }: { h?: number; w?: number | string; r?: number }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r }} aria-hidden />;
}
export function LoadingSteps({ steps, current, onCancel }: { steps: string[]; current: number; onCancel?: () => void }) {
  return (
    <div className="stack gap3" role="status" aria-live="polite">
      {steps.map((s, i) => (
        <div key={s} className="row gap3">
          <span style={{ width: 24, height: 24, borderRadius: 12, display: 'grid', placeItems: 'center', background: i < current ? 'var(--action)' : 'var(--muted)', color: '#fff', flex: 'none' }}>
            {i < current ? <Icon name="check" size={14} stroke={3} /> : i === current ? <Icon name="refresh" size={14} className="spin" style={{ color: 'var(--action)' }} /> : null}
          </span>
          <span className={i <= current ? 't-body' : 't-body c3'}>{s}</span>
        </div>
      ))}
      {onCancel ? <Button variant="plain" onClick={onCancel}>Annuler</Button> : null}
    </div>
  );
}
