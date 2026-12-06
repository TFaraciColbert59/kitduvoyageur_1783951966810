/**
 * Contraste WCAG 2.2 (formule de luminance relative) + composition d'un verre translucide sur un fond.
 * Utilisé par le catalogue (matrice en direct) et par les tests (tests/contrast.test.ts).
 */
export type RGB = [number, number, number];
export type RGBA = [number, number, number, number];

export function parseColor(input: string): RGBA | null {
  const s = input.trim();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split('').map((c) => c + c).join('') : hex[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
  }
  const m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)$/i);
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return [+m[1], +m[2], +m[3], a];
  }
  return null;
}

const lin = (c: number) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const luminance = ([r, g, b]: RGB) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export function ratio(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** Verre (rgba) posé sur un fond opaque, le fond étant d'abord assombri par `dim` (backdrop-filter: brightness). */
export function over(glass: RGBA, backdrop: RGB, dim = 1): RGB {
  const [r, g, b, a] = glass;
  return [r, g, b].map((c, i) => Math.round(a * c + (1 - a) * backdrop[i] * dim)) as RGB;
}

/** Fonds de référence échantillonnés sur les rendus photo (public/imagery) : pire cas = neige/calcaire. */
export const BACKDROPS: { id: string; labelFr: string; rgb: RGB }[] = [
  { id: 'dark', labelFr: 'Photo sombre (forêt)', rgb: [46, 74, 54] },
  { id: 'mid', labelFr: 'Photo moyenne (alpage)', rgb: [120, 135, 110] },
  { id: 'light', labelFr: 'Photo claire (neige, calcaire)', rgb: [215, 222, 214] },
];

export const AA_TEXT = 4.5;
export const AA_LARGE = 3;
