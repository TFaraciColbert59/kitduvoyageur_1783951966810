'use client';

import React from 'react';
import RouteErrorView from '@/components/shell/RouteErrorView';

export default function ClubError({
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
      title="Ce club n’a pas pu être chargé."
      description="La lecture a échoué. Réessayez, ou revenez à la liste des clubs."
      backHref="/communaute?tab=clubs"
      backLabel="Voir les clubs"
    />
  );
}
