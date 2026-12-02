import { isNative } from "./platform";
import { overlayStack } from "@/lib/ui/overlayStack";

const NON_HUB_ROOT_TABS = new Set([
  "/explorer",
  "/communaute",
  "/messagerie",
  "/compte",
]);

function normalizePathname(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed || "/";
}

/**
 * Gestion des evenements globaux de l application mobile (Back button Android, cycle de vie)
 */
export async function setupNativeAppListeners(options?: {
  onBackButton?: () => void;
  onAppActive?: () => void;
  onAppInactive?: () => void;
}): Promise<() => void> {
  if (!isNative()) return () => {};

  try {
    const { App } = await import("@capacitor/app");
    const backHandle = await App.addListener("backButton", ({ canGoBack }) => {
      if (overlayStack.dismissTop()) return;

      if (typeof window !== "undefined") {
        const currentPath = normalizePathname(window.location.pathname);
        if (NON_HUB_ROOT_TABS.has(currentPath)) {
          window.location.assign("/hub");
          return;
        }
      }

      if (canGoBack && options?.onBackButton) {
        options.onBackButton();
      } else if (typeof window !== "undefined" && window.history.length > 1) {
        window.history.back();
      }
    });

    const stateHandle = await App.addListener("appStateChange", ({ isActive }) => {
      if (isActive) {
        options?.onAppActive?.();
      } else {
        options?.onAppInactive?.();
      }
    });

    return () => {
      backHandle.remove();
      stateHandle.remove();
    };
  } catch {
    return () => {};
  }
}
