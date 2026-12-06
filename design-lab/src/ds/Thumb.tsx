/** Thumb — vignette : image rendue depuis les vraies tuiles (src) ou, à défaut, paysage GÉNÉRATIF (SVG, aucune photo tierce). Variantes : montagne, lac, mer, forêt, neige, ville, intérieur, produit. */
import { hash, mulberry32 } from '../map/demoGeo';
type Kind = 'mountain' | 'lake' | 'sea' | 'forest' | 'snow' | 'city' | 'indoor' | 'product' | 'sky';
const PAL: Record<Kind, [string, string, string, string]> = {
  mountain: ['#CFE3EE', '#9DB7A2', '#6E8F74', '#3F5F48'], lake: ['#D8E8EF', '#8FBFA0', '#4F8F92', '#2E5E52'], sea: ['#DCEBF2', '#8EC3D8', '#3F8FAF', '#E8D9B5'],
  forest: ['#E1ECDA', '#7FA472', '#4C7A48', '#2E5236'], snow: ['#E3EEF6', '#F4F7F9', '#C9D8E4', '#8AA3B8'], city: ['#E9ECE6', '#C7CFC4', '#9AA79B', '#6C7D70'],
  indoor: ['#EEEAE3', '#D9D1C3', '#B9AE9B', '#7F7564'], product: ['#EDF1EA', '#D3EBD9', '#5B7F55', '#17402C'], sky: ['#1F3550', '#2C4A6B', '#5A6FA8', '#F4F1E0'],
};
export function Thumb({ seed, kind = 'mountain', w = 72, h = 72, label, radius, src }: { seed: string; kind?: Kind; w?: number | string; h?: number | string; label?: string; radius?: number; src?: string }) {
  // Vignette « photo » : rendu réel des tuiles (orthophoto IGN / Sentinel-2 + relief), produit par scripts/render-imagery.mjs.
  if (src) return <img className="l-thumb" src={src} width={typeof w === 'number' ? w : undefined} height={typeof h === 'number' ? h : undefined} alt={label ?? ''} style={{ width: w, height: h, objectFit: 'cover', borderRadius: radius }} loading="lazy" decoding="async" />;
  const r = mulberry32(hash(seed)); const p = PAL[kind];
  const ridge = (base: number, amp: number) => { let d = `M0,${base}`; for (let x = 0; x <= 100; x += 10) d += ` L${x},${base - r() * amp}`; return d + ' L100,100 L0,100 Z'; };
  return (
    <svg className="l-thumb" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" width={w} height={h} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ borderRadius: radius }}>
      <rect width="100" height="100" fill={p[0]} />
      {kind === 'sky' ? Array.from({ length: 24 }, (_, i) => <circle key={i} cx={r() * 100} cy={r() * 70} r={r() * 0.9 + 0.2} fill={p[3]} />) : null}
      {kind === 'product' ? <><rect x="30" y="22" width="40" height="58" rx="12" fill={p[2]} /><rect x="36" y="30" width="28" height="14" rx="5" fill={p[1]} /><rect x="40" y="56" width="20" height="16" rx="4" fill={p[3]} opacity="0.5" /></> : <>
        <path d={ridge(58, 30)} fill={p[1]} />
        <path d={ridge(74, 18)} fill={p[2]} />
        {kind === 'lake' || kind === 'sea' ? <ellipse cx="55" cy="86" rx="40" ry="9" fill={kind === 'sea' ? p[2] : '#7FB7C7'} /> : null}
        <path d={ridge(90, 8)} fill={p[3]} />
      </>}
    </svg>
  );
}
