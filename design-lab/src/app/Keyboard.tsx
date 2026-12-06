/**
 * Clavier logiciel SIMULÉ (cadre iOS/Android) : 291 pt iOS / 300 dp Android. Il pose env.keyboard pour que feuilles et pieds de page
 * remontent comme avec useKeyboardInset (dépôt). Purement visuel : la saisie réelle se fait au clavier physique.
 */
import { useEffect } from 'react';
import { useDemo } from '../core/store';
export function SimulatedKeyboard({ host }: { host: HTMLElement | null }) {
  const kb = useDemo((s) => s.env.keyboard); const platform = useDemo((s) => s.prefs.platform); const setEnv = useDemo((s) => s.setEnv);
  useEffect(() => {
    if (!host || platform === 'web') { setEnv({ keyboard: 0 }); return; }
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && (t.matches('input:not([type=checkbox]):not([type=range]), textarea'));
    const on = (e: FocusEvent) => { if (isField(e.target)) setEnv({ keyboard: platform === 'ios' ? 291 : 300 }); };
    const off = (e: FocusEvent) => { if (isField(e.target) && !isField(e.relatedTarget)) setEnv({ keyboard: 0 }); };
    host.addEventListener('focusin', on); host.addEventListener('focusout', off);
    return () => { host.removeEventListener('focusin', on); host.removeEventListener('focusout', off); };
  }, [host, platform, setEnv]);
  if (!kb) return null;
  const rows = ['azertyuiop', 'qsdfghjklm', 'wxcvbn'];
  return (
    <div className="lab-kb" style={{ height: kb }} aria-hidden data-testid="sim-keyboard" onMouseDown={(e) => e.preventDefault()}>
      {rows.map((r) => <div key={r} className="lab-kb-row">{[...r].map((c) => <span key={c}>{c}</span>)}</div>)}
      <div className="lab-kb-row"><span style={{ flex: 1.5 }}>123</span><span style={{ flex: 5 }}>espace</span><span style={{ flex: 1.8 }}>retour</span></div>
    </div>
  );
}
