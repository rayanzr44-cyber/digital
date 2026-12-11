import prisma from './prisma';

export const RECIPIENTS_SETTING_KEY = 'whatsapp_recipients';
export const LEGACY_NUMBER_SETTING_KEY = 'whatsapp_number';
export const MAX_RECIPIENTS = 20;
const MAX_LABEL_LENGTH = 40;

/**
 * Normalizes any international phone format into +<digits>.
 * Strips spaces, dashes, dots, and parentheses; converts a leading 00 into +.
 * Returns '' when the result is not a plausible E.164 number (7-15 digits).
 */
export function normalizeWhatsAppNumber(rawPhone) {
  if (rawPhone === undefined || rawPhone === null) return '';
  let value = String(rawPhone).trim().replace(/[\s\-().]/g, '');
  if (value.startsWith('00')) value = `+${value.slice(2)}`;
  if (!value.startsWith('+')) value = `+${value}`;
  if (!/^\+[1-9]\d{6,14}$/.test(value)) return '';
  return value;
}

function sanitizeLabel(rawLabel) {
  if (typeof rawLabel !== 'string') return '';
  return rawLabel.trim().replace(/\s+/g, ' ').slice(0, MAX_LABEL_LENGTH);
}

function generateRecipientId() {
  return `wa_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Validates and normalizes a list of recipients.
 * Returns { recipients, errors } where errors lists rejected entries.
 */
export function validateRecipientList(rawList) {
  const errors = [];
  if (!Array.isArray(rawList)) {
    return { recipients: [], errors: ['Recipients must be an array'] };
  }

  const seen = new Set();
  const recipients = [];

  rawList.forEach((entry, index) => {
    const rawPhone = typeof entry === 'string' ? entry : entry?.phone;
    const phone = normalizeWhatsAppNumber(rawPhone);
    if (!phone) {
      errors.push(
        `Entry ${index + 1}: "${rawPhone ?? ''}" is not a valid international WhatsApp number`
      );
      return;
    }
    if (seen.has(phone)) {
      errors.push(`Entry ${index + 1}: ${phone} is already in the list`);
      return;
    }
    seen.add(phone);
    recipients.push({
      id:
        typeof entry?.id === 'string' && entry.id.trim()
          ? entry.id.trim().slice(0, 40)
          : generateRecipientId(),
      label: sanitizeLabel(entry?.label),
      phone,
    });
  });

  if (recipients.length > MAX_RECIPIENTS) {
    errors.push(`A maximum of ${MAX_RECIPIENTS} WhatsApp numbers is allowed`);
  }

  return { recipients: recipients.slice(0, MAX_RECIPIENTS), errors };
}

function parseStoredRecipients(rawValue) {
  if (!rawValue) return null;
  try {
    const parsed = JSON.parse(rawValue);
    return validateRecipientList(parsed).recipients;
  } catch {
    return null;
  }
}

/**
 * Loads saved vendor WhatsApp recipients from the database.
 * Falls back to the legacy single `whatsapp_number` setting when no list exists yet.
 */
export async function getSavedWhatsAppRecipients() {
  const settings = await prisma.setting.findMany({
    where: {
      key: { in: [RECIPIENTS_SETTING_KEY, LEGACY_NUMBER_SETTING_KEY] },
    },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  const stored = parseStoredRecipients(map[RECIPIENTS_SETTING_KEY]);
  if (stored) return stored;

  const legacyPhone = normalizeWhatsAppNumber(map[LEGACY_NUMBER_SETTING_KEY]);
  return legacyPhone
    ? [{ id: 'wa_legacy_primary', label: 'Owner', phone: legacyPhone }]
    : [];
}

/**
 * Persists the recipient list and mirrors the first number into the legacy
 * `whatsapp_number` key (used by the public `whatsapp_configured` flag).
 */
export async function saveWhatsAppRecipients(recipients) {
  const primary = recipients[0]?.phone || '';
  await prisma.$transaction([
    prisma.setting.upsert({
      where: { key: RECIPIENTS_SETTING_KEY },
      update: { value: JSON.stringify(recipients) },
      create: { key: RECIPIENTS_SETTING_KEY, value: JSON.stringify(recipients) },
    }),
    prisma.setting.upsert({
      where: { key: LEGACY_NUMBER_SETTING_KEY },
      update: { value: primary },
      create: { key: LEGACY_NUMBER_SETTING_KEY, value: primary },
    }),
  ]);
  return getSavedWhatsAppRecipients();
}

/**
 * Full dispatch recipient list: saved admin numbers plus any numbers in
 * VENDOR_WHATSAPP_NUMBER (comma or semicolon separated), de-duplicated.
 */
export async function resolveDispatchRecipients() {
  const saved = await getSavedWhatsAppRecipients();
  const envNumbers = String(process.env.VENDOR_WHATSAPP_NUMBER || '')
    .split(/[,;]/)
    .map((n) => normalizeWhatsAppNumber(n))
    .filter(Boolean);

  const seen = new Set(saved.map((r) => r.phone));
  const merged = [...saved];
  envNumbers.forEach((phone, i) => {
    if (!seen.has(phone)) {
      seen.add(phone);
      merged.push({ id: `wa_env_${i}`, label: 'Env Vendor', phone });
    }
  });
  return merged;
}
