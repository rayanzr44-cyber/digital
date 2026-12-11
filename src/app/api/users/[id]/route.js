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

const ALLOWED_ASSIGNABLE_ROLES = ASSIGNABLE_ROLES;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET(request, { params }) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_USERS,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: USER_SELECT,
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_USERS,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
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

    const { name, email, password, role } = body || {};
    const updateData = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return NextResponse.json(
          { error: 'Name cannot be empty' },
          { status: 400 }
        );
      }
      updateData.name = name.trim();
    }

    if (email !== undefined) {
      if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
        return NextResponse.json(
          { error: 'A valid email address is required' },
          { status: 400 }
        );
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail !== existingUser.email.toLowerCase()) {
        const emailOwner = await prisma.user.findUnique({
          where: { email: normalizedEmail },
          select: { id: true },
        });

        if (emailOwner && emailOwner.id !== id) {
          return NextResponse.json(
            { error: 'A user with this email already exists' },
            { status: 409 }
          );
        }
      }

      updateData.email = normalizedEmail;
    }

    if (role !== undefined) {
      if (existingUser.role === 'OWNER') {
        if (role !== 'OWNER') {
          return NextResponse.json(
            { error: 'Cannot modify the OWNER user role' },
            { status: 403 }
          );
        }
      } else {
        if (role === 'OWNER') {
          return NextResponse.json(
            { error: 'Cannot assign OWNER role to a user' },
            { status: 403 }
          );
        }
        if (!ALLOWED_ASSIGNABLE_ROLES.includes(role)) {
          return NextResponse.json(
            {
              error: `Invalid role. Allowed roles are ${ALLOWED_ASSIGNABLE_ROLES.join(', ')}`,
            },
            { status: 400 }
          );
        }
        updateData.role = role;
      }
    }

    if (password !== undefined && password !== null && password !== '') {
      if (typeof password !== 'string' || password.length < 6) {
        return NextResponse.json(
          { error: 'Password must be at least 6 characters long' },
          { status: 400 }
        );
      }
      updateData.password = await bcrypt.hash(password, 10);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields provided for update' },
        { status: 400 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      select: USER_SELECT,
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error('Error updating user:', error);
    if (error?.code === 'P2002') {
      return NextResponse.json(
        { error: 'A user with this email already exists' },
        { status: 409 }
      );
    }
    if (error?.code === 'P2025') {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_USERS,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    if (existingUser.role === 'OWNER') {
      return NextResponse.json(
        { error: 'Cannot delete user with OWNER role' },
        { status: 403 }
      );
    }

    await prisma.user.delete({
      where: { id },
    });

    return NextResponse.json({
      message: 'User deleted successfully',
      id,
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    if (error?.code === 'P2025') {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to delete user' },
      { status: 500 }
    );
  }
}
