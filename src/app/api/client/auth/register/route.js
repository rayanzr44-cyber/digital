import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { signClientToken } from '@/lib/jwt';
import {
  attachClientAuthCookies,
  PUBLIC_CLIENT_SELECT,
} from '@/lib/clientAuth';

const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,30}$/;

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

    if (!USERNAME_REGEX.test(rawUsername)) {
      return NextResponse.json(
        {
          error:
            'Username must be 3–30 characters using letters, numbers, dots, hyphens, or underscores',
        },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long' },
        { status: 400 }
      );
    }

    const existing = await prisma.client.findFirst({
      where: {
        username: {
          equals: rawUsername,
          mode: 'insensitive',
        },
      },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'This username is already taken' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const createdClient = await prisma.client.create({
      data: {
        username: rawUsername,
        passwordHash,
        visitCount: 1,
        lastVisitAt: new Date(),
      },
      select: PUBLIC_CLIENT_SELECT,
    });

    const { token, expiresIn } = signClientToken(createdClient);
    const response = NextResponse.json(
      { client: createdClient },
      { status: 201 }
    );
    return attachClientAuthCookies(response, token, expiresIn, createdClient.id);
  } catch (error) {
    if (error?.code === 'P2002') {
      return NextResponse.json(
        { error: 'This username is already taken' },
        { status: 409 }
      );
    }
    console.error('Error registering client:', error);
    return NextResponse.json(
      { error: 'Registration failed' },
      { status: 500 }
    );
  }
}
