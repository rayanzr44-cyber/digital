import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { getRolePermissionsFromDb } from '@/lib/rolePermissionsStore';
import { signApiToken, signClientToken } from '@/lib/jwt';
import {
  attachUnifiedSessionCookie,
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

    const rawIdentifier =
      typeof body?.identifier === 'string'
        ? body.identifier.trim()
        : typeof body?.username === 'string'
          ? body.username.trim()
          : typeof body?.email === 'string'
            ? body.email.trim()
            : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { error: 'Username / email and password are required' },
        { status: 400 }
      );
    }

    // 1. Check Staff / Admin `User` table first (case-insensitive email or username/name)
    const staffCandidates = await prisma.user.findMany({
      where: {
        OR: [
          { email: { equals: rawIdentifier, mode: 'insensitive' } },
          { name: { equals: rawIdentifier, mode: 'insensitive' } },
        ],
      },
    });

    for (const staffUser of staffCandidates) {
      const validStaffPass = await bcrypt.compare(password, staffUser.password);
      if (validStaffPass) {
        const permissions = await getRolePermissionsFromDb(staffUser.role);
        const canHandleMessages =
          staffUser.role === 'OWNER' || Boolean(staffUser.canHandleMessages);

        const safeStaff = {
          id: staffUser.id,
          name: staffUser.name,
          email: staffUser.email,
          role: staffUser.role,
          accountType: 'STAFF',
          canHandleMessages,
          permissions,
        };

        const { token, expiresIn, expiresAt } = signApiToken(safeStaff);

        const response = NextResponse.json({
          accountType: 'STAFF',
          role: safeStaff.role,
          canHandleMessages,
          redirectUrl: '/admin',
          expiresIn,
          expiresAt,
          user: safeStaff,
          client: null,
        });

        return attachUnifiedSessionCookie(response, token, expiresIn);
      }
    }

    // 2. Not matched as Staff -> check `Client` table (case-insensitive username)
    const clientRecord = await prisma.client.findFirst({
      where: {
        username: {
          equals: rawIdentifier,
          mode: 'insensitive',
        },
      },
    });

    if (clientRecord) {
      const validClientPass = await bcrypt.compare(
        password,
        clientRecord.passwordHash
      );
      if (validClientPass) {
        const updatedClient = await prisma.client.update({
          where: { id: clientRecord.id },
          data: {
            visitCount: { increment: 1 },
            lastVisitAt: new Date(),
          },
          select: PUBLIC_CLIENT_SELECT,
        });

        const safeClient = {
          ...updatedClient,
          accountType: 'CLIENT',
          role: 'CLIENT',
          canHandleMessages: false,
        };

        const { token, expiresIn, expiresAt } = signClientToken(safeClient);

        const response = NextResponse.json({
          accountType: 'CLIENT',
          role: 'CLIENT',
          canHandleMessages: false,
          redirectUrl: '/',
          expiresIn,
          expiresAt,
          client: safeClient,
          user: null,
        });

        return attachUnifiedSessionCookie(response, token, expiresIn, {
          clientId: safeClient.id,
        });
      }
    }

    return NextResponse.json(
      { error: 'Invalid username or password' },
      { status: 401 }
    );
  } catch (error) {
    console.error('Error during unified login:', error);
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    );
  }
}
