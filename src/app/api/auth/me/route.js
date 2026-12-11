import { NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/apiAuth';

export async function GET(request) {
  const { session, errorResponse } = await requireApiAuth(request);
  if (errorResponse) {
    return errorResponse;
  }

  return NextResponse.json({
    user: session.user,
  });
}
