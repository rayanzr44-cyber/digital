import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PERMISSIONS } from '@/lib/permissions';
import { requireApiPermission } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

const OPTIONAL_STRING_FIELDS = [
  'nameAr',
  'nameFr',
  'descriptionEn',
  'descriptionAr',
  'descriptionFr',
  'image',
];

export async function GET(request, { params }) {
  try {
    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'Category ID is required' },
        { status: 400 }
      );
    }

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        products: {
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(category);
  } catch (error) {
    console.error('Error fetching category:', error);
    return NextResponse.json(
      { error: 'Failed to fetch category' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_CATEGORIES,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'Category ID is required' },
        { status: 400 }
      );
    }

    const existing = await prisma.category.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Category not found' },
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

    const updateData = {};

    if (body?.nameEn !== undefined) {
      if (typeof body.nameEn !== 'string' || !body.nameEn.trim()) {
        return NextResponse.json(
          { error: 'English category name (nameEn) cannot be empty' },
          { status: 400 }
        );
      }
      updateData.nameEn = body.nameEn.trim();
    }

    for (const field of OPTIONAL_STRING_FIELDS) {
      if (body?.[field] !== undefined) {
        if (typeof body[field] !== 'string' && body[field] !== null) {
          return NextResponse.json(
            { error: `Invalid value for ${field}` },
            { status: 400 }
          );
        }
        updateData[field] =
          typeof body[field] === 'string' ? body[field].trim() : '';
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields provided for update' },
        { status: 400 }
      );
    }

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: updateData,
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    return NextResponse.json(updatedCategory);
  } catch (error) {
    console.error('Error updating category:', error);
    if (error?.code === 'P2025') {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to update category' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_CATEGORIES,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'Category ID is required' },
        { status: 400 }
      );
    }

    const existing = await prisma.category.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    await prisma.category.delete({
      where: { id },
    });

    return NextResponse.json({
      message: 'Category deleted successfully',
      id,
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    if (error?.code === 'P2025') {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }
    if (error?.code === 'P2003') {
      return NextResponse.json(
        {
          error:
            'Cannot delete category with products referenced by existing orders',
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to delete category' },
      { status: 500 }
    );
  }
}
