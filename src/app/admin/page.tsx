import React, { Suspense } from 'react';
import { AdminCommandCockpit } from '@/features/admin/AdminCommandCockpit';

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <AdminCommandCockpit />
    </Suspense>
  );
}
