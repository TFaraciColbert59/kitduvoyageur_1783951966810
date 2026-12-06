/** Segmented — sous-volets (2 à 4). role=tablist, flèches gauche/droite au clavier. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="l-seg" role="tablist" aria-label={label}
      onKeyDown={(e) => {
        const i = options.findIndex((o) => o.id === value);
        if (e.key === 'ArrowRight') onChange(options[(i + 1) % options.length].id);
        if (e.key === 'ArrowLeft') onChange(options[(i - 1 + options.length) % options.length].id);
      }}>
      {options.map((o) => (
        <button key={o.id} role="tab" type="button" aria-selected={o.id === value} tabIndex={o.id === value ? 0 : -1} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}
