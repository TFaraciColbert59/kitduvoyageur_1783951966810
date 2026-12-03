'use client';

import React, { Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import ClubLiquidGlassV8 from '@/components/clubs/ClubLiquidGlassV8';
import { CortexSurfaceRibbon } from '@/brains/proposals/CortexSurfaceRibbon';
import ClubLoading from './loading';

function ClubDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const rawId = params?.id;
  const clubId = Array.isArray(rawId) ? rawId[0] : rawId || 'cl1';
  const initialTab = searchParams.get('tab') || undefined;

  return (
    <div className="min-h-screen w-full bg-[color:var(--bg-body)]">
      <div className="mx-auto max-w-[760px] px-3 pt-2">
        <CortexSurfaceRibbon
          trigger="feed_rank"
          surface="club"
          targetEntityType="club"
          targetEntityId={clubId}
          context={{
            upcomingRegion: 'Massif actif',
            buddyCandidates: [],
            feedCandidates: [],
          }}
        />
      </div>
      <ClubLiquidGlassV8 clubId={clubId} initialTab={initialTab} />
    </div>
  );
}

export default function ClubDetailPage() {
  return (
    <Suspense fallback={<ClubLoading />}>
      <ClubDetailContent />
    </Suspense>
  );
}
