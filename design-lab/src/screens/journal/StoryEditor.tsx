/** story-editor — « Éditer le récit » (planche 32.2). Sauvegarde : brouillon / enregistré / échec hors ligne (machine STORY_SAVE). */
import { useRef, useState } from 'react';
import { useDemo } from '../../core/store';
import { AppHeader } from '../../ds/Header';
import { Segmented } from '../../ds/Segmented';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { Avatar } from '../../ds/Identity';
import { Section, Row } from '../../ds/List';
import { Thumb } from '../../ds/Thumb';
import { PEOPLE } from '../../data/people';
import { useJournal, jset, storyEv } from './state';
import type { ScreenProps } from '../types';

const FMT: { k: string; l: string; pre?: string; wrap?: [string, string]; label: string }[] = [
  { k: 'h1', l: 'H1', pre: '# ', label: 'Titre de niveau 1' }, { k: 'h2', l: 'H2', pre: '## ', label: 'Titre de niveau 2' },
  { k: 'b', l: 'G', wrap: ['**', '**'], label: 'Gras' }, { k: 'i', l: 'I', wrap: ['_', '_'], label: 'Italique' },
  { k: 'ul', l: '•', pre: '- ', label: 'Liste à puces' }, { k: 'a', l: '↗', wrap: ['[', '](lien)'], label: 'Lien' },
];

import { useKbPad } from './local';
export default function StoryEditor(_: ScreenProps) {
  const kbPad = useKbPad(); const j = useJournal(); const s = useDemo(); const st = j.story;
  const ta = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);
  const offline = s.env.net === 'offline';
  const people = ['u-tony', 'u-claire', 'u-mathieu', 'u-lea', 'u-hugo'];

  const edit = (patch: Partial<typeof st>) => { storyEv('EDIT'); jset((d) => { Object.assign(d.story, patch); d.published = false; }); };
  const apply = (f: typeof FMT[number]) => {
    const el = ta.current; if (!el) return;
    const a = el.selectionStart, b = el.selectionEnd, t = st.text;
    const next = f.pre ? f.pre + t : `${t.slice(0, a)}${f.wrap![0]}${t.slice(a, b) || 'texte'}${f.wrap![1]}${t.slice(b)}`;
    edit({ text: next });
  };
  /** Enregistre : refusé (échec récupérable) hors ligne ; la copie reste sur l'appareil. */
  const save = (): boolean => {
    const cur = st.save;
    if (cur === 'saved') return true;
    if (offline) { storyEv(cur === 'failed' ? 'RETRY_FAIL' : 'SAVE_FAIL'); return false; }
    return storyEv(cur === 'failed' ? 'RETRY_OK' : 'SAVE_OK');
  };
  const publish = () => {
    if (!save()) { s.toast({ tone: 'danger', textFr: 'Mise à jour non publiée : enregistrement impossible hors ligne.' }); return; }
    jset((d) => { d.published = true; });
    s.toast({ tone: 'success', textFr: 'Mise à jour publiée au groupe (simulé)' });
  };
  const statusTxt = st.save === 'saved' ? `Enregistré à ${st.savedAtFr}` : st.save === 'failed' ? 'Échec de l’enregistrement' : 'Brouillon non enregistré';

  return (
    <div className="screen" data-testid="story-editor">
      <AppHeader title="Éditer le récit" actions={<span className="row gap2 t-sub"><Icon name="users" size={18} />5</span>} />
      <div className="screen-scroll" style={kbPad}>
        <div className="jr-stack" style={{ paddingTop: 10 }}>
          <p className="t-body" style={{ margin: '0 6px' }}>Les Alpes · Récit collaboratif</p>
          <div className="row gap2" aria-label="Participants du carnet" role="group">{people.map((p) => <Avatar key={p} id={p} size={36} />)}</div>
          <Segmented label="Volets du récit" value={st.tab} onChange={(v) => jset((d) => { d.story.tab = v; })} options={[{ id: 'edit', label: 'Édition' }, { id: 'comments', label: 'Commentaires' }, { id: 'history', label: 'Historique' }]} />
          {st.save === 'failed' ? <Banner tone="danger" icon="cloud-off" title="Enregistrement impossible" testId="save-failed" actions={<Button size="sm" variant="secondary" icon="refresh" onClick={() => { if (save()) s.toast({ tone: 'success', textFr: 'Récit enregistré' }); else s.toast({ tone: 'warning', textFr: 'Toujours hors ligne : le texte reste sur l’appareil.' }); }} onMouseDown={(e) => e.preventDefault()} data-testid="retry-save">Réessayer l’enregistrement</Button>}>Vous êtes hors ligne. Votre texte est conservé sur l’appareil et n’est pas perdu.</Banner> : null}

          {st.tab === 'edit' ? (
            <div className="jr-editor">
              <div className="jr-fmt" role="toolbar" aria-label="Mise en forme">
                <button type="button" onClick={() => document.getElementById('story-title')?.focus()} aria-label="Titre">Titre</button>
                {FMT.map((f) => <button key={f.k} type="button" aria-label={f.label} onClick={() => apply(f)} disabled={preview}>{f.l}</button>)}
              </div>
              {preview ? (
                <article aria-label="Aperçu du récit"><h2 className="t-title2" style={{ margin: '4px 0' }}>{st.title}</h2><p className="t-body" style={{ whiteSpace: 'pre-wrap' }}>{st.text}</p></article>
              ) : (
                <>
                  <input id="story-title" className="jr-title-in" value={st.title} aria-label="Titre du récit" onChange={(e) => edit({ title: e.target.value })} data-testid="story-title" />
                  <textarea ref={ta} className="jr-text-in" value={st.text} aria-label="Texte du récit" onChange={(e) => edit({ text: e.target.value })} data-testid="story-text" />
                </>
              )}
              <div className="row gap3 mt2"><Thumb seed="ph1" kind="lake" w={120} h={90} radius={12} label="Photo du récit" /></div>
              <div className="row gap2 wrap mt2">{st.tags.map((t) => <span key={t} className="jr-tag">{t}<button type="button" aria-label={`Retirer le mot-clé ${t}`} onClick={() => edit({ tags: st.tags.filter((x) => x !== t) })}><Icon name="x" size={16} /></button></span>)}</div>
              <div className="row between mt3" style={{ flexWrap: 'wrap', gap: 8 }}>
                <span className="jr-save" data-s={st.save} role="status" aria-live="polite" data-testid="save-status"><Icon name={st.save === 'saved' ? 'circle-check' : st.save === 'failed' ? 'cloud-off' : 'pencil'} size={16} />{statusTxt}</span>
                {st.save === 'draft' ? <Button size="sm" variant="secondary" onClick={() => { if (save()) s.toast({ tone: 'success', textFr: 'Brouillon enregistré' }); else s.toast({ tone: 'danger', textFr: 'Hors ligne : enregistrement impossible, texte conservé sur l’appareil.' }); }} onMouseDown={(e) => e.preventDefault()} data-testid="save-draft">Enregistrer</Button> : null}
              </div>
              <div className="row between mt2 c2 t-sub"><span className="row gap2"><Icon name="users" size={16} />{st.audience === 'group' ? 'Accessible au groupe' : 'Privé'}</span>
                <Button variant="plain" size="sm" onClick={() => edit({ audience: st.audience === 'group' ? 'private' : 'group' })}>{st.audience === 'group' ? 'Rendre privé' : 'Partager au groupe'}</Button></div>
              <div className="row gap2 mt3">
                <Button variant="secondary" icon="eye" onClick={() => setPreview(!preview)} aria-pressed={preview} onMouseDown={(e) => e.preventDefault()} data-testid="preview">{preview ? 'Modifier' : 'Aperçu'}</Button>
                <Button block icon="check" onClick={publish} onMouseDown={(e) => e.preventDefault()} data-testid="publish-story">Publier la mise à jour</Button>
              </div>
              {j.published ? <p className="t-foot c2" role="status" style={{ margin: '8px 0 0' }}>Publié au groupe (simulation, aucun envoi réel).</p> : null}
            </div>
          ) : null}
          {st.tab === 'comments' ? <Section title="3 commentaires">
            <Row icon="message-circle" title={`${PEOPLE['u-claire'].nameFr}`} sub="Super récit, ajoute la photo du col !" /><Row icon="message-circle" title={`${PEOPLE['u-hugo'].nameFr}`} sub="Il manque l’heure d’arrivée au refuge." /><Row icon="message-circle" title={`${PEOPLE['u-lea'].nameFr}`} sub="On garde la fin telle quelle ?" /></Section> : null}
          {st.tab === 'history' ? <Section title="Historique"><Row icon="history" title="Version enregistrée" sub={`Aujourd’hui, ${st.savedAtFr} · vous`} /><Row icon="history" title="Version précédente" sub="Hier, 21:40 · Claire Dubois" /></Section> : null}
        </div>
      </div>
    </div>
  );
}
