import React from 'react';
import { notFound } from 'next/navigation';
import { getAuthenticatedSession } from '@/lib/apiAuth';
import AdminPanelShell from '@/components/admin/AdminPanelShell';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Dashboard — Star Services',
};

export default async function AdminPage() {
  const session = await getAuthenticatedSession();

  // Strictly hide /admin from unauthenticated visitors and CLIENT accounts (404 Not Found)
  if (!session?.user || session.accountType !== 'STAFF') {
    notFound();
  }

  return <AdminPanelShell initialUser={session.user} />;
}
