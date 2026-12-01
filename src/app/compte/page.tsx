'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { MobileCompteV2 } from '@/components/compte/MobileCompteV2';

function CompteContent() {
  const { user, signOut } = useAuth();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<string | undefined>(undefined);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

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
    <Suspense fallback={<div className="min-h-screen w-full bg-[color:var(--bg-body)]" />}>
      <CompteContent />
    </Suspense>
  );
}
