/** Banner — message persistant en tête de contenu (hors ligne, permission, sécurité). role=status (info) ou alert (danger). */
import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import type { Tone } from './Badge';
const ICON: Record<string, IconName> = { info: 'info', warning: 'triangle-alert', danger: 'circle-alert', success: 'circle-check', neutral: 'info' };
export function Banner({ tone = 'info', title, children, icon, actions, testId }: { tone?: Exclude<Tone, 'brand'>; title?: string; children?: ReactNode; icon?: IconName; actions?: ReactNode; testId?: string }) {
  return (
    <div className="l-banner" data-tone={tone} role={tone === 'danger' ? 'alert' : 'status'} data-testid={testId}>
      <Icon name={icon ?? ICON[tone]} size={20} style={{ flex: 'none', marginTop: 1 }} />
      <div className="grow">
        {title ? <b>{title}</b> : null}
        {children}
        {actions ? <div className="l-banner-actions">{actions}</div> : null}
      </div>
    </div>
  );
}
