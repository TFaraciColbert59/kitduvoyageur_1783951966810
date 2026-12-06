/** Section + Row — listes groupées iOS (InsetGrouped). Une ligne cliquable est un <button> ; chevron si elle navigue. */
import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export function Section({ title, action, children, footer }: { title?: string; action?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="l-section">
      {title || action ? <div className="l-section-title"><h2 className="t-headline" style={{ margin: 0 }}>{title}</h2>{action}</div> : null}
      <div className="l-group">{children}</div>
      {footer ? <p className="t-foot c2" style={{ margin: '8px 4px 0' }}>{footer}</p> : null}
    </section>
  );
}

export function Row({ icon, iconColor, title, sub, value, onClick, chevron, trailing, testId, disabled }: { icon?: IconName | string; iconColor?: string; title: ReactNode; sub?: ReactNode; value?: ReactNode; onClick?: () => void; chevron?: boolean; trailing?: ReactNode; testId?: string; disabled?: boolean }) {
  const inner = (
    <>
      {icon ? <span className="l-row-icon" style={iconColor ? { color: iconColor } : undefined}><Icon name={icon} size={18} /></span> : null}
      <span className="l-row-main"><span className="l-row-title" style={{ display: 'block' }}>{title}</span>{sub ? <span className="l-row-sub" style={{ display: 'block' }}>{sub}</span> : null}</span>
      {value ? <span className="l-row-value">{value}</span> : null}
      {trailing}
      {chevron ?? onClick ? <Icon name="chevron-right" size={18} className="l-row-chev" /> : null}
    </>
  );
  return onClick
    ? <button type="button" className="l-row" onClick={onClick} data-noicon={icon ? undefined : 'true'} data-testid={testId} disabled={disabled}>{inner}</button>
    : <div className="l-row" data-noicon={icon ? undefined : 'true'} data-testid={testId}>{inner}</div>;
}
