import { isNative } from "./platform";

export type HapticStyle =
  | "light"
  | "medium"
  | "heavy"
  | "rigid"
  | "selection"
  | "success"
  | "warning"
  | "error";

type CapacitorHapticsModule = typeof import("@capacitor/haptics");

let cachedMatchMedia: typeof window.matchMedia | null = null;
let reducedMotionMql: MediaQueryList | null = null;

function getReducedMotionMql(): MediaQueryList | null {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return null;
  }
  if (reducedMotionMql && cachedMatchMedia === window.matchMedia) {
    return reducedMotionMql;
  }
  cachedMatchMedia = window.matchMedia;
  reducedMotionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
  return reducedMotionMql;
}

let hapticsModuleCache: CapacitorHapticsModule | null = null;
let hapticsModulePromise: Promise<CapacitorHapticsModule | null> | null = null;

function loadHapticsModule(): Promise<CapacitorHapticsModule | null> {
  if (hapticsModuleCache) return Promise.resolve(hapticsModuleCache);
  if (!hapticsModulePromise) {
    hapticsModulePromise = import("@capacitor/haptics")
      .then((mod) => {
        hapticsModuleCache = mod;
        return mod;
      })
      .catch(() => null);
  }
  return hapticsModulePromise;
}

// Pré-chauffage non bloquant du MediaQueryList et de @capacitor/haptics au boot client
if (typeof window !== "undefined") {
  getReducedMotionMql();
  if (isNative()) {
    void loadHapticsModule();
  }
}

/**
 * Retour haptique natif iOS/Android avec fallback Web Vibration API — SSR Safe
 */
export async function triggerNativeHaptic(style: HapticStyle = "light"): Promise<void> {
  if (typeof window === "undefined") return;

  // Y7.3 — Respect strict de prefers-reduced-motion (MediaQueryList mis en cache)
  if (getReducedMotionMql()?.matches) {
    return;
  }

  try {
    if (isNative()) {
      const mod = await loadHapticsModule();
      if (!mod) return;
      const { Haptics, ImpactStyle, NotificationType } = mod;
      switch (style) {
        case "light":
          await Haptics.impact({ style: ImpactStyle.Light });
          break;
        case "medium":
          await Haptics.impact({ style: ImpactStyle.Medium });
          break;
        case "heavy":
          await Haptics.impact({ style: ImpactStyle.Heavy });
          break;
        case "rigid":
          // `Rigid` existe dans iOS 13+ mais pas dans les types du paquet installé.
          await Haptics.impact({ style: (ImpactStyle as unknown as Record<string, string>).Rigid as never });
          break;
        case "selection":
          await Haptics.selectionChanged();
          break;
        case "success":
          await Haptics.notification({ type: NotificationType.Success });
          break;
        case "warning":
          await Haptics.notification({ type: NotificationType.Warning });
          break;
        case "error":
          await Haptics.notification({ type: NotificationType.Error });
          break;
      }
      return;
    }

    // Fallback Web Vibration API — uniquement après un geste utilisateur actif
    // (sinon Chrome/WebView logue `Blocked call to navigator.vibrate` en ConsoleError).
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation;
    if ("vibrate" in navigator && (!ua || ua.hasBeenActive)) {
      switch (style) {
        case "light":
        case "selection":
          navigator.vibrate(10);
          break;
        case "medium":
          navigator.vibrate(25);
          break;
        case "heavy":
          navigator.vibrate(45);
          break;
        case "success":
          navigator.vibrate([15, 50, 20]);
          break;
        case "warning":
        case "error":
          navigator.vibrate([30, 60, 30]);
          break;
      }
    }
  } catch {
    // Silencieux si non supporte
  }
}
