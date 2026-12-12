import { NextResponse } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { PERMISSIONS, hasPermission } from '@/lib/permissions';
import { requireApiAuth } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

const ALLOWED_MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
};

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request) {
  try {
    const { session, errorResponse } = await requireApiAuth(request);
    if (errorResponse) {
      return errorResponse;
    }

    const canUpload =
      hasPermission(session.user, PERMISSIONS.MANAGE_PRODUCTS) ||
      hasPermission(session.user, PERMISSIONS.MANAGE_CATEGORIES);

    if (!canUpload) {
      return NextResponse.json(
        { error: 'Forbidden: catalog management permission required' },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file.arrayBuffer !== 'function') {
      return NextResponse.json(
        { error: 'An image file is required under field "file"' },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: 'Unsupported image format. Allowed: JPG, PNG, WEBP, GIF, SVG' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: 'Image file size must not exceed 5 MB' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const baseName = String(file.name || 'product')
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 40)
      .toLowerCase();

    const uniqueName = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}-${baseName || 'photo'}${ext}`;

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(path.join(uploadsDir, uniqueName), buffer);

    return NextResponse.json(
      {
        url: `/uploads/${uniqueName}`,
        filename: uniqueName,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error uploading product photo:', error);
    return NextResponse.json(
      { error: 'Failed to upload product photo' },
      { status: 500 }
    );
  }
}
