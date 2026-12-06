/**
 * Signalements terrain — liste + ajout. Un signalement ajouté en ligne devient « Observé » horodaté ; hors ligne il est mis en file
 * (s.outbox) et reste « En attente d'envoi » jusqu'au retour du réseau. Un signalement observé n'est jamais une preuve d'accès.
 */
import { useState } from 'react';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Icon } from '../../ds/Icon';
import { Chip } from '../../ds/Chip';
import { TextArea } from '../../ds/Form';
import { Banner } from '../../ds/Banner';
import { EmptyState } from '../../ds/States';
import { IdentityPill } from '../../ds/Identity';
import { Badge } from '../../ds/Badge';
import { useDemo } from '../../core/store';
import { go } from '../../core/router';
import { useSafety, submitReport, cancelQueuedReport, effectiveState, REPORT_KINDS, REPORT_PLACES, type ReportKind } from './state';
import { EV, Subtitle } from './local';
import type { ScreenProps } from '../types';
import './safety.css';

export default function FieldReports(_: ScreenProps) {
  const sf = useSafety();
  const d = useDemo();
  const offline = d.env.net === 'offline';
  const guest = d.env.session === 'guest';
  const outboxIds = d.outbox.map((o) => o.id);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [place, setPlace] = useState('');
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | undefined>();
  const kindOf = (k: ReportKind) => REPORT_KINDS.find((x) => x.id === k)!;
  const reset = () => { setKind(null); setPlace(''); setText(''); setErr(undefined); };
  const submit = () => { const r = submitReport({ kind, placeFr: place, textFr: text }); if (!r.ok) { setErr(r.error); return; } setOpen(false); reset(); };

  if (open) return (
    <div className="screen sf-scope" data-testid="field-reports">
      <AppHeader title="Nouveau signalement" onBack={() => { setOpen(false); reset(); }} backLabel="Fermer le formulaire" />
      <div className="screen-scroll no-tabbar">
        <div className="stack gap3 px4" data-testid="report-form" style={{ paddingBottom: d.env.keyboard }}>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend className="t-headline" style={{ marginBottom: 8 }}>Quoi ?</legend>
            <div className="sf-kinds">{REPORT_KINDS.map((k) => <Chip key={k.id} label={k.labelFr} icon={k.icon} pressed={kind === k.id} onToggle={() => setKind(k.id)} data-testid={`kind-${k.id}`} />)}</div></fieldset>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend className="t-headline" style={{ marginBottom: 8 }}>Où ?</legend>
            <div className="sf-kinds">{REPORT_PLACES.map((p) => <Chip key={p} label={p} pressed={place === p} onToggle={() => setPlace(p)} />)}</div></fieldset>
          <TextArea label="Ce que vous avez vu" value={text} onChange={(e) => setText(e.target.value)} rows={4} hint="Faits observés, sans interprétation. L’heure est ajoutée automatiquement." />
          {offline ? <Banner tone="warning" title="Hors ligne" icon="wifi-off">Le signalement sera mis en file d’envoi et partira au retour du réseau.</Banner> : null}
          {err ? <Banner tone="danger" title="Signalement incomplet" testId="report-error">{err}</Banner> : null}
          <Button block icon="send" onClick={submit} data-testid="report-submit">{offline ? 'Mettre en file d’envoi' : 'Envoyer le signalement'}</Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="screen sf-scope" data-testid="field-reports">
      <AppHeader title="Signalements terrain" />
      <div className="screen-scroll no-tabbar">
        <LargeTitle title="Signalements terrain" sub={<Subtitle icon="eye">Vanoise · observations de membres</Subtitle>} />
        <div className="stack gap3 px4">
          <Banner tone="neutral" title="Observation ponctuelle, pas une garantie">Un signalement dit ce qu’un membre a vu à un instant donné. Il ne prouve ni qu’un passage est ouvert, ni qu’il est sûr.</Banner>
          {offline ? <Banner tone="warning" title="Hors ligne" icon="wifi-off" testId="reports-offline">Vous pouvez signaler : l’envoi est mis en file et part au retour du réseau.</Banner> : null}

          {sf.reports.length === 0 ? (
            <EmptyState icon="report" title="Aucun signalement" testId="reports-empty" action={guest ? undefined : <Button variant="secondary" icon="plus" onClick={() => setOpen(true)}>Ajouter un signalement</Button>}>Personne n’a signalé de condition récente ici. Cela ne veut pas dire que tout est en ordre.</EmptyState>
          ) : (
            <ul className="stack gap2" style={{ listStyle: 'none', margin: 0, padding: 0 }} data-testid="reports-list" aria-label="Signalements">
              {sf.reports.map((r) => {
                const k = kindOf(r.kind);
                const state = effectiveState(r, outboxIds);
                return (
                  <li key={r.id} className="l-card stack gap2" data-testid={`report-${r.id}`} data-state={state}>
                    <div className="row between gap2" style={{ alignItems: 'flex-start' }}>
                      <span className="row gap2"><Icon name={k.icon} size={20} /><b>{k.labelFr}</b></span>
                      {state === 'observed' ? EV('observed', r.atFr) : <Badge tone="warning" icon="clock">En attente d’envoi</Badge>}
                    </div>
                    <div className="t-sub c2">{r.placeFr}</div>
                    <p className="t-body" style={{ margin: 0 }}>{r.textFr}</p>
                    <div className="row between gap2 wrap">
                      <IdentityPill id={r.byId} sub={state === 'queued' ? `Saisi ${r.atFr}, hors ligne` : r.atFr} size={32} />
                      {state === 'queued' ? <Button variant="plain" size="sm" onClick={() => cancelQueuedReport(r.id)} data-testid={`cancel-${r.id}`}>Annuler l’envoi</Button> : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {guest ? <Banner tone="info" title="Connexion requise pour signaler" testId="reports-guest">Vous pouvez lire les signalements. Pour en ajouter, connectez-vous.</Banner>
            : sf.reports.length > 0 ? <Button block icon="plus" onClick={() => setOpen(true)} data-testid="report-add">Ajouter un signalement</Button> : null}
          <Button block variant="tertiary" icon="siren" onClick={() => go('emergency')}>Danger immédiat : urgence 112</Button>
        </div>
      </div>

    </div>
  );
}
