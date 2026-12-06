/** Avatar, IdentityPill (canonique : IdentityPill/PostAuthorPill du dépôt). Couleur dérivée de l'id ; initiales lisibles (contraste ≥ 4.5). */
import { PEOPLE } from '../data/people';
const COLORS = ['#2F6B4F', '#2C5F8A', '#7A4E7E', '#8A5A2B', '#1F6E7A', '#6A5A3E', '#5A6FA8', '#9A4F5F'];
export function Avatar({ id, size = 36 }: { id: string; size?: number }) {
  const p = PEOPLE[id];
  const i = [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length;
  return <span className="l-avatar" style={{ width: size, height: size, background: COLORS[i], fontSize: size * 0.38 }} aria-hidden>{p ? p.nameFr.split(' ').map((s) => s[0]).join('').slice(0, 2) : '?'}</span>;
}
export function IdentityPill({ id, sub, role, size = 36 }: { id: string; sub?: string; role?: string; size?: number }) {
  const p = PEOPLE[id];
  return (
    <span className="l-identity">
      <Avatar id={id} size={size} />
      <span style={{ minWidth: 0 }}>
        <span className="t-sub w6 row gap2" style={{ display: 'flex' }}><span className="ellipsis">{p?.nameFr ?? 'Membre'}</span>{role ? <span className="l-badge" data-tone="brand">{role}</span> : null}</span>
        {sub ? <span className="t-cap c2" style={{ display: 'block' }}>{sub}</span> : null}
      </span>
    </span>
  );
}
