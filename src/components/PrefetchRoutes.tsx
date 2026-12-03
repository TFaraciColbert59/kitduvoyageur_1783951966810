'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { evaluateCurrentPrefetchPolicy } from '@/lib/perf/networkPrefs';
import { getLikelyPrefetchRoute } from '@/lib/perf/prefetchCandidates';

/** Prefetch one likely destination after the current page has had time to paint. */
export default function PrefetchRoutes() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const route = getLikelyPrefetchRoute(pathname);
    if (!route || !evaluateCurrentPrefetchPolicy().allow) return;

    const runPrefetch = () => {
      if (!evaluateCurrentPrefetchPolicy().allow) return;
      router.prefetch(route);
    };

    if ('requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(runPrefetch, { timeout: 3_000 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timer = globalThis.setTimeout(runPrefetch, 1_500);
    return () => globalThis.clearTimeout(timer);
  }, [pathname, router]);

  return null;
}
