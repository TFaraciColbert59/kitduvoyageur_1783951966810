/** Formats FR (régionalisables : toutes les chaînes passent par Intl ; unités impériales prévues via prefs.units). */
const nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
export const km = (v: number) => `${nf1.format(v)} km`;
export const m = (v: number) => `${nf0.format(Math.round(v))} m`;
export const dplus = (v: number) => `+${nf0.format(Math.round(v))} m`;
export const money = (v: number) => eur.format(v);
export const num = (v: number) => nf1.format(v);
export function dur(min: number) {
  const h = Math.floor(min / 60), mm = Math.round(min % 60);
  return h ? `${h} h ${String(mm).padStart(2, '0')}` : `${mm} min`;
}
export const kg = (g: number) => `${nf1.format(g / 1000)} kg`;
