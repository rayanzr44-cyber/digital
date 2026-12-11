import React from 'react';
import { notFound } from 'next/navigation';
import { getAuthenticatedSession } from '@/lib/apiAuth';
import { isStaffAccount } from '@/lib/authConstants';
import AdminPanelShell from '@/components/admin/AdminPanelShell';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Dashboard — Star Services',
};

export default async function AdminPage() {
  const session = await getAuthenticatedSession();

  if (
    !session?.user ||
    session.accountType !== 'STAFF' ||
    !isStaffAccount(session.user)
  ) {
    notFound();
  }

  return <AdminPanelShell initialUser={session.user} />;
}
