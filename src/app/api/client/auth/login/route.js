import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { signClientToken } from '@/lib/jwt';
import {
  attachClientAuthCookies,
  PUBLIC_CLIENT_SELECT,
} from '@/lib/clientAuth';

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

    const rawUsername = typeof body?.username === 'string' ? body.username.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!rawUsername || !password) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }

    const clientRecord = await prisma.client.findFirst({
      where: {
        username: {
          equals: rawUsername,
          mode: 'insensitive',
        },
      },
    });

    if (!clientRecord) {
      return NextResponse.json(
        { error: 'Invalid username or password' },
        { status: 401 }
      );
    }

    const validPassword = await bcrypt.compare(password, clientRecord.passwordHash);
    if (!validPassword) {
      return NextResponse.json(
        { error: 'Invalid username or password' },
        { status: 401 }
      );
    }

    // Increment visitCount and update lastVisitAt on login
    const updatedClient = await prisma.client.update({
      where: { id: clientRecord.id },
      data: {
        visitCount: { increment: 1 },
        lastVisitAt: new Date(),
      },
      select: PUBLIC_CLIENT_SELECT,
    });

    const { token, expiresIn } = signClientToken(updatedClient);
    const response = NextResponse.json({ client: updatedClient });
    return attachClientAuthCookies(response, token, expiresIn, updatedClient.id);
  } catch (error) {
    console.error('Error logging in client:', error);
    return NextResponse.json(
      { error: 'Sign in failed' },
      { status: 500 }
    );
  }
}
