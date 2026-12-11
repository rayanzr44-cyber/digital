import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PERMISSIONS } from '@/lib/permissions';
import { requireApiPermission } from '@/lib/apiAuth';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categoryId')?.trim();
    const search = searchParams.get('search')?.trim();

    const where = {};

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (search) {
      where.OR = [
        { nameEn: { contains: search } },
        { nameAr: { contains: search } },
        { nameFr: { contains: search } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_PRODUCTS,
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
      nameAr = '',
      nameFr = '',
      descriptionEn = '',
      descriptionAr = '',
      descriptionFr = '',
      price,
      quantity = 0,
      image = '',
      categoryId,
    } = body || {};

    if (!nameEn || typeof nameEn !== 'string' || !nameEn.trim()) {
      return NextResponse.json(
        { error: 'Product English name (nameEn) is required' },
        { status: 400 }
      );
    }

    if (!categoryId || typeof categoryId !== 'string' || !categoryId.trim()) {
      return NextResponse.json(
        { error: 'Category ID (categoryId) is required' },
        { status: 400 }
      );
    }

    const parsedPrice = parseFloat(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return NextResponse.json(
        { error: 'Price must be a valid non-negative number' },
        { status: 400 }
      );
    }

    const parsedQuantity = parseInt(quantity, 10);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
      return NextResponse.json(
        { error: 'Quantity must be a valid non-negative integer' },
        { status: 400 }
      );
    }

    const existingCategory = await prisma.category.findUnique({
      where: { id: categoryId.trim() },
    });

    if (!existingCategory) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    const product = await prisma.product.create({
      data: {
        nameEn: nameEn.trim(),
        nameAr: typeof nameAr === 'string' ? nameAr.trim() : '',
        nameFr: typeof nameFr === 'string' ? nameFr.trim() : '',
        descriptionEn: typeof descriptionEn === 'string' ? descriptionEn.trim() : '',
        descriptionAr: typeof descriptionAr === 'string' ? descriptionAr.trim() : '',
        descriptionFr: typeof descriptionFr === 'string' ? descriptionFr.trim() : '',
        price: parsedPrice,
        quantity: parsedQuantity,
        image: typeof image === 'string' ? image.trim() : '',
        categoryId: existingCategory.id,
      },
      include: {
        category: true,
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
}
