import { NextResponse } from 'next/server';
import { PERMISSIONS } from '@/lib/permissions';
import { requireApiPermission } from '@/lib/apiAuth';
import {
  getSavedWhatsAppRecipients,
  saveWhatsAppRecipients,
  validateRecipientList,
  MAX_RECIPIENTS,
} from '@/lib/whatsappRecipients';
import { getGreenApiConfig } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

function buildPayload(recipients) {
  const greenApi = getGreenApiConfig();
  return {
    recipients,
    maxRecipients: MAX_RECIPIENTS,
    apiConfigured: greenApi.configured,
    apiProblems: greenApi.problems,
  };
}

export async function GET(request) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.VIEW_SETTINGS,
      request
    );
    if (errorResponse) return errorResponse;

    const recipients = await getSavedWhatsAppRecipients();
    return NextResponse.json(buildPayload(recipients), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Error loading WhatsApp recipients:', error);
    return NextResponse.json(
      { error: 'Failed to load WhatsApp numbers' },
      { status: 500 }
    );
  }
}

/**
 * Replaces the full vendor WhatsApp recipient list.
 * Body: { recipients: [{ id?, label?, phone }] }
 */
export async function PUT(request) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_SETTINGS,
      request
    );
    if (errorResponse) return errorResponse;

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body' },
        { status: 400 }
      );
    }

    const { recipients, errors } = validateRecipientList(body?.recipients);
    if (errors.length > 0) {
      return NextResponse.json({ error: errors[0], errors }, { status: 400 });
    }

    const saved = await saveWhatsAppRecipients(recipients);
    return NextResponse.json(buildPayload(saved), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Error saving WhatsApp recipients:', error);
    return NextResponse.json(
      { error: 'Failed to save WhatsApp numbers' },
      { status: 500 }
    );
  }
}
