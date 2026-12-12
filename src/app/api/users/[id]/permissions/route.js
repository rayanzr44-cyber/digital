import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireStaffRole } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  canHandleMessages: true,
  createdAt: true,
  updatedAt: true,
};

export async function PATCH(request, { params }) {
  try {
    const { errorResponse } = await requireStaffRole('OWNER', request);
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

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body' },
        { status: 400 }
      );
    }

    if (typeof body?.canHandleMessages !== 'boolean') {
      return NextResponse.json(
        { error: 'canHandleMessages must be a boolean value' },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    if (targetUser.role === 'OWNER') {
      return NextResponse.json(
        { error: 'Store Owner always has full Messages Access' },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        canHandleMessages: body.canHandleMessages,
      },
      select: USER_SELECT,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating user permissions:', error);
    return NextResponse.json(
      { error: 'Failed to update user permissions' },
      { status: 500 }
    );
  }
}
