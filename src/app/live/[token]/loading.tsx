import React from 'react';
import RouteSkeletonShell from '@/components/shell/RouteSkeletonShell';

export default function LiveLoading() {
  return <RouteSkeletonShell label="Chargement du suivi en direct…" variant="live" />;
}
