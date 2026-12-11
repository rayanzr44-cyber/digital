import { NextResponse } from 'next/server';
import { clearClientAuthCookies } from '@/lib/clientAuth';

export async function POST() {
  const response = NextResponse.json({ message: 'Signed out' });
  return clearClientAuthCookies(response);
}
