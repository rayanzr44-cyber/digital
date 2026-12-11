import { NextResponse } from 'next/server';
import { clearAllAuthCookies } from '@/lib/clientAuth';

export async function POST() {
  const response = NextResponse.json({
    message: 'Logged out successfully',
  });
  return clearAllAuthCookies(response);
}
