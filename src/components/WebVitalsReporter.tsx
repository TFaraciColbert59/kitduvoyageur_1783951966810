"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { createNavigationTracker } from "@/lib/perf/experienceMetrics";
import { createClient } from "@/lib/supabase/client";
import { newId } from "@/lib/uuid";

interface VitalEvent {
  event: string;
  payload: Record<string, unknown>;
}

/**
 * Classifies the current device into Tier 1 (flagship), Tier 2 (mid-range
 * reference: Galaxy A55 / Redmi Note 13), or Tier 3 (low-end / trail) using
 * non-fingerprinting coarse browser hints so p75 RUM can be sliced by tier.
 */
function getDeviceTelemetryHints(): {
  deviceTier: "tier1" | "tier2" | "tier3";
  effectiveType?: string;
  saveData?: boolean;
} {
  if (typeof navigator === "undefined") return { deviceTier: "tier2" };
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { effectiveType?: string; saveData?: boolean };
  };
  const mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : null;
  const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : null;
  const effectiveType = nav.connection?.effectiveType;
  const saveData = Boolean(nav.connection?.saveData);

  let deviceTier: "tier1" | "tier2" | "tier3" = "tier2";
  if ((mem !== null && mem <= 4) || (cores !== null && cores <= 4) || effectiveType === "2g" || effectiveType === "slow-2g" || effectiveType === "3g" || saveData) {
    deviceTier = "tier3";
  } else if ((mem === null || mem >= 8) && (cores === null || cores >= 8)) {
    deviceTier = "tier1";
  }

  return {
    deviceTier,
    ...(effectiveType ? { effectiveType } : {}),
    ...(saveData ? { saveData } : {}),
  };
}

/**
 * Reports Web Vitals and LKDV experience timings through the existing
 * authenticated telemetry endpoint. Reporting never blocks rendering.
 *
 * La télémétrie est RÉSERVÉE aux sessions authentifiées : un visiteur anonyme
 * ne déclenche aucune requête (plus de 401 en console, audit Lighthouse).
 */
export default function WebVitalsReporter() {
  const buffer = useRef<VitalEvent[]>([]);
  const tracker = useRef(createNavigationTracker());
  const bootRecorded = useRef(false);
  const pathname = usePathname();
  const hasSession = useRef<boolean | null>(null);

  const flush = useCallback(async () => {
    if (buffer.current.length === 0) return;

    if (hasSession.current === null) {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        hasSession.current = Boolean(session);
      } catch {
        hasSession.current = false;
      }
    }
    if (!hasSession.current) {
      buffer.current = [];
      return;
    }

    const batch = buffer.current.slice(0, 20);
    buffer.current = buffer.current.slice(20);
    fetch("/api/telemetry/hub", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "idempotency-key": newId(),
      },
      body: JSON.stringify({ events: batch }),
      keepalive: true,
    }).catch(() => {
      // Telemetry must never block the UI.
    });
  }, []);

  const enqueue = useCallback((event: VitalEvent) => {
    buffer.current = [...buffer.current, event];
    if (buffer.current.length >= 20) flush();
  }, [flush]);

  const recordExperience = useCallback((name: string, value: number, route: string) => {
    if (!Number.isFinite(value) || value < 0) return;
    enqueue({
      event: "experience_metric",
      payload: {
        name,
        value: Math.round(value),
        route,
        viewport: String(window.innerWidth) + "x" + String(window.innerHeight),
        ...getDeviceTelemetryHints(),
      },
    });
  }, [enqueue]);

  useEffect(() => {
    const interval = window.setInterval(flush, 10_000);
    window.addEventListener("pagehide", flush);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  useEffect(() => {
    const navTarget = (event: PointerEvent | MouseEvent): string | null => {
      if (event.button !== 0) return null;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
      const element = event.target instanceof Element ? event.target : null;
      const link = element?.closest<HTMLAnchorElement>('nav[aria-label="Navigation principale"] a[href]');
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return null;
      const target = new URL(link.href, window.location.href);
      return target.origin === window.location.origin ? target.pathname : null;
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = navTarget(event);
      if (target) tracker.current.start(target, window.location.pathname, performance.now());
    };
    const onClick = (event: MouseEvent) => {
      const target = navTarget(event);
      if (!target) return;
      if (event.detail === 0) {
        tracker.current.start(target, window.location.pathname, performance.now());
      }
      tracker.current.commit(target);
    };
    const onCanceled = () => tracker.current.cancel();

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("click", onClick, true);
    window.addEventListener("lkdv:navigation-cancel", onCanceled);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("lkdv:navigation-cancel", onCanceled);
    };
  }, []);

  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const navigation = tracker.current.finish(pathname, performance.now());
        if (navigation) recordExperience(navigation.name, navigation.value, navigation.route);
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, recordExperience]);

  useEffect(() => {
    if (bootRecorded.current) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (bootRecorded.current) return;
        bootRecorded.current = true;
        const now = performance.now();
        // Browser time origin begins at document navigation, after native process startup.
        recordExperience("LKDV_WEB_SHELL", now, window.location.pathname);
        const jsStart = performance.getEntriesByName("lkdv:js-start", "mark").at(-1);
        if (jsStart) {
          recordExperience("LKDV_JS_SHELL", now - jsStart.startTime, window.location.pathname);
        }
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [recordExperience]);

  // Repères de la carte Explorer (MapStage pose `map:first-paint` et `map:interactive`).
  // Valeur = ms depuis le début de la navigation du document, donc seulement pour la
  // page chargée à froid : une arrivée par navigation client ne serait pas comparable
  // (LKDV_NAVIGATION la couvre). Une seule mesure par nom et par chargement.
  const hardLoadPath = useRef<string | null>(null);
  const mapRecorded = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (typeof PerformanceObserver === "undefined") return;
    if (hardLoadPath.current === null) hardLoadPath.current = window.location.pathname;
    const metricNames: Record<string, string> = {
      "map:first-paint": "MAP_FIRST_PAINT",
      "map:interactive": "MAP_INTERACTIVE",
    };
    let observer: PerformanceObserver | null = null;
    try {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const name = metricNames[entry.name];
          if (!name || mapRecorded.current.has(name)) continue;
          const route = (entry as PerformanceMark).detail?.route;
          if (typeof route !== "string" || route !== hardLoadPath.current) continue;
          mapRecorded.current.add(name);
          recordExperience(name, entry.startTime, route);
        }
      });
      // `buffered` : les repères posés avant l'hydratation de ce composant sont relus.
      observer.observe({ type: "mark", buffered: true });
    } catch {
      // Type d'entrée non pris en charge : aucune mesure de carte, rien d'autre ne change.
    }
    return () => observer?.disconnect();
  }, [recordExperience]);

  const reportVital = useCallback<Parameters<typeof useReportWebVitals>[0]>((metric) => {
    enqueue({
      event: "web_vitals",
      payload: {
        name: metric.name,
        value: Math.round(metric.name === "CLS" ? metric.value * 1000 : metric.value),
        rating: metric.rating,
        route: window.location.pathname,
        viewport: String(window.innerWidth) + "x" + String(window.innerHeight),
        ...getDeviceTelemetryHints(),
      },
    });
  }, [enqueue]);

  useReportWebVitals(reportVital);
  return null;
}
