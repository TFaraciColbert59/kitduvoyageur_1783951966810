import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/app.css';
import '../ds/ds.css';
import './catalog.css';
import { Button, type ButtonVariant } from '../ds/Button';
import { EvidenceBadge, EVIDENCE, type Evidence } from '../ds/Badge';
import { Sheet } from '../ds/Sheet';
import { useDemo } from '../core/store';
import { SCREEN_META } from '../screens/meta';
import { href } from '../core/router';

const BUTTONS: ButtonVariant[] = ['primary','secondary','tertiary','plain','destructive','glass'];
const COMPONENTS = [
  { id: 'button', name: 'Bouton', contract: 'variant · disabled · busy · onClick', source: 'src/ds/Button.tsx', notes: 'Une action primaire par contexte. L’état occupé ne déclenche pas une seconde action.' },
  { id: 'evidence', name: 'Preuve terrain', contract: 'kind · detail', source: 'src/ds/Badge.tsx', notes: 'Le texte et l’icône portent le statut, même sans couleur. Un signalement ne vaut pas confirmation.' },
  { id: 'sheet', name: 'Feuille flottante', contract: 'modal · detents · onClose', source: 'src/ds/Sheet.tsx', notes: 'Marge sur les côtés, poignée alternative au glissement, Échap et retour du focus.' },
];

export function Catalog() {
  const [query, setQuery] = useState('');
  const [variant, setVariant] = useState<ButtonVariant>('primary');
  const [status, setStatus] = useState<Evidence>('observed');
  const [busy, setBusy] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [counter, setCounter] = useState(0);
  const [open, setOpen] = useState(false);
  const prefs = useDemo(s => s.prefs);
  const matches = (value: string) => value.toLocaleLowerCase('fr').includes(query.trim().toLocaleLowerCase('fr'));
  const update = (patch: Partial<typeof prefs>) => useDemo.setState(s => ({ prefs: { ...s.prefs, ...patch } }));
  return (
    <main className="lab-catalog" data-platform="ios" data-motion={prefs.motion} data-transparency={prefs.transparency} data-contrast={prefs.contrast} data-text-scale={prefs.textScale}>
      <header className="catalog-header">
        <p>LKDV · Design Lab</p>
        <h1>Design system</h1>
        <a href="./index.html">Ouvrir la maquette</a>
      </header>
      <section className="catalog-controls" aria-label="Réglages de prévisualisation">
        <label>Rechercher un composant ou écran <input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <label><input type="checkbox" checked={prefs.motion === 'reduced'} onChange={e => update({motion:e.target.checked ? 'reduced' : 'normal'})} /> Mouvement réduit</label>
        <label><input type="checkbox" checked={prefs.transparency === 'reduced'} onChange={e => update({transparency:e.target.checked ? 'reduced' : 'normal'})} /> Transparence réduite</label>
        <label><input type="checkbox" checked={prefs.contrast === 'more'} onChange={e => update({contrast:e.target.checked ? 'more' : 'normal'})} /> Contraste renforcé</label>
        <label>Taille du texte <select value={prefs.textScale} onChange={e => update({textScale:Number(e.target.value) as typeof prefs.textScale})}>
          {[100,115,130,160].map(size => <option key={size} value={size}>{size} %</option>)}
        </select></label>
      </section>
      <section aria-labelledby="components-title">
        <h2 id="components-title">Composants interactifs</h2>
        <div className="catalog-grid">{COMPONENTS.filter(x => matches(x.name+' '+x.source)).map(item =>
          <article className="catalog-card glass-strong" key={item.id}>
            <h3>{item.name}</h3>
            <p>{item.notes}</p>
            <code>{item.source}</code><br/><code>{item.contract}</code>
            {item.id === 'button' && <div className="catalog-controls">
              <label>Variante <select value={variant} onChange={e => setVariant(e.target.value as ButtonVariant)}>{BUTTONS.map(value => <option key={value}>{value}</option>)}</select></label>
              <label><input type="checkbox" checked={busy} onChange={e => setBusy(e.target.checked)} /> Occupé</label>
              <label><input type="checkbox" checked={disabled} onChange={e => setDisabled(e.target.checked)} /> Désactivé</label>
              <Button variant={variant} busy={busy} disabled={disabled} onClick={() => setCounter(c => c+1)}>Tester l’action</Button>
              <output aria-live="polite">{counter} action(s)</output>
            </div>}
            {item.id === 'evidence' && <div className="catalog-controls">
              <label>Statut <select value={status} onChange={e => setStatus(e.target.value as Evidence)}>{Object.entries(EVIDENCE).map(([v,d]) => <option key={v} value={v}>{d.labelFr}</option>)}</select></label>
              <EvidenceBadge kind={status} />
            </div>}
            {item.id === 'sheet' && <div className="catalog-controls">
              <Button variant="secondary" onClick={() => setOpen(true)}>Ouvrir la feuille</Button>
            </div>}
          </article>)}</div>
      </section>
      <section aria-labelledby="routes-title">
        <h2 id="routes-title">Écrans enregistrés</h2>
        <ul className="catalog-routes">{SCREEN_META.filter(x => matches(x.id+' '+x.titleFr+' '+x.domain)).map(x => <li key={x.id}><a href={'./index.html'+href(x.id)}>{x.titleFr ?? x.id}</a> <code>{x.id}</code></li>)}</ul>
      </section>
      {open && <div className="catalog-overlay"><Sheet modal label="Feuille de démonstration" onClose={() => setOpen(false)}>
        <p>La poignée change de cran. Échap ferme cette feuille.</p>
        <Button onClick={() => setOpen(false)}>Terminer</Button>
      </Sheet></div>}
    </main>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Catalog />);
