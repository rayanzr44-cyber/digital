import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { hasPermission, PERMISSIONS } from '@/lib/permissions';
import {
  getAuthenticatedSession,
  requireApiPermission,
} from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

const PUBLIC_KEYS = new Set(['store_name', 'currency']);

export async function GET(request) {
  try {
    const session = await getAuthenticatedSession(request);
    const settings = await prisma.setting.findMany({
      orderBy: {
        key: 'asc',
      },
    });

    const isAdminWithSettingsAccess =
      session?.user &&
      (hasPermission(session.user, PERMISSIONS.VIEW_SETTINGS) ||
        hasPermission(session.user, PERMISSIONS.MANAGE_SETTINGS) ||
        hasPermission(session.user, PERMISSIONS.VIEW_ORDERS));

    if (isAdminWithSettingsAccess) {
      return NextResponse.json(settings);
    }

    const whatsappSetting = settings.find((s) => s.key === 'whatsapp_number');
    const whatsappConfigured = Boolean(
      whatsappSetting?.value && whatsappSetting.value.replace(/\D/g, '')
    );

    const publicSettings = settings
      .filter((s) => PUBLIC_KEYS.has(s.key))
      .concat([{ key: 'whatsapp_configured', value: String(whatsappConfigured) }]);

    return NextResponse.json(publicSettings);
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_SETTINGS,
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

    let entries = [];
    if (Array.isArray(body?.settings)) {
      entries = body.settings;
    } else if (body && typeof body === 'object' && !Array.isArray(body)) {
      entries = Object.entries(body)
        .filter(([key]) => key !== 'settings')
        .map(([key, value]) => ({ key, value }));
    }

    if (entries.length === 0) {
      return NextResponse.json(
        {
          error:
            'Provide either { "settings": [{ "key": "...", "value": "..." }] } or a key-value JSON object',
        },
        { status: 400 }
      );
    }

    for (const item of entries) {
      if (!item?.key || typeof item.key !== 'string' || !item.key.trim()) {
        return NextResponse.json(
          { error: 'Each setting must have a valid key' },
          { status: 400 }
        );
      }
      if (item.key.trim() === 'whatsapp_recipients') {
        return NextResponse.json(
          { error: 'Use PUT /api/settings/whatsapp to manage WhatsApp numbers' },
          { status: 400 }
        );
      }
    }

    await prisma.$transaction(
      entries.map((item) => {
        const key = item.key.trim();
        const value =
          item.value !== undefined && item.value !== null
            ? String(item.value).trim()
            : '';

        return prisma.setting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        });
      })
    );

    const updatedSettings = await prisma.setting.findMany({
      orderBy: {
        key: 'asc',
      },
    });

    return NextResponse.json(updatedSettings);
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
