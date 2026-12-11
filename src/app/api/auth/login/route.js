import { NextResponse } from 'next/server';
import { authenticateUserCredentials } from '@/lib/auth';
import { getRolePermissionsFromDb } from '@/lib/rolePermissionsStore';
import { signApiToken } from '@/lib/jwt';

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body' },
        { status: 400 }
      );
    }

    const { email, password } = body || {};
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const user = await authenticateUserCredentials(email, password);
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const permissions = await getRolePermissionsFromDb(user.role);
    const { token, expiresIn, expiresAt } = signApiToken(user);

    const response = NextResponse.json({
      token,
      tokenType: 'Bearer',
      expiresIn,
      expiresAt,
      user: {
        ...user,
        permissions,
      },
    });

    response.cookies.set('api_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: expiresIn,
    });

    return response;
  } catch (error) {
    console.error('Error during login:', error);
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    );
  }
}
