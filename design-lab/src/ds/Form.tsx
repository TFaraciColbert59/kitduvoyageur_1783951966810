/**
 * Formulaires : TextField, TextArea, SearchField, Toggle, Stepper, Checkbox.
 * Libellé visible toujours présent ; erreur reliée par aria-describedby ; le champ focalisé reste visible au-dessus du clavier
 * (scrollIntoView block:'center' + --kb dans la feuille — voir Sheet).
 */
import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Icon } from './Icon';

function keepVisible(e: React.FocusEvent<HTMLElement>) {
  const el = e.currentTarget;
  setTimeout(() => el.scrollIntoView({ block: 'center', behavior: document.documentElement.dataset.motion === 'reduced' ? 'auto' : 'smooth' }), 60);
}

export function TextField({ label, hint, error, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  const id = useId();
  return (
    <div className="l-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="l-input" aria-invalid={error ? true : undefined} aria-describedby={hint || error ? `${id}-h` : undefined} onFocus={keepVisible} {...rest} />
      {error ? <span id={`${id}-h`} className="l-error"><Icon name="circle-alert" size={14} />{error}</span> : hint ? <span id={`${id}-h`} className="l-hint">{hint}</span> : null}
    </div>
  );
}
export function TextArea({ label, hint, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <div className="l-field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} className="l-input" onFocus={keepVisible} aria-describedby={hint ? `${id}-h` : undefined} {...rest} />
      {hint ? <span id={`${id}-h`} className="l-hint">{hint}</span> : null}
    </div>
  );
}
export function SearchField({ value, onChange, placeholder, onMap, label = 'Rechercher', onSubmit, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; onMap?: boolean; label?: string; onSubmit?: () => void; autoFocus?: boolean }) {
  return (
    <form role="search" className="l-search" data-on-map={onMap ? 'true' : undefined} onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }}>
      <Icon name="search" size={18} className="c2" />
      <input type="search" aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} enterKeyHint="search" autoFocus={autoFocus} />
      {value ? <button type="button" className="l-iconbtn" style={{ width: 36, height: 36 }} aria-label="Effacer la recherche" onClick={() => onChange('')}><Icon name="x" size={16} /></button> : null}
    </form>
  );
}
export function Toggle({ checked, onChange, label, testId }: { checked: boolean; onChange: (v: boolean) => void; label: string; testId?: string }) {
  return <button type="button" role="switch" className="l-toggle" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} data-testid={testId} />;
}
export function Stepper({ value, onChange, min = 0, max = 99, label, format }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string; format?: (v: number) => string }) {
  return (
    <div className="l-stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`Diminuer ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}><Icon name="minus" size={16} /></button>
      <output aria-live="polite">{format ? format(value) : value}</output>
      <button type="button" aria-label={`Augmenter ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}><Icon name="plus" size={16} /></button>
    </div>
  );
}
export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} className="l-check" data-on={checked} onClick={() => onChange(!checked)} style={{ minWidth: 44, minHeight: 44, border: 0, background: 'transparent', display: 'grid', placeItems: 'center' }}>
      <span className="l-check" data-on={checked}>{checked ? <Icon name="check" size={16} stroke={3} /> : null}</span>
    </button>
  );
}
