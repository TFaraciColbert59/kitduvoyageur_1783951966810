/**
 * Ajouter un équipement (planche 26.2). Le scan dépend de la caméra (capacité à vérifier) : ici l'aperçu est SIMULÉ.
 * La saisie manuelle reste toujours possible, caméra refusée ou hors ligne comprise.
 */
import { go, back } from '../../core/router';
import { useDemo } from '../../core/store';
import { transition } from '../../core/transition';
import { kg } from '../../core/format';
import { AppHeader } from '../../ds/Header';
import { Button, IconButton } from '../../ds/Button';
import { Segmented } from '../../ds/Segmented';
import { TextField } from '../../ds/Form';
import { Chip, ChipRow } from '../../ds/Chip';
import { Banner } from '../../ds/Banner';
import { Badge, DemoBadge } from '../../ds/Badge';
import { Icon } from '../../ds/Icon';
import { PermissionPrimer } from '../../ds/PermissionPrimer';
import { Section, Row } from '../../ds/List';
import { useKit, kitSet, CATS, catLabel, addItem, toast, SCAN, type ScanEvent, packChange, splitChange } from './kitData';
import { EnvBanners, GearGlyph, Panel , EvidenceBadge } from './local';

const KNOWN = { code: '3760243910587', found: { labelFr: 'Sac de randonnée 45 L', cat: 'portage_bagagerie', sub: 'port_sacs_dos', weightG: 1480 } };

export default function GearAddScan() {
  const k = useKit();
  const cam = useDemo((s) => s.perms.camera);
  const offline = useDemo((s) => s.env.net === 'offline');
  const recent = k.recent.map((id) => k.items.find((i) => i.id === id)).filter(Boolean) as typeof k.items;
  const sc = k.scan;
  const run = (e: ScanEvent) => transition(SCAN, sc.state, e, 'scan');

  const sim = (kind: 'known' | 'unknown') => {
    const ev: ScanEvent = offline ? 'NO_NET' : kind === 'known' ? 'READ' : 'MISS';
    const nxt = run(ev); if (!nxt) return;
    kitSet((d) => { d.scan.state = nxt; d.scan.code = kind === 'known' ? KNOWN.code : '0000000000000'; d.scan.found = ev === 'READ' ? KNOWN.found : undefined; });
  };
  const start = () => { const n = run('START'); if (n) kitSet((d) => { d.scan.state = n; d.scan.found = undefined; }); };
  const cancel = () => { const n = run('CANCEL'); if (n) kitSet((d) => { d.scan.state = n; }); };

  const add = (p: { labelFr: string; cat: string; sub?: string; weightG: number; sourceFr: string }) => {
    const id = addItem(p); packChange(); splitChange();
    kitSet((d) => { d.scan.state = 'idle'; d.form = { name: '', cat: 'abri_bivouac', weight: '', touched: false }; });
    toast('success', `« ${p.labelFr} » ajouté à votre inventaire`); go('gear-item-detail', { id });
  };
  const w = Number(k.form.weight.replace(',', '.'));
  const nameErr = k.form.touched && !k.form.name.trim() ? 'Donnez un nom à ce matériel.' : undefined;
  const wErr = k.form.touched && !(w > 0 && w <= 30000) ? 'Indiquez un poids en grammes (1 à 30 000).' : undefined;
  const submit = () => {
    kitSet((d) => { d.form.touched = true; });
    if (!k.form.name.trim() || !(w > 0 && w <= 30000)) return; // refusé : champs invalides, rien n'est ajouté
    add({ labelFr: k.form.name.trim(), cat: k.form.cat, weightG: Math.round(w), sourceFr: 'Saisie manuelle' });
  };

  const barcode = k.scan.mode === 'barcode';
  return (
    <div className="screen" data-testid="gear-add-scan">
      <AppHeader title="Ajouter un équipement" onBack={() => back('gear-inventory')} />
      <div className="screen-scroll">
        <EnvBanners offlineText="La recherche de fiche par code-barres demande le réseau. La saisie manuelle reste disponible." />
        <p className="t-sub c2 px4" style={{ margin: '6px 0 10px' }}>Enregistrez un nouvel article dans votre matériel.</p>
        <div className="px4"><Segmented<'barcode' | 'manual'> label="Mode d’ajout" value={k.scan.mode} options={[{ id: 'barcode', label: 'Code-barres' }, { id: 'manual', label: 'Saisie manuelle' }]} onChange={(v) => kitSet((d) => { d.scan.mode = v; })} /></div>

        {barcode ? <div className="px4 mt3 stack gap3">
          {cam !== 'granted' ? (
            <Panel testId="scan-perm"><p className="t-foot c2" style={{ margin: '0 0 8px' }}>Ici, la caméra sert uniquement à lire le code-barres de votre matériel (texte du système standard ci-dessous).</p><PermissionPrimer kind="camera" onDone={(g) => { if (!g) kitSet((d) => { d.scan.mode = 'manual'; }); }} />
              {cam === 'denied' || cam === 'revoked' ? <Banner tone="info" title="Caméra non autorisée">Vous pouvez saisir le matériel à la main, sans scanner.</Banner> : null}</Panel>
          ) : <>
            <div className="l-card" style={{ padding: 0, overflow: 'hidden', position: 'relative', height: 220 }} data-testid="scan-view" aria-live="polite">
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(160deg, rgba(120,150,120,0.35), rgba(40,70,52,0.55))' }} aria-hidden />
              <div style={{ position: 'absolute', top: 10, left: 10 }}><DemoBadge>Aperçu simulé</DemoBadge></div>
              <div style={{ position: 'absolute', top: 6, right: 6 }}><IconButton icon="zap" label={sc.torch ? 'Éteindre la lampe' : 'Allumer la lampe'} variant="glass" aria-pressed={sc.torch} onClick={() => kitSet((d) => { d.scan.torch = !d.scan.torch; })} /></div>
              <div style={{ position: 'absolute', left: '50%', top: '50%', width: 210, height: 110, transform: 'translate(-50%,-50%)', border: '3px solid var(--theme-forest-accent)', borderRadius: 18 }} aria-hidden />
              <div style={{ position: 'absolute', left: 12, right: 12, bottom: 10, textAlign: 'center' }} className="t-sub" data-testid="scan-status">
                {sc.state === 'idle' ? 'Prêt à scanner' : sc.state === 'scanning' ? 'Placez le code-barres dans le cadre' : sc.state === 'found' ? `Code lu : ${sc.code}` : sc.state === 'notfound' ? `Code ${sc.code} : aucune fiche trouvée` : `Code lu : ${sc.code} — fiche indisponible hors ligne`}</div>
            </div>
            <p className="t-foot c2" style={{ margin: 0 }}>Dépend de la caméra de l’appareil et d’un lecteur de codes (à vérifier). Les boutons ci-dessous simulent la lecture.</p>
            {sc.state === 'idle' ? <Button block variant="secondary" icon="scan" onClick={start} data-testid="scan-start">Démarrer le scan</Button> : null}
            {sc.state === 'scanning' ? <div className="row gap2"><Button block variant="tertiary" onClick={() => sim('known')} data-testid="scan-sim-known">Simuler : code reconnu</Button><Button block variant="tertiary" onClick={() => sim('unknown')} data-testid="scan-sim-unknown">Simuler : code inconnu</Button></div> : null}
            {sc.state === 'scanning' ? <Button block variant="plain" onClick={cancel}>Annuler le scan</Button> : null}
            {sc.state === 'found' && sc.found ? <Panel testId="scan-found"><div className="row gap3" style={{ alignItems: 'center' }}><GearGlyph item={sc.found} /><div style={{ flex: 1 }}><b className="t-body">{sc.found.labelFr}</b><div className="t-foot c2">{catLabel(sc.found.cat)} · {kg(sc.found.weightG)}</div></div></div>
              <div className="mt2"><EvidenceBadge kind="unconfirmed" detail="fiche pré-remplie, à vérifier" /></div>
              <div className="mt3 row gap2"><Button block variant="primary" icon="plus" onClick={() => add({ ...sc.found!, sourceFr: `Code-barres ${sc.code}` })} data-testid="scan-add">Ajouter à mon matériel</Button></div>
              <div className="mt2"><Button block variant="plain" onClick={start}>Scanner un autre code</Button></div></Panel> : null}
            {sc.state === 'notfound' || sc.state === 'lookupOffline' ? <Banner tone="warning" title={sc.state === 'notfound' ? 'Code inconnu' : 'Recherche impossible hors ligne'} testId="scan-miss" actions={<Button size="sm" variant="secondary" onClick={() => kitSet((d) => { d.scan.mode = 'manual'; d.form.name = ''; })}>Saisir à la main</Button>}>
              {sc.state === 'notfound' ? 'Aucune fiche ne correspond à ce code. Vous pouvez décrire le matériel vous-même.' : 'Le code est lu mais la fiche ne peut pas être retrouvée sans réseau. Saisissez-le à la main ou réessayez en ligne.'}
              {' '}<Badge tone="neutral">Rien n’a été ajouté</Badge></Banner> : null}
            {sc.state === 'notfound' || sc.state === 'lookupOffline' ? <Button block variant="plain" icon="refresh" onClick={start} disabled={offline} data-testid="scan-retry">{offline ? 'Réessayer (réseau requis)' : 'Scanner à nouveau'}</Button> : null}
          </>}
          <div className="row gap2" style={{ alignItems: 'center' }}><span style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.25)' }} /><span className="t-foot c2">Ou ajouter sans code-barres</span><span style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.25)' }} /></div>
          <button type="button" className="l-card" data-interactive="true" onClick={() => kitSet((d) => { d.scan.mode = 'manual'; })} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 56 }}><Icon name="pencil" size={20} /><span className="t-body" style={{ flex: 1 }}>Saisir les informations manuellement</span><Icon name="chevron-right" size={18} /></button>
        </div> : <div className="px4 mt3 stack gap3" data-testid="manual-form">
          <TextField label="Nom du matériel" value={k.form.name} onChange={(e) => kitSet((d) => { d.form.name = e.target.value; })} error={nameErr} autoComplete="off" />
          <div><div className="t-foot c2" id="catlbl" style={{ marginBottom: 6 }}>Catégorie</div><ChipRow label="Catégorie du matériel">{CATS.map((c) => <Chip key={c.id} label={c.label} pressed={k.form.cat === c.id} onToggle={() => kitSet((d) => { d.form.cat = c.id; })} />)}</ChipRow></div>
          <TextField label="Poids (grammes)" inputMode="numeric" value={k.form.weight} onChange={(e) => kitSet((d) => { d.form.weight = e.target.value; })} error={wErr} hint="Pesez l’objet si vous le pouvez : ce poids alimente le total du sac." />
          <Button block variant="primary" icon="plus" onClick={submit} data-testid="manual-submit">Ajouter à mon matériel</Button>
        </div>}

        {recent.length ? <Section title="Ajouts récents">{recent.map((i) => <Row key={i.id} title={i.labelFr} sub={`${catLabel(i.cat)} · ${kg(i.weightG)}`} onClick={() => go('gear-item-detail', { id: i.id })} />)}</Section> : null}
      </div>
    </div>
  );
}
