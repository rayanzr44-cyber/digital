import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PERMISSIONS } from '@/lib/permissions';
import { requireApiPermission } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try {
    const id = params?.id;

    if (!id) {
      return NextResponse.json(
        { error: 'Product ID is required' },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json(
      { error: 'Failed to fetch product' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_PRODUCTS,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'Product ID is required' },
        { status: 400 }
      );
    }

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Product not found' },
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
          { error: 'Product English name (nameEn) cannot be empty' },
          { status: 400 }
        );
      }
      updateData.nameEn = body.nameEn.trim();
    }

    const optionalStringFields = [
      'nameAr',
      'nameFr',
      'descriptionEn',
      'descriptionAr',
      'descriptionFr',
      'image',
    ];
    for (const field of optionalStringFields) {
      if (body?.[field] !== undefined) {
        updateData[field] =
          typeof body[field] === 'string' ? body[field].trim() : '';
      }
    }

    let effectivePrice = existingProduct.price;
    if (body?.price !== undefined) {
      const parsedPrice = parseFloat(body.price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return NextResponse.json(
          { error: 'Price must be a valid non-negative number' },
          { status: 400 }
        );
      }
      effectivePrice = Math.round(parsedPrice * 100) / 100;
      updateData.price = effectivePrice;
    }

    if (body?.originalPrice !== undefined || body?.discountPercent !== undefined) {
      const rawOrig = body?.originalPrice;
      const rawPct = body?.discountPercent;

      if (rawOrig === null || rawOrig === '' || Number(rawPct) === 0) {
        updateData.originalPrice = null;
        updateData.discountPercent = 0;
      } else {
        const parsedOrig = parseFloat(rawOrig);
        if (Number.isFinite(parsedOrig) && parsedOrig > effectivePrice) {
          const roundedOrig = Math.round(parsedOrig * 100) / 100;
          const computedPct = Math.round(
            ((roundedOrig - effectivePrice) / roundedOrig) * 100
          );
          const parsedPct = parseInt(rawPct, 10);
          updateData.originalPrice = roundedOrig;
          updateData.discountPercent =
            Number.isInteger(parsedPct) && parsedPct > 0 && parsedPct < 100
              ? parsedPct
              : Math.max(1, Math.min(99, computedPct));
        } else {
          updateData.originalPrice = null;
          updateData.discountPercent = 0;
        }
      }
    }

    if (body?.isActive !== undefined) {
      updateData.isActive = Boolean(body.isActive);
    }

    if (body?.isFeatured !== undefined) {
      updateData.isFeatured = Boolean(body.isFeatured);
    }

    if (body?.quantity !== undefined) {
      const parsedQuantity = parseInt(body.quantity, 10);
      if (!Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
        return NextResponse.json(
          { error: 'Quantity must be a valid non-negative integer' },
          { status: 400 }
        );
      }
      updateData.quantity = parsedQuantity;
    }

    if (body?.categoryId !== undefined) {
      if (typeof body.categoryId !== 'string' || !body.categoryId.trim()) {
        return NextResponse.json(
          { error: 'Category ID (categoryId) cannot be empty' },
          { status: 400 }
        );
      }
      const category = await prisma.category.findUnique({
        where: { id: body.categoryId.trim() },
      });
      if (!category) {
        return NextResponse.json(
          { error: 'Category not found' },
          { status: 404 }
        );
      }
      updateData.categoryId = category.id;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields provided for update' },
        { status: 400 }
      );
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
      },
    });

    return NextResponse.json(updatedProduct);
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json(
      { error: 'Failed to update product' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_PRODUCTS,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'Product ID is required' },
        { status: 400 }
      );
    }

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Product deleted successfully', id });
  } catch (error) {
    console.error('Error deleting product:', error);
    if (error?.code === 'P2003') {
      return NextResponse.json(
        {
          error:
            'Cannot delete product because it is referenced by existing orders',
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to delete product' },
      { status: 500 }
    );
  }
}
