/** Envois en attente (file hors ligne). Réessayer n'envoie rien tant que le réseau est coupé ; suppression confirmée. */
import { useState } from 'react';
import { useDemo } from '../../core/store';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { EmptyState } from '../../ds/States';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { ConfirmDialog } from '../../ds/Dialog';

export default function Outbox() {
  const s = useDemo();
  const [del, setDel] = useState<string | null>(null);
  const offline = s.env.net === 'offline';
  return (
    <div className="screen" data-testid="outbox">
      <AppHeader title="Envois en attente" />
      <div className="screen-scroll">
        <LargeTitle title="Envois en attente" sub={offline ? 'Hors ligne — envoi automatique au retour du réseau' : 'Réseau disponible'} />
        {offline ? <div className="px4"><Banner tone="warning" title="Hors ligne">Vos publications sont conservées sur l’appareil. Rien n’est perdu.</Banner></div> : null}
        {s.outbox.length === 0 ? <EmptyState icon="inbox" title="Rien en attente" testId="outbox-empty">Tout ce que vous avez publié est envoyé.</EmptyState> : (
          <Section title={`${s.outbox.length} élément(s)`} footer="Les envois partent dans l’ordre, dès que le réseau revient.">
            {s.outbox.map((o) => <Row key={o.id} icon={o.kind === 'post' ? 'image' : o.kind === 'message' ? 'message-circle' : 'flag'} title={o.labelFr} sub={`${o.sizeMo} Mo · en attente`} testId={`outbox-${o.id}`}
              trailing={<Button variant="plain" size="sm" onClick={() => setDel(o.id)}>Supprimer</Button>} />)}
          </Section>
        )}
        {s.outbox.length ? <div className="px4"><Button block variant="secondary" icon="refresh" disabled={offline} onClick={() => s.flushOutbox()} data-testid="outbox-retry">{offline ? 'Réessayer (réseau requis)' : 'Envoyer maintenant'}</Button></div> : null}
      </div>
      <ConfirmDialog open={!!del} title="Supprimer cet envoi ?" confirmLabel="Supprimer" destructive
        onCancel={() => setDel(null)} onConfirm={() => { s.set((d) => { d.outbox = d.outbox.filter((x) => x.id !== del); }); setDel(null); s.toast({ tone: 'info', textFr: 'Envoi supprimé' }); }} />
    </div>
  );
}
