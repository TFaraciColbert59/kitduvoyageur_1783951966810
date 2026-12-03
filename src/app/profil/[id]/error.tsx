'use client';

import React from 'react';
import RouteErrorView from '@/components/shell/RouteErrorView';

export default function ProfilError({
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
      title="Ce profil n’a pas pu être chargé."
      description="La lecture a échoué. Réessayez, ou revenez à la communauté."
      backHref="/communaute"
      backLabel="Retour à la communauté"
    />
  );
}
