'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { MobileCompteV2 } from '@/components/compte/MobileCompteV2';
import GuestAuthCard from '@/components/shell/GuestAuthCard';
import RouteSkeletonShell from '@/components/shell/RouteSkeletonShell';

function CompteContent() {
  const { user, loading: authLoading, signOut } = useAuth();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<string | undefined>(undefined);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  if (authLoading && !user) {
    return <RouteSkeletonShell label="Chargement du compte…" variant="card-map" />;
  }

  if (!authLoading && !user) {
    return (
      <section aria-label="Compte" className="min-h-screen w-full bg-[color:var(--bg-body)]">
        <GuestAuthCard
          title="Connectez-vous à votre compte"
          description="Retrouvez votre profil voyageur, vos carnets, vos sorties et vos réglages en vous connectant."
          nextPath="/compte"
          secondaryHref="/communaute"
          secondaryLabel="Explorer la communauté"
        />
      </section>
    );
  }

  return (
    <section aria-label="Compte" className="min-h-screen w-full bg-[color:var(--bg-body)]">
      {/* MobileCompteV2 délègue directement à CompteLiquidGlassV8 et conserve
          le sentinel P5 sans monter un second CompteLiquidGlassV8 caché. */}
      <MobileCompteV2
        user={user}
        activeDesktopTab={activeTab}
        onSelectDesktopTab={setActiveTab}
        onSignOut={signOut}
      />
    </section>
  );
}

export default function ComptePage() {
  return (
    <Suspense fallback={<RouteSkeletonShell label="Chargement du compte…" variant="card-map" />}>
      <CompteContent />
    </Suspense>
  );
}
