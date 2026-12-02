'use client';

import React from 'react';
import RouteErrorView from '@/components/shell/RouteErrorView';

export default function SortieError({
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
      title="Cette sortie n’a pas pu être chargée."
      description="La lecture a échoué. Réessayez, ou revenez au fil des sorties."
      backHref="/communaute"
      backLabel="Retour à la communauté"
    />
  );
}
