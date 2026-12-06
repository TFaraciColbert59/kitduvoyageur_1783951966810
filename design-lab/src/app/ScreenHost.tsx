/**
 * ScreenHost — rend l'écran courant (et l'écran sous-jacent d'une feuille/modale), la barre d'onglets, les toasts,
 * la capsule hors ligne globale, le clavier simulé et le RETOUR INTERACTIF (bord gauche, suit le doigt, annulable).
 */
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRoute, back, canGoBack, go } from '../core/router';
import { useDemo, INITIAL } from '../core/store';
import { META_BY_ID, tabOfMeta, isTabRoot } from '../screens/meta';
import { SCREENS, SETUPS } from '../screens/components';
import { TabBar } from '../ds/TabBar';
import { Toasts } from '../ds/Toasts';
import { Icon } from '../ds/Icon';
import { StatusBar } from './StatusBar';
import { SimulatedKeyboard } from './Keyboard';
import { Skeleton } from '../ds/States';

function applyState(screenId: string, stateId: string | undefined, reset: boolean) {
  const st = useDemo.getState();
  if (reset) st.reset();
  const meta = META_BY_ID[screenId];
  const def = meta?.states.find((s) => s.id === stateId);
  if (!def) return;
  st.set((s) => {
    if (def.env) Object.assign(s.env, def.env);
    if (def.perms) Object.assign(s.perms, def.perms);
    if (def.prefs) Object.assign(s.prefs, def.prefs);
  });
  if (def.setup) SETUPS[def.setup]?.();
}

function Fallback() {
  return <div className="screen" style={{ padding: 'calc(var(--safe-top) + 60px) 16px' }}><div className="stack gap3"><Skeleton h={34} w="60%" /><Skeleton h={120} /><Skeleton h={64} /><Skeleton h={64} /></div></div>;
}

export function ScreenHost() {
  const route = useRoute();
  const hostRef = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const lastApplied = useRef<string>('');
  const net = useDemo((s) => s.env.net);
  const outbox = useDemo((s) => s.outbox.length);
  const meta = META_BY_ID[route.id];

  // Lien profond avec ?state= : réinitialise la démo puis applique l'état (déterministe).
  const key = `${route.id}|${route.query.state ?? ''}|${route.query.reset ?? ''}|${route.query.activity ?? ''}`;
  useLayoutEffect(() => {
    if (lastApplied.current === key || !(route.query.state || route.query.reset || route.query.activity)) return;
    lastApplied.current = key;
    if (route.query.state || route.query.reset) applyState(route.id, route.query.state, true);
    if (route.query.activity) useDemo.getState().setActivity(route.query.activity);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!meta && route.id !== 'home') go('not-found', [], { replace: true, query: { from: route.id } }); }, [meta, route.id]);
  useEffect(() => { if (route.id === 'home') go('explorer', [], { replace: true }); }, [route.id]);

  const isOverlay = meta && (meta.kind === 'sheet' || meta.kind === 'modal');
  const baseId = isOverlay ? meta.under ?? 'explorer' : route.id;
  const baseMeta = META_BY_ID[baseId];
  const Base = SCREENS[baseId];
  const Over = isOverlay ? SCREENS[route.id] : null;
  const showTabs = Boolean(baseMeta && tabOfMeta(baseId)) && baseMeta?.kind !== 'fullscreen' && !(meta?.kind === 'modal');

  // Retour interactif depuis le bord gauche (écrans poussés uniquement).
  const [dx, setDx] = useState<number | null>(null);
  const edge = useRef<{ x: number; t: number; v: number } | null>(null);
  const width = hostRef.current?.clientWidth ?? 390;
  const onEdgeDown = (e: React.PointerEvent) => { edge.current = { x: e.clientX, t: performance.now(), v: 0 }; setDx(0); (e.target as HTMLElement).setPointerCapture(e.pointerId); };
  const onEdgeMove = (e: React.PointerEvent) => { const d = edge.current; if (!d) return; const now = performance.now(); d.v = (e.clientX - d.x - (dx ?? 0)) / Math.max(1, now - d.t); d.t = now; setDx(Math.max(0, e.clientX - d.x)); };
  const onEdgeUp = () => { const d = edge.current; edge.current = null; const x = dx ?? 0; setDx(null); if (d && (x > width * 0.35 || (d.v > 0.6 && x > 30))) back(); };
  const canSwipeBack = canGoBack() && !isOverlay && baseMeta?.kind !== 'fullscreen' && !isTabRoot(baseId);
  const anim = route.dir === 'push' ? 'anim-push' : route.dir === 'pop' ? 'anim-pop' : 'anim-fade';

  return (
    <div className="lab-host" ref={(n) => { hostRef.current = n; if (n && n !== host) setHost(n); }} data-testid="screen-host" data-screen={route.id}>
      <div key={baseId} className={`lab-layer ${isOverlay ? '' : anim}`} style={dx ? { transform: `translate3d(${dx}px,0,0)`, transition: 'none', boxShadow: '-12px 0 24px rgba(23,43,36,0.12)' } : undefined}>
        <Suspense fallback={<Fallback />}>{Base ? <Base route={route} /> : <Fallback />}</Suspense>
      </div>
      {Over ? <Suspense fallback={null}><Over route={route} /></Suspense> : null}
      {canSwipeBack ? <div className="lab-edge" onPointerDown={onEdgeDown} onPointerMove={onEdgeMove} onPointerUp={onEdgeUp} onPointerCancel={onEdgeUp} aria-hidden /> : null}
      {showTabs ? <TabBar /> : null}
      {net === 'offline' && route.id !== 'outbox' ? (
        <button type="button" className="lab-offline-pill" onClick={() => go('outbox')} data-testid="offline-pill">
          <Icon name="wifi-off" size={14} /> Hors ligne{outbox ? ` · ${outbox} envoi${outbox > 1 ? 's' : ''} en attente` : ''}
        </button>
      ) : null}
      <StatusBar />
      <Toasts />
      <SimulatedKeyboard host={host} />
    </div>
  );
}

export { INITIAL };
