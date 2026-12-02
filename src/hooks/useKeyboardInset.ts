'use client';

import { useEffect, useState } from 'react';

/** Seuil minimal (px) pour distinguer un vrai clavier virtuel de la barre d'URL Safari. */
const KEYBOARD_OPEN_THRESHOLD_PX = 60;
/** Seuil maximal (px) en dessous duquel on considère le clavier refermé. */
const KEYBOARD_CLOSE_THRESHOLD_PX = 10;

export interface UseKeyboardInsetOptions {
  /**
   * Nom de la variable CSS mise à jour sur `document.documentElement`.
   * Par défaut `'--kb-inset'`. Passer `''` pour ne pas écrire sur `:root`.
   */
  cssVar?: string;
  /** Permet de suspendre l'écoute (ex. drawer fermé). Par défaut `true`. */
  enabled?: boolean;
}

/**
 * Calcule la hauteur masquée par le clavier virtuel à partir des métriques
 * de `window.visualViewport` (0 si sous le seuil de la barre d'URL).
 */
export function keyboardInsetFrom(
  innerHeight: number,
  viewportHeight: number,
  offsetTop: number
): number {
  const overlap = Math.max(0, innerHeight - viewportHeight - offsetTop);
  return overlap >= KEYBOARD_OPEN_THRESHOLD_PX ? Math.round(overlap) : 0;
}

/**
 * Hook unique d'évitement du clavier virtuel (iOS WKWebView, Safari mobile, Android).
 *
 * - Écoute `@capacitor/keyboard` sur plateforme native (avec nettoyage sûr si
 *   unmount avant résolution des promesses `addListener`).
 * - Écoute `window.visualViewport` (`resize` + `scroll`, coalescé sur rAF)
 *   avec hystérésis (`>= 60 px` ouverture, `<= 10 px` fermeture) pour ignorer
 *   les micro-variations de barre d'URL Safari.
 * - Synchronise la variable CSS `options.cssVar` (défaut `'--kb-inset'`) sur
 *   `document.documentElement`.
 */
export function useKeyboardInset(options?: UseKeyboardInsetOptions): number {
  const cssVar = options?.cssVar ?? '--kb-inset';
  const enabled = options?.enabled ?? true;
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const syncCssVar = (value: number) => {
      if (!cssVar || typeof document === 'undefined') return;
      if (value > 0) {
        document.documentElement.style.setProperty(cssVar, `${value}px`);
      } else {
        document.documentElement.style.removeProperty(cssVar);
      }
    };

    if (!enabled) {
      setInset(0);
      syncCssVar(0);
      return;
    }

    let unmounted = false;
    const handles: Array<{ remove: () => Promise<void> | void }> = [];

    const applyInset = (value: number) => {
      if (unmounted) return;
      setInset(value);
      syncCssVar(value);
    };

    // 1. Capacitor Keyboard listener (native iOS / Android)
    import('@capacitor/core')
      .then(({ Capacitor }) => {
        if (unmounted || !Capacitor.isNativePlatform()) return;
        return import('@capacitor/keyboard').then(({ Keyboard }) => {
          if (unmounted) return;

          const register = (
            promise: Promise<{ remove: () => Promise<void> | void }>
          ) => {
            promise
              .then((handle) => {
                if (unmounted) {
                  try {
                    void handle.remove();
                  } catch {
                    /* ignore */
                  }
                } else {
                  handles.push(handle);
                }
              })
              .catch(() => {});
          };

          register(
            Keyboard.addListener('keyboardWillShow', (info) => {
              if (!unmounted && info.keyboardHeight > 0) {
                applyInset(Math.round(info.keyboardHeight));
              }
            })
          );

          register(
            Keyboard.addListener('keyboardWillHide', () => {
              if (!unmounted) {
                applyInset(0);
              }
            })
          );
        });
      })
      .catch(() => {});

    // 2. VisualViewport web / WKWebView fallback
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    let raf = 0;

    const update = () => {
      if (!vv) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (unmounted) return;
        const overlap = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        if (overlap >= KEYBOARD_OPEN_THRESHOLD_PX) {
          applyInset(Math.round(overlap));
        } else if (overlap <= KEYBOARD_CLOSE_THRESHOLD_PX) {
          applyInset(0);
        }
      });
    };

    if (vv) {
      vv.addEventListener('resize', update);
      vv.addEventListener('scroll', update);
      update();
    }

    return () => {
      unmounted = true;
      for (const handle of handles) {
        try {
          void handle.remove();
        } catch {
          /* ignore */
        }
      }
      handles.length = 0;

      if (vv) {
        cancelAnimationFrame(raf);
        vv.removeEventListener('resize', update);
        vv.removeEventListener('scroll', update);
      }

      syncCssVar(0);
    };
  }, [cssVar, enabled]);

  return inset;
}
