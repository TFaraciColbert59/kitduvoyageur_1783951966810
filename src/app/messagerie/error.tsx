'use client';

import React from 'react';
import RouteErrorView from '@/components/shell/RouteErrorView';

export default function MessagerieError({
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
      title="La messagerie n’a pas pu être chargée."
      description="La connexion aux discussions a été interrompue. Réessayez, ou revenez à l’accueil."
      backHref="/communaute"
      backLabel="Retour à la communauté"
    />
  );
}
