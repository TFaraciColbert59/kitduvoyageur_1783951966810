'use client';

import React from 'react';
import RouteErrorView from '@/components/shell/RouteErrorView';

export default function ApercuError({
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
      title="Cet aperçu n’a pas pu être chargé."
      description="La lecture de cet aperçu partagé a échoué. Réessayez ou revenez à l’accueil."
      backHref="/"
      backLabel="Retour à l’accueil"
    />
  );
}
