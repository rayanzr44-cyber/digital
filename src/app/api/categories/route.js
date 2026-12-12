import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PERMISSIONS } from '@/lib/permissions';
import { requireApiPermission } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

function sanitizeOptionalString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_CATEGORIES,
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

    const {
      nameEn,
      nameAr,
      nameFr,
      descriptionEn,
      descriptionAr,
      descriptionFr,
      image,
    } = body || {};

    if (typeof nameEn !== 'string' || !nameEn.trim()) {
      return NextResponse.json(
        { error: 'English category name (nameEn) is required' },
        { status: 400 }
      );
    }

    const category = await prisma.category.create({
      data: {
        nameEn: nameEn.trim(),
        nameAr: sanitizeOptionalString(nameAr),
        nameFr: sanitizeOptionalString(nameFr),
        descriptionEn: sanitizeOptionalString(descriptionEn),
        descriptionAr: sanitizeOptionalString(descriptionAr),
        descriptionFr: sanitizeOptionalString(descriptionFr),
        image: sanitizeOptionalString(image),
      },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 }
    );
  }
}
