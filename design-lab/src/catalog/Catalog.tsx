/**
 * Catalogue interactif du design system (catalog.html). Pas de Storybook dans le dépôt → catalogue isolé.
 * Rend les vrais composants, lit les tokens en direct, calcule le contraste, relie chaque composant aux écrans qui l'utilisent.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { SPECS, FAMILIES, type Spec, type Demo } from './specs';
import { SCREEN_META } from '../screens/meta';
import { Toasts } from '../ds/Toasts';
import { parseColor, over, ratio, BACKDROPS, AA_TEXT, AA_LARGE, type RGB } from './contrast';

// Sources des écrans (lecture seule) → « Utilisé dans » calculé, jamais maintenu à la main.
const SOURCES = import.meta.glob('../screens/*/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
function usageOf(spec: Spec): { id: string; titleFr: string }[] {
  const files = Object.entries(SOURCES).filter(([, src]) => spec.exports.some((x) => new RegExp(`<${x}[\\s/>]|\\b${x}\\(`).test(src))).map(([p]) => p.replace('../screens/', ''));
  const byFolder = new Set(files.map((f) => f.split('/')[0]));
  return SCREEN_META.filter((m) => files.includes(m.file) || (m.file && byFolder.has(m.file.split('/')[0]) && files.some((f) => f.startsWith(m.file.split('/')[0] + '/') && !SCREEN_META.some((o) => o.file === f))))
    .map((m) => ({ id: m.id, titleFr: m.titleFr }));
}

type Prefs = { contrast: 'normal' | 'more'; transparency: 'normal' | 'reduced'; motion: 'normal' | 'reduced'; textScale: number; width: number; long: boolean; bg: 'photo' | 'map' | 'plain' };
const WIDTHS = [320, 375, 390, 430, 768];

const FOUNDATIONS = [
  { id: 'f-tokens', name: 'Tokens & couleurs' },
  { id: 'f-contrast', name: 'Contraste (WCAG 2.2 AA)' },
  { id: 'f-motion', name: 'Grammaire de mouvement' },
  { id: 'f-type', name: 'Typographie' },
];

/** Grammaire de mouvement : durée, courbe, interruption, version réduite (docs/handoff/motion.md reprend ce tableau). */
export const MOTION = [
  { id: 'tap', labelFr: 'Appui (scale 0,97)', dur: '--motion-duration-tap', ease: '--motion-easing-standard', interrupt: 'Relâcher annule ; pas d’action si on glisse hors du bouton.', reduced: 'Changement d’opacité seulement.' },
  { id: 'push', labelFr: 'Écran poussé', dur: '--motion-duration-push', ease: '--motion-easing-out', interrupt: 'Retour par glissement depuis le bord, suivi du doigt, annulable sous 35 % / 0,6 px/ms.', reduced: 'Fondu 120 ms, pas de translation.' },
  { id: 'sheet', labelFr: 'Feuille (crans)', dur: '--motion-duration-sheet', ease: '--motion-easing-glass', interrupt: 'La poignée reprend la feuille en vol ; la vitesse choisit le cran.', reduced: 'Saut direct au cran, sans ressort.' },
  { id: 'fade', labelFr: 'Apparition / toast', dur: '--motion-duration-fade', ease: '--motion-easing-standard', interrupt: 'Un nouveau toast remplace le plus ancien (3 max).', reduced: 'Identique (fondu court).' },
  { id: 'map', labelFr: 'Caméra carte (fitBounds)', dur: '--motion-duration-map', ease: '--motion-easing-emphasis', interrupt: 'Tout geste sur la carte stoppe l’animation.', reduced: 'Saut sans animation (duration 0).' },
];

function useApplyPrefs(p: Prefs) {
  useEffect(() => {
    const r = document.documentElement;
    r.dataset.platform = 'ios'; r.dataset.contrast = p.contrast; r.dataset.transparency = p.transparency; r.dataset.motion = p.motion; r.dataset.textScale = String(p.textScale);
    r.style.setProperty('--ambient-img', `url(${new URL('imagery/ambient-vanoise.jpg', document.baseURI).href})`);
  }, [p]);
}
const cssVar = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

export function Catalog() {
  const [q, setQ] = useState('');
  const [fam, setFam] = useState<string | null>(null);
  const [sel, setSel] = useState<string>(() => decodeURIComponent(location.hash.match(/^#c\/(.+)$/)?.[1] ?? 'button'));
  const [p, setP] = useState<Prefs>({ contrast: 'normal', transparency: 'normal', motion: 'normal', textScale: 100, width: 390, long: false, bg: 'photo' });
  useApplyPrefs(p);
  useEffect(() => { history.replaceState(null, '', `#c/${sel}`); }, [sel]);
  useEffect(() => { const h = () => { const m = location.hash.match(/^#c\/(.+)$/); if (m) setSel(decodeURIComponent(m[1])); }; window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);

  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const list = useMemo(() => SPECS.filter((s) => (!fam || s.family === fam) && (!q || norm(`${s.name} ${s.descriptionFr} ${s.rules.join(' ')} ${s.tokens.join(' ')}`).includes(norm(q)))), [q, fam]);
  const spec = SPECS.find((s) => s.id === sel);

  return (
    <div className="cat">
      <aside className="cat-side" aria-label="Sommaire du design system">
        <div className="cat-brand"><strong>LKDV</strong> · Design system <span className="cat-tag">maquette isolée</span></div>
        <label className="cat-search"><span className="sr-only">Rechercher un composant, un token ou une règle</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher (composant, token, règle)…" data-testid="cat-search" /></label>
        <div className="cat-fams" role="group" aria-label="Familles">
          <button type="button" aria-pressed={!fam} onClick={() => setFam(null)}>Toutes ({SPECS.length})</button>
          {FAMILIES.map((f) => { const n = SPECS.filter((s) => s.family === f.id).length; return n ? <button key={f.id} type="button" aria-pressed={fam === f.id} onClick={() => setFam(fam === f.id ? null : f.id)}>{f.labelFr} ({n})</button> : null; })}
        </div>
        <nav aria-label="Fondations"><h2>Fondations</h2>{FOUNDATIONS.map((f) => <button key={f.id} type="button" className="cat-link" aria-current={sel === f.id ? 'page' : undefined} onClick={() => setSel(f.id)}>{f.name}</button>)}</nav>
        <nav aria-label="Composants"><h2>Composants ({list.length})</h2>{list.length === 0 ? <p className="cat-muted">Aucun résultat pour « {q} ».</p> : list.map((s) => <button key={s.id} type="button" className="cat-link" aria-current={sel === s.id ? 'page' : undefined} onClick={() => setSel(s.id)} data-testid={`cat-entry-${s.id}`}>{s.name}</button>)}</nav>
        <p className="cat-muted"><a href="./#/review">Index de revue de la maquette ›</a></p>
      </aside>
      <main className="cat-main">
        <Toolbar p={p} set={setP} />
        {spec ? <Entry spec={spec} p={p} /> : sel === 'f-contrast' ? <ContrastPage /> : sel === 'f-motion' ? <MotionPage /> : sel === 'f-type' ? <TypePage p={p} /> : <TokensPage />}
      </main>
      <Toasts />
    </div>
  );
}

function Toolbar({ p, set }: { p: Prefs; set: (p: Prefs) => void }) {
  const seg = <K extends keyof Prefs>(k: K, opts: [Prefs[K], string][], label: string) => (
    <div className="cat-seg" role="radiogroup" aria-label={label}><span>{label}</span>{opts.map(([v, l]) => <button key={String(v)} type="button" role="radio" aria-checked={p[k] === v} onClick={() => set({ ...p, [k]: v })}>{l}</button>)}</div>
  );
  return (
    <div className="cat-toolbar" aria-label="Réglages d’aperçu">
      {seg('contrast', [['normal', 'Standard'], ['more', 'Renforcé']], 'Contraste')}
      {seg('transparency', [['normal', 'Verre'], ['reduced', 'Réduite']], 'Transparence')}
      {seg('motion', [['normal', 'Normal'], ['reduced', 'Réduit']], 'Mouvement')}
      {seg('textScale', [[100, '100 %'], [130, '130 %'], [160, '160 %']], 'Texte')}
      {seg('width', WIDTHS.map((w) => [w, `${w}`] as [number, string]), 'Largeur')}
      {seg('bg', [['photo', 'Photo'], ['map', 'Carte'], ['plain', 'Uni']], 'Fond')}
      {seg('long', [[false, 'Court'], [true, 'Long']], 'Contenu')}
    </div>
  );
}

function Stage({ demo, p }: { demo: Demo; p: Prefs }) {
  const bg = p.bg === 'photo' ? 'imagery/ambient-vanoise.jpg' : p.bg === 'map' ? 'imagery/vanoise-col.jpg' : null;
  return (
    <figure className="cat-stage">
      <figcaption>{demo.labelFr}</figcaption>
      <div className={`cat-frame ${demo.frame === 'device' ? 'is-device' : ''}`} style={{ width: p.width, backgroundImage: bg ? `url(${bg})` : undefined }} data-bg={p.bg}>
        <div className="cat-frame-inner">{demo.render(p.long)}</div>
      </div>
    </figure>
  );
}

function Entry({ spec, p }: { spec: Spec; p: Prefs }) {
  const usage = useMemo(() => usageOf(spec), [spec]);
  return (
    <article className="cat-entry" aria-labelledby="cat-h">
      <header><p className="cat-eyebrow">{FAMILIES.find((f) => f.id === spec.family)?.labelFr} · <code>src/{spec.file}</code>{spec.repoEquivalent ? <> · équivalent produit <code>{spec.repoEquivalent}</code></> : null}</p>
        <h1 id="cat-h">{spec.name}</h1><p>{spec.descriptionFr}</p></header>
      <section><h2>Variantes</h2><div className="cat-stages">{spec.variants.map((d) => <Stage key={d.labelFr} demo={d} p={p} />)}</div></section>
      {spec.states.length ? <section><h2>États</h2><div className="cat-stages">{spec.states.map((d) => <Stage key={d.labelFr} demo={d} p={p} />)}</div></section> : null}
      <div className="cat-cols">
        <section><h2>Règles</h2><ul>{spec.rules.map((r) => <li key={r}>{r}</li>)}</ul><h2>Accessibilité</h2><ul>{spec.a11y.map((r) => <li key={r}>{r}</li>)}</ul></section>
        <section><h2>Tokens</h2><table className="cat-table"><thead><tr><th>Variable</th><th>Valeur (en direct)</th></tr></thead><tbody>{spec.tokens.map((t) => <TokenRow key={t} name={t} />)}</tbody></table></section>
      </div>
      <section><h2>Code</h2><pre className="cat-code"><code>{spec.code}</code></pre></section>
      <section><h2>Utilisé dans les parcours ({usage.length})</h2>
        {usage.length ? <ul className="cat-usage">{usage.map((u) => <li key={u.id}><a href={`./#/${u.id}`} target="_blank" rel="noreferrer">{u.titleFr} <code>#{u.id}</code></a></li>)}</ul> : <p className="cat-muted">Aucun écran ne l’utilise encore (calcul depuis les sources).</p>}
      </section>
    </article>
  );
}

function TokenRow({ name }: { name: string }) {
  const [v, setV] = useState('');
  useEffect(() => { setV(cssVar(name)); });
  const c = parseColor(v);
  return <tr><td><code>{name}</code></td><td>{c ? <span className="cat-swatch" style={{ background: v }} aria-hidden /> : null}<code>{v || '—'}</code></td></tr>;
}

function TokensPage() {
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    const out: string[] = [];
    for (const sh of Array.from(document.styleSheets)) { try { for (const r of Array.from(sh.cssRules)) { const st = (r as CSSStyleRule).style; if (st && (r as CSSStyleRule).selectorText === ':root') for (let i = 0; i < st.length; i++) if (st[i].startsWith('--')) out.push(st[i]); } } catch { /* feuille externe */ } }
    setNames([...new Set(out)].sort());
  }, []);
  const groups = useMemo(() => { const g: Record<string, string[]> = {}; for (const n of names) { const k = n.split('-').slice(2, 4).join('-') || 'autres'; (g[k] ??= []).push(n); } return g; }, [names]);
  return (
    <article className="cat-entry"><header><p className="cat-eyebrow">Source unique : <code>design-lab/tokens/lab.tokens.json</code> (DTCG) → <code>src/generated/tokens.css</code> / <code>tokens.ts</code> (<code>npm run lab:prepare</code>)</p><h1>Tokens ({names.length})</h1><p>Valeurs lues en direct sur la page : elles suivent les réglages contraste / transparence ci-dessus.</p></header>
      {Object.entries(groups).map(([k, ns]) => <section key={k}><h2>{k}</h2><table className="cat-table"><tbody>{ns.map((n) => <TokenRow key={n} name={n} />)}</tbody></table></section>)}
    </article>
  );
}

function ContrastPage() {
  const ink = parseColor(cssVar('--theme-forest-ink') || '#FFFFFF')!;
  const dim = parseFloat(cssVar('--theme-forest-glass-dim') || '1');
  const surfaces = [
    { n: '--glass (pastilles, chips, cartes)', v: cssVar('--glass'), d: dim },
    { n: '--glass-strong (panneaux)', v: cssVar('--glass-strong'), d: dim },
    { n: 'feuille (--sheet-bg)', v: cssVar('--sheet-bg') || 'rgba(30, 58, 42, 0.93)', d: 1 },
    { n: '--theme-forest-opaque (transparence réduite)', v: cssVar('--theme-forest-opaque'), d: 1 },
  ];
  return (
    <article className="cat-entry"><header><h1>Contraste du texte blanc sur verre</h1><p>Calcul WCAG 2.2 : verre composé sur 3 fonds photo échantillonnés, fond flouté assombri par <code>--theme-forest-glass-dim</code> ({dim}). Seuils : {AA_TEXT}:1 texte, {AA_LARGE}:1 grand texte / icônes.</p></header>
      <table className="cat-table" data-testid="contrast-matrix"><thead><tr><th>Surface</th>{BACKDROPS.map((b) => <th key={b.id}>{b.labelFr}</th>)}</tr></thead>
        <tbody>{surfaces.map((s) => { const g = parseColor(s.v); return <tr key={s.n}><td><code>{s.n}</code><br /><small>{s.v}</small></td>{BACKDROPS.map((b) => { if (!g) return <td key={b.id}>—</td>; const e: RGB = over(g, b.rgb, s.d); const r = ratio(ink.slice(0, 3) as RGB, e); return <td key={b.id} data-pass={r >= AA_TEXT}><span className="cat-swatch" style={{ background: `rgb(${e.join(',')})` }} aria-hidden />{r.toFixed(2)}:1 {r >= AA_TEXT ? '✓ AA' : r >= AA_LARGE ? '⚠ grand texte seulement' : '✗ échec'}</td>; })}</tr>; })}</tbody></table>
      <p className="cat-muted">Changez « Contraste » ou « Transparence » dans la barre : la matrice se recalcule avec les valeurs en vigueur.</p>
    </article>
  );
}

function MotionPage() {
  const [k, setK] = useState(0);
  return (
    <article className="cat-entry"><header><h1>Grammaire de mouvement</h1><p>Durée, courbe, interruption et version réduite (<code>prefers-reduced-motion</code> ou réglage « Mouvement : Réduit »).</p></header>
      <table className="cat-table"><thead><tr><th>Mouvement</th><th>Durée</th><th>Courbe</th><th>Interruption</th><th>Mouvement réduit</th><th>Essai</th></tr></thead>
        <tbody>{MOTION.map((m) => <tr key={m.id}><td>{m.labelFr}</td><td><code>{m.dur}</code> = {cssVar(m.dur)}</td><td><code>{m.ease}</code><br /><small>{cssVar(m.ease)}</small></td><td>{m.interrupt}</td><td>{m.reduced}</td>
          <td><div className="cat-motion-track"><span key={k} className="cat-motion-dot" style={{ animationDuration: cssVar(m.dur), animationTimingFunction: cssVar(m.ease) }} /></div></td></tr>)}</tbody></table>
      <button type="button" className="cat-btn" onClick={() => setK(k + 1)}>Rejouer</button>
    </article>
  );
}

function TypePage({ p }: { p: Prefs }) {
  const rows: [string, string][] = [['t-large', 'Titre large'], ['t-title1', 'Titre 1'], ['t-title2', 'Titre 2'], ['t-title3', 'Titre 3'], ['t-headline', 'Intertitre'], ['t-body', 'Corps de texte'], ['t-sub', 'Sous-titre'], ['t-foot', 'Note de bas'], ['t-cap', 'Légende'], ['t-eyebrow', 'SURTITRE']];
  return (
    <article className="cat-entry"><header><h1>Typographie — Urbanist</h1><p>Échelle multipliée par <code>--text-scale</code> (texte agrandi : {p.textScale} %).</p></header>
      <div className="cat-frame" style={{ width: p.width, backgroundImage: 'url(imagery/ambient-vanoise.jpg)' }}><div className="cat-frame-inner glass" style={{ padding: 16, borderRadius: 24 }}>{rows.map(([c, l]) => <p key={c} className={c} style={{ margin: '0 0 8px' }}>{l} <code style={{ fontSize: 11, opacity: 0.7 }}>.{c}</code></p>)}</div></div>
    </article>
  );
}

export function Placeholder({ children }: { children: ReactNode }) { return <>{children}</>; }
