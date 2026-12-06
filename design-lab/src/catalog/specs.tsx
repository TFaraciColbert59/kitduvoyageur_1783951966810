/**
 * Fiches du design system : chaque entrée rend les VRAIS composants de src/ds (pas d'image, pas de faux Figma).
 * tokens = variables CSS consommées (valeurs lues en direct), rules = règles d'usage, code = extrait d'usage,
 * usage (écrans qui l'utilisent) = calculé dans Catalog.tsx en lisant les sources des écrans.
 */
import { useState, type ReactNode } from 'react';
import { Button, IconButton } from '../ds/Button';
import { Chip, ChipRow } from '../ds/Chip';
import { Segmented } from '../ds/Segmented';
import { Badge, EvidenceBadge, DemoBadge, EVIDENCE, type Evidence } from '../ds/Badge';
import { Banner } from '../ds/Banner';
import { Section, Row } from '../ds/List';
import { TextField, TextArea, SearchField, Toggle, Stepper, Checkbox } from '../ds/Form';
import { KpiRow, ProgressBar, StepDots, ElevationProfile } from '../ds/Data';
import { EmptyState, ErrorState, Skeleton, LoadingSteps } from '../ds/States';
import { Avatar, IdentityPill } from '../ds/Identity';
import { Thumb } from '../ds/Thumb';
import { AppHeader, LargeTitle, Brand } from '../ds/Header';
import { TabBar } from '../ds/TabBar';
import { Sheet } from '../ds/Sheet';
import { ConfirmDialog } from '../ds/Dialog';
import { PermissionPrimer } from '../ds/PermissionPrimer';
import { RoutePreviewCard, MiniProfile } from '../ds/RoutePreviewCard';
import { Icon, ICONS } from '../ds/Icon';
import { useDemo } from '../core/store';
import { HERO_ROUTES } from '../map/demoGeo';

export type Demo = { labelFr: string; render: (long: boolean) => ReactNode; frame?: 'device' };
export type Spec = {
  id: string; name: string; family: string; file: string; exports: string[];
  descriptionFr: string; tokens: string[]; rules: string[]; a11y: string[]; code: string;
  variants: Demo[]; states: Demo[]; repoEquivalent?: string;
};

export const FAMILIES: { id: string; labelFr: string }[] = [
  { id: 'actions', labelFr: 'Actions' }, { id: 'selection', labelFr: 'Sélection & filtres' }, { id: 'status', labelFr: 'Statut & preuve' },
  { id: 'input', labelFr: 'Saisie' }, { id: 'data', labelFr: 'Données & profils' }, { id: 'states', labelFr: 'États transverses' },
  { id: 'identity', labelFr: 'Identité & médias' }, { id: 'navigation', labelFr: 'Navigation & en-têtes' }, { id: 'surfaces', labelFr: 'Surfaces & overlays' },
  { id: 'map', labelFr: 'Carte & itinéraires' },
];

const LONG = 'Traversée panoramique par les alpages du Col de la Vanoise, retour par le sentier balcon des glaciers';
const r0 = HERO_ROUTES[0];
const alts = r0.coords.map((c) => c[2]);

function Controlled<T>({ init, children }: { init: T; children: (v: T, set: (v: T) => void) => ReactNode }) {
  const [v, set] = useState(init);
  return <>{children(v, set)}</>;
}

export const SPECS: Spec[] = [
  {
    id: 'button', name: 'Button', family: 'actions', file: 'ds/Button.tsx', exports: ['Button'], repoEquivalent: 'src/components/ui/Button.tsx',
    descriptionFr: 'Pastille de verre. Le CTA principal (`primary`) porte un liseré lumineux ; un seul par écran.',
    tokens: ['--glass', '--glass-strong', '--glass-blur', '--glass-edge', '--theme-forest-accent', '--ink', '--radius-pill', '--motion-core-press-scale'],
    rules: ['Un seul `primary` par écran.', 'Libellé = verbe d’action court (« Réserver », « Réessayer l’envoi »), jamais « OK ».', '`busy` désactive et annonce le chargement : pas de double envoi.', 'Une action simulée (paiement, appel) le dit dans son libellé ou à côté.'],
    a11y: ['`<button>` natif, cible ≥ 44 px.', '`busy` → `aria-busy`.', 'Focus visible : anneau `--focus-ring`.'],
    code: `<Button icon="sparkles" onClick={generate}>Générer</Button>\n<Button variant="secondary" icon="refresh">Réessayer</Button>\n<Button variant="destructive">Supprimer</Button>`,
    variants: [
      { labelFr: 'primary / secondary / tertiary / plain', render: (l) => <div className="stack gap2 l-card" style={{ padding: 12 }}><Button icon="sparkles">{l ? 'Préparer cette sortie avec Compas' : 'Préparer avec Compas'}</Button><Button variant="secondary" icon="download">Télécharger</Button><Button variant="tertiary">Comparer</Button><Button variant="plain">Annuler</Button></div> },
      { labelFr: 'destructive / glass / block / sm', render: () => <div className="stack gap2"><Button variant="destructive" icon="trash">Supprimer</Button><Button variant="glass" icon="layers">Couches</Button><Button block>Continuer vers le départ</Button><Button size="sm" variant="secondary">Petit</Button></div> },
    ],
    states: [
      { labelFr: 'Occupé (busy)', render: () => <Button busy>Paiement simulé…</Button> },
      { labelFr: 'Désactivé + raison', render: () => <div className="stack gap1 l-card" style={{ padding: 12 }}><Button disabled icon="cloud-off">Réserver</Button><p className="t-foot c2" style={{ margin: 0 }}>Hors ligne : réservation impossible.</p></div> },
    ],
  },
  {
    id: 'icon-button', name: 'IconButton', family: 'actions', file: 'ds/Button.tsx', exports: ['IconButton'],
    descriptionFr: 'Bouton rond icône seule (en-têtes, cartes, barres d’outils).',
    tokens: ['--glass', '--glass-edge', '--ink'], rules: ['Toujours un `label` (lu par les lecteurs d’écran, info-bulle).', 'Pas de croix × redondante quand la poignée de la feuille ferme déjà.'],
    a11y: ['`aria-label` = `label`.', 'Cible 44 px même si l’icône est petite.'],
    code: `<IconButton icon="bookmark" label="Enregistrer" variant="tinted" />`,
    variants: [{ labelFr: 'plain / glass / tinted / solid / pastille', render: () => <div className="row gap2"><IconButton icon="ellipsis" label="Plus" /><IconButton icon="layers" label="Couches" variant="glass" /><IconButton icon="bookmark" label="Enregistrer" variant="tinted" /><IconButton icon="share" label="Partager" variant="solid" /><IconButton icon="bell" label="Notifications" variant="glass" dot /></div> }],
    states: [{ labelFr: 'Désactivé', render: () => <IconButton icon="download" label="Télécharger (hors ligne)" variant="tinted" disabled /> }],
  },
  {
    id: 'chip', name: 'Chip / ChipRow', family: 'selection', file: 'ds/Chip.tsx', exports: ['Chip', 'ChipRow'],
    descriptionFr: 'Filtres et sélections rapides, rangée défilante. Sur carte : `onMap` (verre plus dense).',
    tokens: ['--glass', '--theme-forest-accent', '--radius-pill'], rules: ['État sélectionné = liseré crème-anis + `aria-pressed`, jamais la couleur seule.', 'Un filtre modifie réellement la liste ET la carte (synchronisés).'],
    a11y: ['`aria-pressed` sur chaque chip.', 'ChipRow = `role="group"` avec `aria-label`.'],
    code: `<ChipRow label="Filtres">\n  <Chip label="Randonnée" icon="hiker" pressed onToggle={…} />\n</ChipRow>`,
    variants: [{ labelFr: 'Rangée de filtres', render: (l) => <Controlled init={['hiker']}>{(v, set) => <ChipRow label="Filtres">{[['hiker', 'Randonnée'], ['clock', '4 h'], ['bars', 'Niveau'], ['waves', l ? 'Lacs d’altitude et cascades' : 'Lacs']].map(([i, t]) => <Chip key={i} icon={i} label={t} pressed={v.includes(i)} onToggle={() => set(v.includes(i) ? v.filter((x) => x !== i) : [...v, i])} />)}</ChipRow>}</Controlled> }],
    states: [{ labelFr: 'Avec compteur', render: () => <ChipRow label="Couches"><Chip label="Refuges" icon="home" count={3} pressed onToggle={() => {}} /><Chip label="Eau" icon="droplet" count={0} onToggle={() => {}} /></ChipRow> }],
  },
  {
    id: 'segmented', name: 'Segmented', family: 'selection', file: 'ds/Segmented.tsx', exports: ['Segmented'],
    descriptionFr: 'Choix exclusif court (2–4 options).', tokens: ['--glass', '--glass-strong', '--ink'],
    rules: ['Options = `{ id, label }`.', 'Au-delà de 4 options : liste ou feuille.'], a11y: ['`role="radiogroup"` / `radio` + flèches clavier.'],
    code: `<Segmented label="Visibilité" options={[{ id: 'public', label: 'Public' }]} value={v} onChange={set} />`,
    variants: [{ labelFr: 'Visibilité', render: () => <Controlled init="friends">{(v, set) => <Segmented label="Visibilité" value={v} onChange={set} options={[{ id: 'public', label: 'Public' }, { id: 'friends', label: 'Amis' }, { id: 'private', label: 'Privé' }]} />}</Controlled> }],
    states: [],
  },
  {
    id: 'evidence-badge', name: 'EvidenceBadge', family: 'status', file: 'ds/Badge.tsx', exports: ['EvidenceBadge', 'EVIDENCE'],
    descriptionFr: 'OBLIGATOIRE sur toute info terrain, disponibilité, horaire ou prix : distingue confirmé / observé / suggestion / à confirmer / inconnu / fermé.',
    tokens: ['--ink', '--color-evidence-confirmed', '--color-evidence-observed', '--color-evidence-recommended', '--color-evidence-unconfirmed', '--color-evidence-unknown', '--color-evidence-blocked'],
    rules: ['`confirmed` seulement avec une source datée (`detail`).', 'Une suggestion n’est jamais présentée comme confirmée.', 'Un repli non confirmé n’est jamais proposé comme viable.', 'Popularité, note ou vote ≠ preuve d’accès.'],
    a11y: ['Icône + libellé : jamais l’information par la seule couleur.', '`title` = explication du niveau de preuve.'],
    code: `<EvidenceBadge kind="observed" detail="il y a 3 j" />\n<EvidenceBadge kind="unconfirmed" detail="horaires d’été non publiés" />`,
    variants: [{ labelFr: 'Les 6 niveaux', render: () => <div className="stack gap2">{(Object.keys(EVIDENCE) as Evidence[]).map((k) => <div key={k} className="row gap2"><EvidenceBadge kind={k} detail={k === 'confirmed' ? 'PNV, 2 juil.' : k === 'observed' ? 'il y a 3 j' : undefined} /><span className="t-foot c2">{EVIDENCE[k].helpFr}</span></div>)}</div> }],
    states: [{ labelFr: 'Détail long', render: (l) => <EvidenceBadge kind="unconfirmed" detail={l ? 'horaires d’été non publiés par la régie départementale' : 'horaires non publiés'} /> }],
  },
  {
    id: 'badge', name: 'Badge / DemoBadge', family: 'status', file: 'ds/Badge.tsx', exports: ['Badge', 'DemoBadge'],
    descriptionFr: 'Étiquette de statut générique ; `DemoBadge` marque toute donnée de démonstration.', tokens: ['--ink', '--line'],
    rules: ['Toute donnée fictive affichée comme un fait porte `DemoBadge`.'], a11y: ['`title` explicite sur DemoBadge.'],
    code: `<Badge tone="warning" icon="alert">Places limitées</Badge>\n<DemoBadge />`,
    variants: [{ labelFr: 'Tons', render: () => <div className="row gap2 wrap">{(['neutral', 'brand', 'success', 'warning', 'danger', 'info'] as const).map((t) => <Badge key={t} tone={t}>{t}</Badge>)}<DemoBadge /></div> }],
    states: [],
  },
  {
    id: 'banner', name: 'Banner', family: 'status', file: 'ds/Banner.tsx', exports: ['Banner'],
    descriptionFr: 'Message contextuel (hors ligne, avertissement, « ce que LKDV ne sait pas »). Accent à gauche.',
    tokens: ['--glass', '--theme-forest-warning', '--theme-forest-danger', '--theme-forest-info', '--theme-forest-success'],
    rules: ['Un bandeau dit ce qui ne marche pas ET ce qu’on peut faire.', 'Pas de bandeau « succès » pour une action simulée non aboutie.'], a11y: ['`role="status"` (`alert` pour danger).'],
    code: `<Banner tone="warning" title="Hors ligne">Les réservations reprendront au retour du réseau.</Banner>`,
    variants: [{ labelFr: 'Tons', render: (l) => <div className="stack gap2"><Banner tone="info" title="Ce que LKDV ne sait pas">Ouverture des refuges hors réservation{l ? ', état des névés, fermetures temporaires non signalées, travaux sur les passerelles' : ''}.</Banner><Banner tone="warning" title="Hors ligne">Carte en cache du 5 juillet.</Banner><Banner tone="danger" title="Aucun repli confirmé">Revenez sur vos pas ou contactez les secours.</Banner><Banner tone="success" title="Zone installée">Vanoise · 182 Mo</Banner></div> }],
    states: [{ labelFr: 'Avec actions', render: () => <Banner tone="warning" title="2 envois en attente" actions={<Button size="sm" variant="secondary">Voir la file</Button>}>Ils partiront au retour du réseau.</Banner> }],
  },
  {
    id: 'list', name: 'Section / Row', family: 'data', file: 'ds/List.tsx', exports: ['Section', 'Row'],
    descriptionFr: 'Groupes de rangées en verre, séparateurs en retrait (planches).', tokens: ['--glass', '--line-soft', '--theme-forest-radius-row'],
    rules: ['Rangée cliquable = chevron ; rangée d’info = pas de chevron.', 'Valeur à droite courte ; preuve via EvidenceBadge.'], a11y: ['Rangée cliquable = `<button>` ; titre de section = `h2`.'],
    code: `<Section title="Accès">\n  <Row icon="bus" title="Accès en transport" sub="Train + bus" value={<EvidenceBadge kind="unconfirmed" />} />\n</Section>`,
    variants: [{ labelFr: 'Section', render: (l) => <Section title="Accès et conditions"><Row icon="bus" title="Accès en transport" sub={l ? 'Train jusqu’à Moûtiers-Salins-Brides-les-Bains puis bus vers Pralognan-la-Vanoise' : 'Train puis bus'} value={<EvidenceBadge kind="unconfirmed" />} /><Row icon="report" title="3 signalements récents" onClick={() => {}} /><Row icon="lock" title="Désactivée" disabled onClick={() => {}} /></Section> }],
    states: [],
  },
  {
    id: 'form', name: 'TextField / TextArea / SearchField', family: 'input', file: 'ds/Form.tsx', exports: ['TextField', 'TextArea', 'SearchField'],
    descriptionFr: 'Champs en verre. Erreur reliée au champ, validation inline.', tokens: ['--glass', '--line', '--theme-forest-danger', '--focus-ring'],
    rules: ['Erreur = texte + icône sous le champ, jamais la couleur seule.', 'Recherche insensible aux accents.'], a11y: ['`<label>` visible ; erreur reliée par `aria-describedby` + `aria-invalid`.'],
    code: `<TextField label="Adresse e-mail" error="Adresse invalide" />`,
    variants: [{ labelFr: 'Champs', render: () => <Controlled init="">{(v, set) => <div className="stack gap3"><TextField label="Adresse e-mail" placeholder="vous@exemple.fr" /><TextArea label="Note" placeholder="Votre récit…" /><SearchField value={v} onChange={set} placeholder="Un lieu, une activité…" /></div>}</Controlled> }],
    states: [{ labelFr: 'Erreur + aide', render: () => <TextField label="Mot de passe" type="password" hint="8 caractères minimum" error="Trop court (5 caractères)" defaultValue="abcde" /> }],
  },
  {
    id: 'controls', name: 'Toggle / Stepper / Checkbox', family: 'input', file: 'ds/Form.tsx', exports: ['Toggle', 'Stepper', 'Checkbox'],
    descriptionFr: 'Contrôles binaires et numériques.', tokens: ['--theme-forest-accent', '--glass'],
    rules: ['Jamais pré-coché pour un consentement ou un partenaire.', 'Opt-in santé (RGPD Art. 9) désactivé par défaut.'], a11y: ['Toggle = `role="switch"` ; Stepper annonce sa valeur.'],
    code: `<Toggle label="IA santé (opt-in)" checked={v} onChange={set} />`,
    variants: [{ labelFr: 'Contrôles', render: () => <Controlled init={{ t: false, n: 5, c: false }}>{(v, set) => <div className="stack gap3"><Toggle label="Analyse santé par l’IA (opt-in)" checked={v.t} onChange={(t) => set({ ...v, t })} /><Stepper label="Participants" value={v.n} min={1} max={12} onChange={(n) => set({ ...v, n })} /><Checkbox label="J’accepte les conditions" checked={v.c} onChange={(c) => set({ ...v, c })} /></div>}</Controlled> }],
    states: [],
  },
  {
    id: 'data', name: 'KpiRow / ProgressBar / StepDots', family: 'data', file: 'ds/Data.tsx', exports: ['KpiRow', 'ProgressBar', 'StepDots'],
    descriptionFr: 'Chiffres clés et progression.', tokens: ['--ink', '--ink-2', '--theme-forest-accent'],
    rules: ['Unités via core/format (km, h, m D+).', 'Une durée calculée est une estimation : le dire.'], a11y: ['ProgressBar = `role="progressbar"` + valeurs.'],
    code: `<KpiRow items={[{ value: km(3.9), label: 'Distance' }]} />`,
    variants: [{ labelFr: 'KPIs + progression', render: () => <div className="stack gap3"><div className="l-card" style={{ padding: 6 }}><KpiRow items={[{ value: '3,9 km', label: 'Distance' }, { value: '3 h 01', label: 'Durée estimée' }, { value: '+671 m', label: 'Dénivelé +' }]} /></div><ProgressBar value={0.62} label="Téléchargement de la zone" /><StepDots total={4} done={2} label="Étape 2 sur 4" /></div> }],
    states: [],
  },
  {
    id: 'elevation', name: 'ElevationProfile', family: 'data', file: 'ds/Data.tsx', exports: ['ElevationProfile'],
    descriptionFr: 'Profil altimétrique interactif synchronisé avec la carte (sélection de tronçon).', tokens: ['--theme-forest-route', '--theme-forest-accent', '--ink-3'],
    rules: ['Altitudes réelles (Terrarium) quand disponibles, sinon « démo ».', 'Sélection = surlignage + annonce.'], a11y: ['Navigable au clavier ; résumé textuel min/max.'],
    code: `<ElevationProfile alts={alts} distanceKm={3.9} highlight={[10, 40]} onSelect={(i) => …} />`,
    variants: [{ labelFr: 'Lac des Vaches (altitudes réelles)', render: () => <Controlled<[number, number] | null> init={null}>{(h, set) => <ElevationProfile alts={alts} distanceKm={r0.distanceKm} highlight={h} onSelect={(i) => set([Math.max(0, i - 8), Math.min(alts.length - 1, i + 8)])} />}</Controlled> }],
    states: [],
  },
  {
    id: 'states', name: 'EmptyState / ErrorState / Skeleton / LoadingSteps', family: 'states', file: 'ds/States.tsx', exports: ['EmptyState', 'ErrorState', 'Skeleton', 'LoadingSteps'],
    descriptionFr: 'États transverses : vide, erreur récupérable, chargement, progression par étapes annulable.', tokens: ['--ink-2', '--glass'],
    rules: ['Une erreur propose toujours une sortie (réessayer, autre chemin).', 'Un vide explique quoi faire.'], a11y: ['LoadingSteps `aria-live="polite"`.'],
    code: `<ErrorState onRetry={reload}>Le serveur n’a pas répondu.</ErrorState>`,
    variants: [
      { labelFr: 'Vide / Erreur', render: () => <div className="stack gap3"><EmptyState icon="search" title="Aucun itinéraire">Élargissez la durée ou le niveau.</EmptyState><ErrorState onRetry={() => {}}>Le serveur n’a pas répondu.</ErrorState></div> },
      { labelFr: 'Chargement', render: () => <div className="stack gap3"><Skeleton h={18} w="60%" /><Skeleton h={80} r={18} /><LoadingSteps steps={['Lecture de vos critères', 'Recherche des itinéraires', 'Vérification des accès']} current={1} onCancel={() => {}} /></div> },
    ],
    states: [],
  },
  {
    id: 'identity', name: 'Avatar / IdentityPill', family: 'identity', file: 'ds/Identity.tsx', exports: ['Avatar', 'IdentityPill'],
    descriptionFr: 'Personnes de démo (fictives) : initiales, aucun visage généré.', tokens: ['--glass', '--ink'],
    rules: ['Aucun visage généré, aucune photo de personne réelle.'], a11y: ['Nom lisible en texte.'],
    code: `<IdentityPill id="u-claire" sub="Organisatrice" />`,
    variants: [{ labelFr: 'Pastilles', render: (l) => <div className="stack gap2"><div className="row gap2"><Avatar id="u-tony" /><Avatar id="u-claire" /><Avatar id="u-lea" size={44} /></div><IdentityPill id={l ? 'u-anais' : 'u-claire'} sub="Organisatrice" role="Admin" /></div> }],
    states: [],
  },
  {
    id: 'thumb', name: 'Thumb', family: 'identity', file: 'ds/Thumb.tsx', exports: ['Thumb'],
    descriptionFr: 'Vignette : rendu réel (src local) ou SVG génératif déterministe. Aucune image distante.', tokens: ['--theme-forest-radius-row'],
    rules: ['Jamais d’image réseau en démo.', '`label` si la vignette porte du sens.'], a11y: ['Décorative = `aria-hidden` ; sinon `label`.'],
    code: `<Thumb seed="lac" kind="lake" w={110} h={108} />`,
    variants: [{ labelFr: 'Génératives + rendu réel', render: () => <div className="row gap2 wrap"><Thumb seed="a" kind="mountain" /><Thumb seed="b" kind="lake" /><Thumb seed="c" kind="forest" /><Thumb seed="d" src="imagery/vanoise-lac.jpg" label="Vallon du Lac des Vaches (rendu IGN)" /></div> }],
    states: [],
  },
  {
    id: 'header', name: 'AppHeader / Brand / LargeTitle', family: 'navigation', file: 'ds/Header.tsx', exports: ['AppHeader', 'Brand', 'LargeTitle'],
    descriptionFr: 'En-tête des planches : logo LKDV + boutons ronds, puis pastille « ‹ Titre ».', tokens: ['--glass', '--safe-top', '--radius-pill'],
    rules: ['Le retour est dans la pastille du titre, pas en plus.', 'Actions de droite = IconButton ronds.'], a11y: ['Titre = `h1`, retour = bouton étiqueté.'],
    code: `<AppHeader title="Mon inventaire" onBack={() => back()} actions={<IconButton icon="ellipsis" label="Plus" variant="glass" />} />`,
    variants: [{ labelFr: 'En-tête de planche', render: (l) => <div style={{ position: 'relative' }}><AppHeader title={l ? 'Les Alpes en refuge — préparation du séjour' : 'Mon inventaire'} onBack={() => {}} actions={<IconButton icon="ellipsis" label="Plus" variant="glass" />} /><div className="px4"><LargeTitle eyebrow="Préparer" title="Voyage" sub="12–14 juillet · 5 participants" /></div></div> },
      { labelFr: 'Marque seule', render: () => <Brand /> }],
    states: [],
  },
  {
    id: 'tabbar', name: 'TabBar', family: 'navigation', file: 'ds/TabBar.tsx', exports: ['TabBar'],
    descriptionFr: '4 onglets fixes en verre (Explorer / Préparer / Partir / Mon monde), visibles sur les écrans poussés.', tokens: ['--glass', '--safe-bottom', '--layout-tabbar-height'],
    rules: ['Onglet actif = blanc plein + `aria-current`, pas de pastille.', 'Retaper l’onglet actif = racine.'], a11y: ['`<nav aria-label>` ; boutons ≥ 44 px.'],
    code: `<TabBar />`,
    variants: [{ labelFr: 'Barre (cadre appareil)', frame: 'device', render: () => <TabBar /> }],
    states: [],
  },
  {
    id: 'sheet', name: 'Sheet', family: 'surfaces', file: 'ds/Sheet.tsx', exports: ['Sheet'],
    descriptionFr: 'Feuille à crans (peek / medium / large) avec marges et safe area ; verre dense. Glisser la poignée, Échap pour fermer.',
    tokens: ['--sheet-bg', '--sheet-radius', '--motion-duration-sheet', '--motion-easing-glass', '--safe-bottom'],
    rules: ['Le contenu s’adapte au cran.', 'Pied de feuille = actions ; un seul CTA principal.', 'Clavier : la feuille remonte, le CTA reste atteignable.'], a11y: ['`role="dialog"` + `aria-label` ; focus piégé si modale ; Échap ferme.'],
    code: `<Sheet label="Itinéraire" detents={['medium', 'large']} onClose={() => back('explorer')} footer={…}>…</Sheet>`,
    variants: [{ labelFr: 'Feuille medium (cadre appareil)', frame: 'device', render: (l) => <Sheet label="Démo feuille" detents={['peek', 'medium', 'large']} initial="medium" footer={<Button block>Préparer avec Compas</Button>}><h2 className="t-title2" style={{ margin: 0 }}>{l ? LONG : 'Lac des Vaches'}</h2><p className="t-sub c2">Glissez la poignée pour changer de cran.</p></Sheet> }],
    states: [],
  },
  {
    id: 'dialog', name: 'ConfirmDialog', family: 'surfaces', file: 'ds/Dialog.tsx', exports: ['ConfirmDialog'],
    descriptionFr: 'Confirmation d’une action engageante ou destructive.', tokens: ['--sheet-bg', '--theme-forest-danger', '--theme-forest-scrim'],
    rules: ['Libellé de confirmation = l’action exacte (« Annuler la réservation »).', 'Toujours une sortie sans effet.'], a11y: ['`role="alertdialog"`, focus sur l’action sûre.'],
    code: `<ConfirmDialog open title="Annuler la réservation ?" confirmLabel="Annuler la réservation" destructive onConfirm={…} onCancel={…} />`,
    variants: [{ labelFr: 'Destructif (cadre appareil)', frame: 'device', render: () => <ConfirmDialog open title="Annuler la réservation ?" confirmLabel="Annuler la réservation" cancelLabel="Garder" destructive onConfirm={() => {}} onCancel={() => {}}>Réservation simulée · Refuge du Col de la Vanoise, nuit du 12 juillet.</ConfirmDialog> }],
    states: [],
  },
  {
    id: 'toasts', name: 'Toasts', family: 'surfaces', file: 'ds/Toasts.tsx', exports: ['Toasts'],
    descriptionFr: 'Retour éphémère d’une action réellement effectuée.', tokens: ['--glass-strong', '--motion-duration-fade'],
    rules: ['Jamais de toast « succès » avant la transition réelle.', 'Une erreur durable = Banner, pas toast.'], a11y: ['`aria-live="polite"`, 4,2 s, fermable.'],
    code: `useDemo.getState().toast({ tone: 'success', textFr: 'Ajouté à vos favoris' })`,
    variants: [{ labelFr: 'Déclencher', frame: 'device', render: () => <div className="px4" style={{ paddingTop: 80 }}><Button variant="secondary" onClick={() => useDemo.getState().toast({ tone: 'success', textFr: 'Ajouté à vos favoris' })}>Afficher un toast</Button></div> }],
    states: [],
  },
  {
    id: 'permission-primer', name: 'PermissionPrimer', family: 'surfaces', file: 'ds/PermissionPrimer.tsx', exports: ['PermissionPrimer'],
    descriptionFr: 'Explique une permission avant la demande native (simulée), et le chemin sans elle.', tokens: ['--glass', '--ink'],
    rules: ['Refuser reste un chemin normal (mode dégradé).', 'La permission native est une dépendance « à vérifier ».'], a11y: ['Boutons explicites, pas de dark pattern.'],
    code: `<PermissionPrimer kind="location" onDone={(ok) => …} />`,
    variants: [{ labelFr: 'Position', render: () => <PermissionPrimer kind="location" /> }, { labelFr: 'Caméra', render: () => <PermissionPrimer kind="camera" /> }],
    states: [],
  },
  {
    id: 'route-card', name: 'RoutePreviewCard / MiniProfile', family: 'map', file: 'ds/RoutePreviewCard.tsx', exports: ['RoutePreviewCard', 'MiniProfile'],
    descriptionFr: 'Carte de résultat sur la carte Explorer (mesurée au pixel sur la planche 02).', tokens: ['--glass', '--theme-forest-radius-panel', '--theme-forest-route'],
    rules: ['Chiffres calculés depuis le tracé réel.', 'Favori = état réel (store).'], a11y: ['Titre = bouton d’ouverture ; favori étiqueté.'],
    code: `<RoutePreviewCard title="Lac des Vaches" distanceKm={3.9} durationMin={181} gainM={671} alts={alts} onOpen={…} />`,
    variants: [{ labelFr: 'Lac des Vaches', render: (l) => <Controlled init={false}>{(f, set) => <RoutePreviewCard title={l ? LONG : r0.nameFr} distanceKm={r0.distanceKm} durationMin={r0.durationMin} gainM={r0.gainM} alts={alts} thumbSeed="lac" thumbSrc="imagery/vanoise-lac.jpg" onOpen={() => {}} favorite={f} onFavorite={() => set(!f)} />}</Controlled> },
      { labelFr: 'MiniProfile', render: () => <MiniProfile alts={alts} /> }],
    states: [],
  },
  {
    id: 'icon', name: 'Icon', family: 'identity', file: 'ds/Icon.tsx', exports: ['Icon', 'ICONS'],
    descriptionFr: 'Icônes Lucide (+ hiker, route-pins, bars propres aux planches), trait 1,5–1,9.', tokens: ['--ink'],
    rules: ['Icône > libellé quand le sens est universel ; sinon les deux.', 'Une icône seule porte un `label`.'], a11y: ['Décorative par défaut (`aria-hidden`), `label` sinon.'],
    code: `<Icon name="map-pin" size={20} />`,
    variants: [{ labelFr: 'Jeu complet', render: () => <div className="cat-icons">{[...Object.keys(ICONS), 'hiker', 'route-pins', 'bars'].map((n) => <span key={n} title={n}><Icon name={n} size={20} /><small>{n}</small></span>)}</div> }],
    states: [],
  },
];
