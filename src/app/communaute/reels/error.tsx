'use client';

import React from 'react';
import RouteErrorView from '@/components/shell/RouteErrorView';

export default function ReelsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorView
      error={error}
      reset={reset}
      title="Les reels n’ont pas pu être chargés."
      description="La lecture vidéo a rencontré une erreur. Réessayez ou revenez au fil communauté."
      backHref="/communaute"
      backLabel="Retour à la communauté"
    />
  );
}
