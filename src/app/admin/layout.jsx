import React from 'react';
import { notFound } from 'next/navigation';
import { getAuthenticatedSession } from '@/lib/apiAuth';
import { isStaffAccount } from '@/lib/authConstants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AdminLayout({ children }) {
  const session = await getAuthenticatedSession();

  // Authoritative Server Component RBAC check:
  // Only authenticated STAFF accounts (OWNER, CO_OWNER, CATALOG_MANAGER, EMPLOYEE) may render /admin/*
  if (
    !session?.user ||
    session.accountType !== 'STAFF' ||
    !isStaffAccount(session.user)
  ) {
    notFound();
  }

  return <>{children}</>;
}
