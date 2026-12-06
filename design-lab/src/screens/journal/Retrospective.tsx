/** trip-retrospective — « Rétrospective du voyage » (planche 32.4). Génération = suggestion à relire (jamais présentée comme faits) ; lecture/export/partage simulés. */
import { useEffect, useState } from 'react';
import { useDemo } from '../../core/store';
import { AppHeader } from '../../ds/Header';
import { Button, IconButton } from '../../ds/Button';
import { Badge, EvidenceBadge } from '../../ds/Badge';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { Thumb } from '../../ds/Thumb';
import { Section, Row } from '../../ds/List';
import { TextField } from '../../ds/Form';
import { ConfirmDialog } from '../../ds/Dialog';
import { LoadingSteps, ErrorState } from '../../ds/States';
import { useJournal, jset, setMode, retryMode } from './state';
import type { ScreenProps } from '../types';

export default function Retrospective(_: ScreenProps) {
  const j = useJournal(); const s = useDemo(); const r = j.retro;
  const mode = j.mode['trip-retrospective'];
  const offline = s.env.net === 'offline';
  const [editTitle, setEditTitle] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (mode !== 'loading') return;
    const t = setInterval(() => setStep((x) => Math.min(x + 1, 3)), 700);
    const done = setTimeout(() => setMode('trip-retrospective', offline ? 'error' : null), 2800);
    return () => { clearInterval(t); clearTimeout(done); };
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const regenerate = () => { if (offline) { s.toast({ tone: 'warning', textFr: 'Régénération impossible hors ligne.' }); return; } setStep(0); setMode('trip-retrospective', 'loading'); };
  const share = () => { jset((d) => { d.retro.shared = true; }); setConfirm(false); s.toast({ tone: 'success', textFr: 'Partage simulé avec le groupe : aucun envoi réel.' }); };
  return (
    <div className="screen" data-testid="trip-retrospective">
      <AppHeader title="Rétrospective du voyage" />
      <div className="screen-scroll">
        <div className="jr-stack" style={{ paddingTop: 10 }}>
          <p className="t-body" style={{ margin: '0 6px' }}>Les Alpes · 12 – 15 juillet</p>
          {mode === 'loading' ? <div className="jr-glass" style={{ padding: 16 }}><h2 className="t-headline" style={{ margin: '0 0 12px' }}>Génération en cours</h2><LoadingSteps steps={['Lecture de vos souvenirs', 'Choix des temps forts', 'Montage des chapitres', 'Dernières vérifications']} current={step} /></div> : null}
          {mode === 'error' ? <ErrorState title="Génération interrompue" onRetry={() => retryMode('trip-retrospective')} retryLabel="Réessayer la génération" testId="retro-error">{offline ? 'Vous êtes hors ligne. Vos souvenirs sont intacts.' : 'La génération n’a pas abouti. Vos souvenirs sont intacts.'}</ErrorState> : null}
          {!mode ? (
            <>
              <div className="jr-video">
                <Thumb seed="retro" kind="lake" w="100%" h={200} radius={18} label="Aperçu de la rétrospective" />
                <div className="play"><button type="button" aria-label={j.playing ? 'Mettre en pause l’aperçu' : 'Lire l’aperçu (simulé)'} aria-pressed={j.playing} onClick={() => jset((d) => { d.playing = !d.playing; })} style={{ border: 0, background: 'transparent', minWidth: 64, minHeight: 64, color: 'var(--ink)' }} data-testid="play"><span><Icon name={j.playing ? 'pause' : 'play'} size={30} /></span></button></div>
                <span className="jr-pill" style={{ position: 'absolute', right: 10, bottom: 10, minHeight: 30, padding: '0 10px' }}><Icon name="video" size={14} />2:14 · aperçu simulé</span>
              </div>
              <div className="jr-glass" style={{ padding: 12 }}>
                <div className="row between"><span className="row gap2 t-headline"><Icon name="sparkles" size={18} />Rétrospective générée</span><Badge tone="brand">Personnalisable</Badge></div>
                <p className="t-sub c2" style={{ margin: '6px 0 6px' }}>Synthèse proposée à partir de vos souvenirs : à relire avant de partager.</p>
                <EvidenceBadge kind="recommended" detail="générée, non vérifiée" />
              </div>
              {editTitle ? <TextField label="Titre et accroche" value={r.title} onChange={(e) => jset((d) => { d.retro.title = e.target.value; })} onBlur={() => setEditTitle(false)} autoFocus data-testid="retro-title-input" /> : null}
              <Section>
                <Row icon="type" title="Titre et accroche" sub={r.title} onClick={() => setEditTitle(true)} testId="retro-title" />
                <Row icon="image" title="Sélection des souvenirs" sub="24 photos · 2 vidéos" onClick={() => jset((d) => { d.timelineTab = 'souvenirs'; })} />
                <Row icon="list-checks" title="Chapitres" sub={`${r.chapters} chapitres`} trailing={<span className="row gap2"><IconButton icon="minus" label="Retirer un chapitre" onClick={() => jset((d) => { d.retro.chapters = Math.max(1, d.retro.chapters - 1); })} /><IconButton icon="plus" label="Ajouter un chapitre" onClick={() => jset((d) => { d.retro.chapters = Math.min(8, d.retro.chapters + 1); })} /></span>} />
                <Row icon="volume" title="Musique" sub="Ambiance montagne" />
              </Section>
              {offline ? <Banner tone="warning" icon="wifi-off" title="Hors ligne">L’export reste possible ; le partage attend le retour du réseau.</Banner> : null}
              <div className="row gap2">
                <Button variant="secondary" icon="file-text" onClick={() => { jset((d) => { d.retro.exported = true; }); s.toast({ tone: 'info', textFr: 'Export PDF simulé : aucun fichier créé dans la maquette.' }); }} data-testid="export-pdf">{r.exported ? 'PDF préparé (simulé)' : 'Exporter en PDF'}</Button>
                <Button block icon="share" disabled={offline} onClick={() => setConfirm(true)} data-testid="share-retro">{r.shared ? 'Partagé (simulé)' : 'Partager'}</Button>
              </div>
              <Button variant="plain" icon="refresh" onClick={regenerate}>Régénérer</Button>
            </>
          ) : null}
        </div>
      </div>
      <ConfirmDialog open={confirm} title="Partager avec le groupe ?" confirmLabel="Partager" onCancel={() => setConfirm(false)} onConfirm={share}>5 participants du carnet verront la rétrospective. Simulation : rien n’est réellement envoyé.</ConfirmDialog>
    </div>
  );
}
