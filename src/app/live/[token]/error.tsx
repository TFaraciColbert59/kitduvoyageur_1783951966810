'use client';

import React from 'react';
import RouteErrorView from '@/components/shell/RouteErrorView';

export default function LiveError({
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
      title="Ce suivi en direct n’a pas pu être chargé."
      description="Le lien partagé est peut-être temporairement indisponible. Réessayez ou revenez à l’accueil."
      backHref="/"
      backLabel="Retour à l’accueil"
    />
  );
}
