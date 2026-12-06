/** Données : KpiRow, ProgressBar, StepDots, ElevationProfile (SVG accessible : résumé texte + table cachée). */
import { useMemo } from 'react';

export function KpiRow({ items, testId }: { items: { value: string; label: string }[]; testId?: string }) {
  return (
    <div className="l-kpis" style={{ ['--n' as any]: items.length }} data-testid={testId}>
      {items.map((k) => <div key={k.label} className="l-kpi"><div className="l-kpi-v">{k.value}</div><div className="l-kpi-l">{k.label}</div></div>)}
    </div>
  );
}
export function ProgressBar({ value, label }: { value: number; label: string }) {
  return <div className="l-progress" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}
export function StepDots({ total, done, label }: { total: number; done: number; label: string }) {
  return <div className="l-steps" role="progressbar" aria-label={label} aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>{Array.from({ length: total }, (_, i) => <i key={i} data-done={i < done} />)}</div>;
}

export function ElevationProfile({ alts, distanceKm, height = 88, marker, highlight, onSelect, label = 'Profil altimétrique' }: { alts: number[]; distanceKm: number; height?: number; marker?: number; highlight?: [number, number] | null; onSelect?: (index: number) => void; label?: string }) {
  const w = 320;
  const { path, area, min, max } = useMemo(() => {
    const min = Math.min(...alts), max = Math.max(...alts); const span = Math.max(40, max - min);
    const pts = alts.map((a, i) => [(i / (alts.length - 1)) * w, height - 8 - ((a - min) / span) * (height - 22)] as const);
    const path = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    return { path, area: `${path} L${w},${height} L0,${height} Z`, min, max };
  }, [alts, height]);
  const x = (i: number) => (i / (alts.length - 1)) * w;
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${w} ${height}`} width="100%" height={height} role="img" aria-label={`${label} : de ${Math.round(min)} m à ${Math.round(max)} m sur ${distanceKm.toLocaleString('fr-FR')} km`} preserveAspectRatio="none"
        onClick={onSelect ? (e) => { const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); onSelect(Math.round(((e.clientX - r.left) / r.width) * (alts.length - 1))); } : undefined}
        style={{ cursor: onSelect ? 'pointer' : undefined, display: 'block' }}>
        <defs><linearGradient id="elev" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#226148" stopOpacity="0.28" /><stop offset="1" stopColor="#226148" stopOpacity="0.02" /></linearGradient></defs>
        <path d={area} fill="url(#elev)" />
        {highlight ? <rect x={x(highlight[0])} y={0} width={Math.max(2, x(highlight[1]) - x(highlight[0]))} height={height} fill="#C2702E" opacity={0.16} /> : null}
        <path d={path} fill="none" stroke="#226148" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        {marker !== undefined ? <circle cx={x(marker)} cy={height / 2} r={0} /> : null}
        {marker !== undefined ? <line x1={x(marker)} x2={x(marker)} y1={0} y2={height} stroke="#2C6FB7" strokeWidth={2} vectorEffect="non-scaling-stroke" /> : null}
      </svg>
      <figcaption className="row between t-cap c2 t-num" style={{ marginTop: 4 }}><span>{Math.round(min).toLocaleString('fr-FR')} m</span><span>{distanceKm.toLocaleString('fr-FR')} km</span><span>{Math.round(max).toLocaleString('fr-FR')} m</span></figcaption>
    </figure>
  );
}
