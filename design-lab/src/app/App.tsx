/**
 * App — cadre de démonstration : panneau d'états (gauche) + appareil (centre). Sur écran étroit (vrai téléphone), l'app occupe
 * tout l'écran et le panneau s'ouvre via le bouton « Démo » (ou la touche D).
 */
import { useEffect, useState } from 'react';
import { useDemo, type DeviceSize } from '../core/store';
import { ScreenHost } from './ScreenHost';
import { DemoPanel } from './DemoPanel';
import { Icon } from '../ds/Icon';

export const DEVICES: Record<DeviceSize, { w: number; h: number; labelFr: string; radius: number }> = {
  compact: { w: 375, h: 667, labelFr: 'Compact 375×667 (iPhone SE)', radius: 28 },
  regular: { w: 390, h: 844, labelFr: 'Standard 390×844 (iPhone 15)', radius: 52 },
  large: { w: 430, h: 932, labelFr: 'Grand 430×932 (iPhone 15 Pro Max)', radius: 56 },
  tablet: { w: 820, h: 1180, labelFr: 'Tablette 820×1180', radius: 28 },
  desktop: { w: 1280, h: 800, labelFr: 'Web large 1280×800', radius: 12 },
};

function useNarrow() {
  const [n, setN] = useState(() => window.matchMedia('(max-width: 600px)').matches);
  useEffect(() => { const m = window.matchMedia('(max-width: 600px)'); const f = () => setN(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return n;
}

export function App() {
  const p = useDemo((s) => s.prefs);
  const narrow = useNarrow();
  const [panel, setPanel] = useState(false);
  const q = new URLSearchParams(location.search);
  const embedded = q.has('embed');
  /** ?ref : cadrage identique aux planches exportées (pas de barre d'état, zone basse iOS 34 pt) — pour les comparaisons au pixel. */
  const refFrame = q.has('ref');
  const framed = !narrow && !embedded && p.showFrame;
  const dev = DEVICES[p.device];
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const r = document.documentElement;
    r.dataset.platform = p.platform; r.dataset.contrast = p.contrast; r.dataset.transparency = p.transparency; r.dataset.motion = p.motion;
    r.dataset.textScale = String(p.textScale); r.dataset.level = p.level;
  }, [p]);
  useEffect(() => {
    // Fond d'ambiance « photo » des écrans hors carte : rendu réel des tuiles (scripts/render-imagery.mjs).
    document.documentElement.style.setProperty('--ambient-img', `url(${new URL('imagery/ambient-vanoise.jpg', document.baseURI).href})`);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 'd' && !(e.target as HTMLElement).matches('input, textarea')) setPanel((v) => !v); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => {
    if (!framed) return;
    const f = () => setScale(Math.min(1, (window.innerHeight - 48) / dev.h, (window.innerWidth - 400) / dev.w));
    f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f);
  }, [framed, dev.h, dev.w]);

  if (!framed) {
    return (
      <div className={`lab-bare${refFrame ? ' lab-ref' : ''}`}>
        <ScreenHost />
        {!embedded ? <button type="button" className="lab-demo-fab" onClick={() => setPanel(true)} aria-label="Ouvrir le panneau de démonstration"><Icon name="sliders" size={16} /></button> : null}
        {panel ? <div className="lab-panel-overlay" role="dialog" aria-modal="true" aria-label="Panneau de démonstration"><DemoPanel onClose={() => setPanel(false)} /></div> : null}
      </div>
    );
  }
  return (
    <div className="lab-stage">
      <DemoPanel />
      <main className="lab-device-wrap" aria-label="Aperçu de l'appareil">
        <div className="lab-device" data-device={p.device} style={{ width: dev.w, height: dev.h, borderRadius: dev.radius, transform: `scale(${scale})` }}>
          <ScreenHost />
          {p.platform === 'ios' && p.device !== 'desktop' ? <span className="lab-home-indicator" aria-hidden /> : null}
        </div>
        <p className="lab-device-caption t-cap c2">{dev.labelFr} · {p.platform === 'ios' ? 'iOS' : p.platform === 'android' ? 'Android' : 'Web'} · échelle {Math.round(scale * 100)} % · <b>Démo hors prod — données fictives</b></p>
      </main>
    </div>
  );
}
