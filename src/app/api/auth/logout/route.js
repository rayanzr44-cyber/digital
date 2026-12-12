import { NextResponse } from 'next/server';
import { clearAllAuthCookies } from '@/lib/clientAuth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const response = NextResponse.json(
    { message: 'Logged out successfully' },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
  return clearAllAuthCookies(response, request);
}
