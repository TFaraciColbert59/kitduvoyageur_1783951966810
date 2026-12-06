/** Étape 3/4 — explications position puis notifications (PermissionPrimer), AU moment où elles servent. Refuser est un chemin normal ; rien n'est supposé disponible nativement. */
import { useState } from 'react';
import { go } from '../../core/router';
import { useDemo } from '../../core/store';
import { OnboardShell, Cta, SCRIM } from './local';
import { PermissionPrimer } from '../../ds/PermissionPrimer';
import { Button } from '../../ds/Button';
import { Badge } from '../../ds/Badge';
import { Icon } from '../../ds/Icon';

const LBL: Record<string, { t: string; ic: string }> = { location: { t: 'Position', ic: 'locate-fixed' }, notifications: { t: 'Notifications', ic: 'bell' } };
function StatusLine({ kind }: { kind: 'location' | 'notifications' }) {
  const st = useDemo((s) => s.perms[kind]);
  const ok = st === 'granted';
  return (
    <div className="l-group row between gap3" style={{ padding: '12px 14px' }} data-testid={`status-${kind}`}>
      <span className="row gap2"><Icon name={LBL[kind].ic} size={20} /><span className="t-body w6">{LBL[kind].t}</span></span>
      <Badge tone={ok ? 'success' : 'neutral'} icon={ok ? 'circle-check' : 'circle-x'}>{ok ? 'Autorisée' : st === 'notAsked' ? 'Pas demandée' : 'Refusée — l’app reste utilisable'}</Badge>
    </div>
  );
}

export default function PermissionsPrimer() {
  const p = useDemo((s) => s.perms);
  const [step, setStep] = useState<0 | 1 | 2>(() => (p.location === 'notAsked' || p.location === 'denied' ? 0 : p.notifications === 'notAsked' || p.notifications === 'denied' ? 1 : 2));
  const next = () => go('profile-edit', [], { query: { onboarding: '1' } });
  const footer = step === 2 ? <Button block size="lg" onClick={next} data-testid="perm-next"><Cta>Continuer</Cta></Button>
    : <Button block variant="plain" onClick={() => (step === 0 ? setStep(1) : setStep(2))} data-testid="perm-skip">{step === 0 ? 'Plus tard : passer la position' : 'Plus tard : passer les notifications'}</Button>;
  return (
    <OnboardShell step={3} title="Avant de commencer" sub="Deux autorisations, expliquées avant d’être demandées. Vous pouvez refuser : LKDV reste utile." testId="permissions-primer" back={() => go('onboarding-create-account')} footer={footer}>
      <div className="stack gap3" aria-live="polite">
        {step === 2 ? (
          <><StatusLine kind="location" /><StatusLine kind="notifications" />
            <p className="t-foot" style={{ ...SCRIM, padding: '8px 14px', margin: 0 }}>Vous pourrez changer cela à tout moment dans Réglages › LKDV. Les demandes système sont simulées dans cette maquette.</p></>
        ) : (
          <div className="l-group" style={{ padding: 16 }}>
            <PermissionPrimer key={step} kind={step === 0 ? 'location' : 'notifications'} onDone={() => setStep(step === 0 ? 1 : 2)} />
          </div>
        )}
        {step === 1 ? <StatusLine kind="location" /> : null}
      </div>
    </OnboardShell>
  );
}
