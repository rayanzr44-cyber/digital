import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { PERMISSIONS, ASSIGNABLE_ROLES } from '@/lib/permissions';
import { requireApiPermission } from '@/lib/apiAuth';

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  canHandleMessages: true,
  createdAt: true,
  updatedAt: true,
};

const ALLOWED_CREATE_ROLES = ASSIGNABLE_ROLES;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET(request) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_USERS,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    const users = await prisma.user.findMany({
      select: USER_SELECT,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const { session, errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_USERS,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body' },
        { status: 400 }
      );
    }

    const { name, email, password, role, canHandleMessages = false } = body || {};

    if (typeof name !== 'string' || !name.trim()) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      );
    }

    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return NextResponse.json(
        { error: 'A valid email address is required' },
        { status: 400 }
      );
    }

    if (typeof password !== 'string' || password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long' },
        { status: 400 }
      );
    }

    if (!ALLOWED_CREATE_ROLES.includes(role)) {
      return NextResponse.json(
        {
          error: `Invalid role. Allowed roles are ${ALLOWED_CREATE_ROLES.join(', ')}`,
        },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'A user with this email already exists' },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role,
        canHandleMessages:
          session.user.role === 'OWNER' ? Boolean(canHandleMessages) : false,
      },
      select: USER_SELECT,
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    if (error?.code === 'P2002') {
      return NextResponse.json(
        { error: 'A user with this email already exists' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    );
  }
}
