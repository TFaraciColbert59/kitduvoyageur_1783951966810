/**
 * Sheet — feuille flottante iOS (marges latérales/basse 8 px + safe area), crans `peek | medium | large`.
 *
 * Mouvement (docs/handoff/motion.md) :
 *  - le geste suit le doigt 1:1 (transform translate3d, aucune transition pendant le drag) ;
 *  - au relâcher : projection = position + vitesse × 200 ms → cran le plus proche ; fermeture si projection < plus petit cran − 80 px
 *    ou vitesse > 0,9 px/ms vers le bas (si `dismissible`) ;
 *  - interruption : saisir la feuille pendant une animation la fige à sa position courante (matrice calculée) puis reprend au doigt ;
 *  - mouvement réduit : pas de translation, fondu 120 ms.
 * Accessibilité : la poignée est un bouton (Agrandir/Réduire) = alternative au geste ; Échap ferme ; modal → piège de focus +
 * retour du focus à l'élément d'origine ; non modal (feuille de carte) → la carte reste utilisable.
 * Clavier logiciel : --kb (px) remonte le pied de feuille ; voir useKeyboardInset dans le dépôt (src/hooks).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useDemo } from '../core/store';

export type Detent = 'peek' | 'medium' | 'large';
const FRACTION: Record<Detent, number> = { peek: 0.2, medium: 0.52, large: 0.92 };

export function Sheet({ open = true, onClose, detents = ['medium', 'large'], initial, modal = false, label, footer, children, dismissible = true, docked, full, testId, onDetentChange }:
  { open?: boolean; onClose?: () => void; detents?: Detent[]; initial?: Detent; modal?: boolean; label: string; footer?: ReactNode; children: ReactNode; dismissible?: boolean; docked?: boolean; full?: boolean; testId?: string; onDetentChange?: (d: Detent) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hostH, setHostH] = useState(760);
  const [detent, setDetent] = useState<Detent>(initial ?? detents[0]);
  const [dragY, setDragY] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const [entered, setEntered] = useState(false);
  useEffect(() => { const r = requestAnimationFrame(() => requestAnimationFrame(() => setEntered(true))); return () => cancelAnimationFrame(r); }, []);
  const reduced = useDemo((s) => s.prefs.motion === 'reduced');
  const kb = useDemo((s) => s.env.keyboard);
  const drag = useRef<{ startY: number; startOffset: number; lastY: number; lastT: number; v: number } | null>(null);
  const opener = useRef<Element | null>(null);
  const footRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    const ro = new ResizeObserver(() => setHostH(host.clientHeight));
    ro.observe(host); setHostH(host.clientHeight);
    return () => ro.disconnect();
  }, []);

  const maxH = Math.round(hostH * (full ? 1 : FRACTION.large));
  const heightOf = (d: Detent) => Math.round(hostH * FRACTION[d]);
  const offsetOf = (d: Detent) => maxH - heightOf(d);
  const offset = closing || (!entered && !reduced) ? maxH + 40 : dragY ?? offsetOf(detent);

  const close = useCallback(() => {
    if (!dismissible || !onClose) return;
    if (reduced) { onClose(); return; }
    setClosing(true); setTimeout(onClose, 260);
  }, [dismissible, onClose, reduced]);

  useEffect(() => { onDetentChange?.(detent); }, [detent]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (modal && e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, textarea, select, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    if (modal) setTimeout(() => ref.current?.querySelector<HTMLElement>('[data-autofocus], h2, button')?.focus?.(), 30);
    return () => { window.removeEventListener('keydown', onKey); if (modal && opener.current instanceof HTMLElement) opener.current.focus(); };
  }, [open, modal, close]);

  const currentOffset = () => {
    const el = ref.current; if (!el) return offset;
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    return m.m42;
  };
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('input, textarea, select, [data-no-drag]')) return;
    const body = (e.target as HTMLElement).closest('.l-sheet-body') as HTMLElement | null;
    if (body && body.scrollTop > 0) return; // le contenu défile d'abord (hiérarchie des gestes)
    const o = currentOffset(); // interruption : on repart de la position réelle
    drag.current = { startY: e.clientY, startOffset: o, lastY: e.clientY, lastT: performance.now(), v: 0 };
    setDragY(o);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const now = performance.now();
    d.v = (e.clientY - d.lastY) / Math.max(1, now - d.lastT); d.lastY = e.clientY; d.lastT = now;
    let y = d.startOffset + (e.clientY - d.startY);
    if (y < 0) y = y / 3; // résistance au-delà du cran haut
    setDragY(y);
  };
  const onUp = () => {
    const d = drag.current; if (!d) return; drag.current = null;
    const y = dragY ?? offset; const projected = y + d.v * 200;
    const smallest = Math.max(...detents.map(offsetOf));
    setDragY(null);
    if (Math.abs(y - d.startOffset) < 4) return; // simple tap
    if (dismissible && onClose && (projected > smallest + 80 || d.v > 0.9)) { close(); return; }
    const best = detents.reduce((a, b) => (Math.abs(offsetOf(b) - projected) < Math.abs(offsetOf(a) - projected) ? b : a));
    setDetent(best);
  };
  const cycle = () => {
    const i = detents.indexOf(detent);
    setDetent(detents[(i + 1) % detents.length]);
  };

  if (!open) return null;
  const visible = Math.max(0, maxH - offset);
  const footH = footer ? footRef.current?.offsetHeight ?? 76 : 0;
  const transition = dragY !== null || reduced ? 'none' : 'transform var(--motion-duration-sheet) var(--motion-easing-glass), clip-path var(--motion-duration-sheet) var(--motion-easing-glass)';
  return (
    <>
      {modal ? <div className="l-scrim" onClick={close} aria-hidden style={closing ? { opacity: 0, transition: 'opacity 200ms' } : undefined} /> : null}
      <div ref={ref} className="l-sheet" role={modal ? 'dialog' : 'region'} aria-modal={modal || undefined} aria-label={label} data-testid={testId} data-detent={detent} data-docked={docked ? 'true' : undefined} data-full={full ? 'true' : undefined}
        style={{ height: maxH, transform: `translate3d(0, ${offset}px, 0)`, transition: reduced ? 'opacity 120ms linear' : transition, opacity: closing && reduced ? 0 : 1, bottom: kb ? `${kb}px` : undefined }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div className="l-sheet-clip" style={{ clipPath: full ? undefined : `inset(0 0 ${Math.max(0, offset)}px 0 round var(--sheet-radius))`, transition }}>
          <button type="button" className="l-sheet-grab" onClick={cycle} aria-label={detent === 'large' ? 'Réduire la feuille' : 'Agrandir la feuille'} data-testid="sheet-grabber"><i /></button>
          <div className="l-sheet-body" style={{ maxHeight: Math.max(40, visible - 26 - footH) }}>{children}</div>
          {footer ? <div ref={footRef} className="l-sheet-foot" style={{ position: 'absolute', left: 0, right: 0, top: Math.max(26, visible - footH), transition }}>{footer}</div> : null}
        </div>
      </div>
    </>
  );
}
