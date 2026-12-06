/** species-identify-result — « Identification incertaine » (planche 33.2). Confiance chiffrée + alternatives ; jamais confirmée automatiquement : l'utilisateur confirme ou rejette → s.observations. */
import { useEffect } from 'react';
import { useDemo } from '../../core/store';
import { go, back } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { Icon } from '../../ds/Icon';
import { Thumb } from '../../ds/Thumb';
import { EvidenceBadge } from '../../ds/Badge';
import { LoadingSteps } from '../../ds/States';
import { useJournal, jset, identEv, decideIdentification } from './state';
import { CANDIDATES } from './data';
import type { ScreenProps } from '../types';

export default function IdentifyResult(_: ScreenProps) {
  const s = useDemo(); const j = useJournal(); const id = j.ident;
  const offline = s.env.net === 'offline';
  useEffect(() => {
    if (id.phase !== 'analyzing') return;
    const t = setTimeout(() => { if (offline || id.error) identEv('FAIL'); else identEv('RESULT'); }, 1100);
    return () => clearTimeout(t);
  }, [id.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const cand = CANDIDATES.find((c) => c.id === id.selected) ?? CANDIDATES[0];
  const retry = () => { identEv('RETRY'); go('species-identify-camera', [], { replace: true }); };
  const decide = (d: 'confirmed' | 'rejected') => { if (decideIdentification(d, cand.nameFr, cand.latin, cand.pct)) s.toast({ tone: d === 'confirmed' ? 'success' : 'info', textFr: d === 'confirmed' ? `${cand.nameFr} ajoutée à vos observations (confirmée par vous)` : 'Identification rejetée : rien n’est ajouté à votre collection.' }); };
  return (
    <div className="screen" data-testid="species-identify-result">
      <AppHeader title="Identifier une espèce" />
      <div className="screen-scroll">
        <div className="jr-stack" style={{ paddingTop: 10 }}>
          <div className="jr-glass" style={{ padding: 8, position: 'relative' }}>
            <Thumb seed="knautie-photo" kind="forest" w="100%" h={170} radius={16} label="Votre photo à identifier" />
            <span className="jr-pill" style={{ position: 'absolute', right: 16, bottom: 16, minHeight: 30, fontSize: 13 }}><Icon name="image" size={14} />Votre photo</span>
          </div>

          {id.phase === 'idle' ? <div className="jr-glass" style={{ padding: 16 }}><h2 className="t-headline" style={{ margin: 0 }}>Aucune photo analysée</h2><p className="t-sub c2">Photographiez ou importez une photo pour lancer l’identification.</p><Button icon="camera" block onClick={() => go('species-identify-camera')}>Photographier</Button></div> : null}
          {id.phase === 'analyzing' ? <div className="jr-glass" style={{ padding: 16 }} data-testid="ident-analyzing"><LoadingSteps steps={['Préparation de la photo', 'Comparaison avec le modèle d’identification', 'Calcul de la confiance']} current={1} /></div> : null}
          {id.phase === 'error' ? (
            <div className="jr-glass" style={{ padding: 16 }} role="alert" data-testid="ident-error">
              <h2 className="t-headline" style={{ margin: 0 }}>Identification indisponible</h2>
              <p className="t-sub c2">{offline ? 'Hors ligne : le modèle d’identification n’est pas joignable. Votre photo est conservée.' : 'L’analyse n’a pas abouti. Votre photo est conservée.'}</p>
              <div className="stack gap2"><Button block variant="secondary" icon="refresh" onClick={() => { if (offline) { s.toast({ tone: 'warning', textFr: 'Toujours hors ligne : analyse impossible.' }); return; } jset((d) => { d.ident.error = false; }); identEv('RETRY'); identEv('CAPTURE'); }} data-testid="ident-retry">Réessayer l’analyse</Button>
                <Button block variant="tertiary" onClick={() => go('observation-add')}>Saisir l’espèce moi-même</Button></div>
            </div>
          ) : null}

          {id.phase === 'uncertain' ? (
            <div className="jr-glass" style={{ padding: 14 }} data-testid="ident-uncertain">
              <div className="row between" style={{ alignItems: 'flex-start', gap: 10 }}>
                <div><h2 className="t-title3" style={{ margin: 0 }}>Identification incertaine</h2><p className="t-sub c2" style={{ margin: '4px 0 0' }}>Plusieurs espèces correspondent. Vérifiez les détails pour confirmer.</p></div>
                <span className="jr-conf" aria-live="polite" data-testid="confidence"><span>Confiance</span><b>{cand.pct} %</b></span>
              </div>
              <div className="stack gap2 mt3" role="radiogroup" aria-label="Espèces possibles">
                {CANDIDATES.map((c) => (
                  <button key={c.id} type="button" role="radio" aria-checked={id.selected === c.id} className="jr-cand" onClick={() => jset((d) => { d.ident.selected = c.id; })} data-testid={`cand-${c.id}`}>
                    <Thumb seed={c.id} kind="forest" w={52} h={52} radius={12} />
                    <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 'calc(17px * var(--text-scale))' }}>{c.nameFr}</span><span className="t-sub c2" style={{ display: 'block', fontStyle: 'italic' }}>{c.latin}</span></span>
                    <span className="t-num">{c.pct} %</span><span className="jr-radio" aria-hidden>{id.selected === c.id ? <i /> : null}</span>
                  </button>
                ))}
              </div>
              <button type="button" className="jr-formrow mt2" style={{ minHeight: 48 }} aria-expanded={id.criteriaOpen} onClick={() => jset((d) => { d.ident.criteriaOpen = !d.ident.criteriaOpen; })} data-testid="criteria"><Icon name="book" size={20} /><span className="jr-fr-main"><span className="jr-fr-v">Voir les critères de distinction</span></span><Icon name={id.criteriaOpen ? 'chevron-down' : 'chevron-right'} size={18} /></button>
              {id.criteriaOpen ? <p className="t-sub" style={{ margin: '8px 4px 0' }}><b>{cand.nameFr} :</b> {cand.criteriaFr}</p> : null}
              <div className="row gap2 wrap mt3"><EvidenceBadge kind="recommended" detail="suggestion du modèle" /></div>
              {cand.pct < 50 ? <p className="t-foot c2" style={{ margin: '8px 0 0' }}>Cette espèce est moins probable : vous restez libre de la confirmer.</p> : null}
              <div className="row gap2 mt3">
                <Button variant="secondary" icon="camera" onClick={retry} data-testid="ident-retake">Réessayer</Button>
                <Button block icon="check" onClick={() => decide('confirmed')} data-testid="ident-confirm">Confirmer cette espèce</Button>
              </div>
              <Button variant="plain" block onClick={() => decide('rejected')} data-testid="ident-reject">Ce n’est pas cette espèce</Button>
            </div>
          ) : null}

          {id.phase === 'confirmed' ? (
            <div className="jr-glass" style={{ padding: 16 }} role="status" data-testid="ident-confirmed">
              <h2 className="t-title3" style={{ margin: 0 }}>Espèce confirmée par vous</h2>
              <p className="t-sub c2">{cand.nameFr} ({cand.pct} % de confiance du modèle) est enregistrée dans vos observations.</p>
              <div className="stack gap2"><Button block icon="plus" onClick={() => go('observation-add', [], { query: { species: cand.spId ?? '' } })}>Ajouter des détails</Button><Button block variant="secondary" onClick={() => go('discoveries-collection')}>Voir ma collection</Button></div>
            </div>
          ) : null}
          {id.phase === 'rejected' ? (
            <div className="jr-glass" style={{ padding: 16 }} role="status" data-testid="ident-rejected">
              <h2 className="t-title3" style={{ margin: 0 }}>Identification rejetée</h2>
              <p className="t-sub c2">Elle est notée comme rejetée et n’entre pas dans votre collection.</p>
              <div className="stack gap2"><Button block icon="camera" onClick={retry}>Réessayer avec une autre photo</Button><Button block variant="secondary" onClick={() => back('discoveries-collection')}>Retour</Button></div>
            </div>
          ) : null}
          {offline && id.phase === 'uncertain' ? <Banner tone="warning" icon="wifi-off" title="Hors ligne">Résultat conservé sur l’appareil.</Banner> : null}
        </div>
      </div>
    </div>
  );
}
