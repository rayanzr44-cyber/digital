import nodemailer from 'nodemailer';
import { normalizeLocale } from './i18n';

const VERIFICATION_EMAIL_COPY = {
  en: {
    subject: 'Verify your Star Services account',
    eyebrow: 'STAR SERVICES — EMAIL VERIFICATION',
    heading: 'Confirm your email address',
    greeting: (name) => `Hello ${name},`,
    body: 'Thank you for creating an account with Star Services. Click the button below to verify your email address and activate your account before logging in.',
    cta: 'Verify My Account',
    fallbackLabel: 'Or open this verification link directly in your browser:',
    footer:
      'If you did not create a Star Services account, you can safely ignore this email.',
  },
  fr: {
    subject: 'Vérifiez votre compte Star Services',
    eyebrow: 'STAR SERVICES — VÉRIFICATION DU COMPTE',
    heading: 'Confirmez votre adresse e-mail',
    greeting: (name) => `Bonjour ${name},`,
    body: 'Merci pour votre inscription sur Star Services. Cliquez sur le bouton ci-dessous pour vérifier votre adresse e-mail et activer votre compte avant de vous connecter.',
    cta: 'Vérifier mon compte',
    fallbackLabel: 'Ou ouvrez ce lien directement dans votre navigateur :',
    footer:
      'Si vous n’avez pas créé de compte Star Services, vous pouvez ignorer cet e-mail.',
  },
  ar: {
    subject: 'تأكيد حسابك في Star Services',
    eyebrow: 'STAR SERVICES — تفعيل الحساب',
    heading: 'تأكيد البريد الإلكتروني',
    greeting: (name) => `مرحباً ${name}،`,
    body: 'شكراً لإنشاء حسابك في متجر Star Services. اضغط على الزر أدناه لتأكيد بريدك الإلكتروني وتفعيل حسابك قبل تسجيل الدخول.',
    cta: 'تفعيل حسابي الآن',
    fallbackLabel: 'أو افتح رابط التفعيل مباشرة في المتصفح:',
    footer: 'إذا لم تقم بإنشاء حساب في Star Services، يمكنك تجاهل هذه الرسالة.',
  },
};

const NOTIFICATION_EMAIL_COPY = {
  en: {
    acceptedSubject: (shortId) =>
      `Order #${shortId} accepted — Live chat is now open`,
    messageSubject: (shortId) =>
      `New message on Order #${shortId} — Star Services`,
    eyebrow: 'STAR SERVICES — ORDER UPDATE',
    acceptedHeading: 'Your order has been accepted',
    messageHeading: 'New message from your seller',
    greeting: (name) => `Hello ${name},`,
    acceptedBody: (seller, shortId) =>
      `${seller} has accepted your Order #${shortId}. Your live in-app order chat is now open for delivery and activation.`,
    messageBody: (seller, shortId) =>
      `${seller} sent you a new message regarding Order #${shortId}. Open your order chat to view and reply.`,
    cta: 'Open Order Chat',
    fallbackLabel: 'Direct link to your order chat:',
    footer: 'Star Services Digital Store — Verified Digital Access.',
  },
  fr: {
    acceptedSubject: (shortId) =>
      `Commande #${shortId} acceptée — Le chat en direct est ouvert`,
    messageSubject: (shortId) =>
      `Nouveau message sur la commande #${shortId} — Star Services`,
    eyebrow: 'STAR SERVICES — SUIVI DE COMMANDE',
    acceptedHeading: 'Votre commande a été acceptée',
    messageHeading: 'Nouveau message de votre vendeur',
    greeting: (name) => `Bonjour ${name},`,
    acceptedBody: (seller, shortId) =>
      `${seller} a accepté votre commande #${shortId}. Votre chat de commande en direct est maintenant ouvert.`,
    messageBody: (seller, shortId) =>
      `${seller} vous a envoyé un nouveau message concernant la commande #${shortId}. Ouvrez le chat pour répondre.`,
    cta: 'Ouvrir le Chat Commande',
    fallbackLabel: 'Lien direct vers votre commande :',
    footer: 'Star Services Boutique Digitale — Accès Numériques Vérifiés.',
  },
  ar: {
    acceptedSubject: (shortId) =>
      `تم قبول الطلب #${shortId} — المحادثة المباشرة مفتوحة الآن`,
    messageSubject: (shortId) =>
      `رسالة جديدة في الطلب #${shortId} — Star Services`,
    eyebrow: 'STAR SERVICES — تحديث الطلب',
    acceptedHeading: 'تم قبول طلبك',
    messageHeading: 'رسالة جديدة من البائع',
    greeting: (name) => `مرحباً ${name}،`,
    acceptedBody: (seller, shortId) =>
      `قام ${seller} بقبول طلبك رقم #${shortId}. محادثة الطلب المباشرة مفتوحة الآن لإتمام التسليم والتفعيل.`,
    messageBody: (seller, shortId) =>
      `أرسل لك ${seller} رسالة جديدة بخصوص الطلب رقم #${shortId}. افتح محادثة الطلب للرد.`,
    cta: 'فتح محادثة الطلب',
    fallbackLabel: 'الرابط المباشر لمحادثة طلبك:',
    footer: 'Star Services المتجر الرقمي — اشتراكات رقمية موثقة.',
  },
};

function sanitizeConfiguredUrl(raw) {
  const str = String(raw || '').trim();
  if (!str) return '';

  // Handle accidentally pasted Markdown links such as "[https://example.com](https://example.com)"
  const mdMatch = /\]\((https?:\/\/[^\s)]+)\)/i.exec(str);
  const candidate = mdMatch ? mdMatch[1] : str.replace(/^['"\[\]()]+|['"\[\]()]+$/g, '');

  try {
    const parsed = new URL(candidate);
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}`.replace(
      /\/+$/,
      ''
    );
  } catch {
    return '';
  }
}

export function resolvePublicAppUrl(requestOrigin = '') {
  const configured = sanitizeConfiguredUrl(process.env.NEXT_PUBLIC_APP_URL);
  const cleanOrigin = sanitizeConfiguredUrl(requestOrigin);

  // If deployed on HTTPS (e.g. Vercel) while NEXT_PUBLIC_APP_URL still points to localhost, prefer the live HTTPS origin
  if (
    configured &&
    !(
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured) &&
      cleanOrigin.startsWith('https://')
    )
  ) {
    return configured;
  }

  if (cleanOrigin) {
    return cleanOrigin;
  }

  const nextAuthUrl = sanitizeConfiguredUrl(process.env.NEXTAUTH_URL);
  if (nextAuthUrl) {
    return nextAuthUrl;
  }

  return configured || 'http://localhost:3000';
}

export function createGmailTransporter() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');

  if (!user || !pass) {
    const configErr = new Error(
      'Missing GMAIL_USER or GMAIL_APP_PASSWORD environment variables'
    );
    configErr.code = 'MAIL_NOT_CONFIGURED';
    throw configErr;
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user,
      pass,
    },
  });

  return { transporter, gmailUser: user };
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildStarServicesEmailHtml({
  locale,
  subject,
  eyebrow,
  heading,
  greeting,
  body,
  quoteBox = '',
  ctaLabel,
  ctaUrl,
  fallbackLabel,
  footer,
}) {
  const lang = normalizeLocale(locale);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const align = lang === 'ar' ? 'right' : 'left';

  const quoteBlock = quoteBox
    ? `<div style="margin:0 0 22px 0;padding:14px 16px;background-color:rgba(6,11,24,0.55);border-left:3px solid #F45B1A;border-radius:10px;font-size:13px;line-height:1.55;color:#F8F7F4;">${escapeHtml(
        quoteBox
      )}</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#060B18;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F8F7F4;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#060B18;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#0F1E4A;border:1px solid rgba(255,255,255,0.12);border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 18px 32px;text-align:${align};border-bottom:1px solid rgba(255,255,255,0.08);">
              <div style="font-size:11px;font-weight:700;letter-spacing:1.6px;color:#F45B1A;text-transform:uppercase;">
                ${escapeHtml(eyebrow)}
              </div>
              <h1 style="margin:10px 0 0 0;font-size:22px;font-weight:700;color:#F8F7F4;">
                ${escapeHtml(heading)}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 32px;text-align:${align};">
              <p style="margin:0 0 12px 0;font-size:15px;font-weight:600;color:#F8F7F4;">
                ${escapeHtml(greeting)}
              </p>
              <p style="margin:0 0 22px 0;font-size:14px;line-height:1.6;color:#CBD5E1;">
                ${escapeHtml(body)}
              </p>
              ${quoteBlock}
              <div style="margin:24px 0;">
                <a href="${ctaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#F45B1A;color:#FFFFFF;font-size:14px;font-weight:700;text-decoration:none;padding:13px 26px;border-radius:12px;">
                  ${escapeHtml(ctaLabel)}
                </a>
              </div>
              <p style="margin:22px 0 6px 0;font-size:12px;color:#94A3B8;">
                ${escapeHtml(fallbackLabel)}
              </p>
              <p style="margin:0;font-size:12px;word-break:break-all;">
                <a href="${ctaUrl}" style="color:#F45B1A;text-decoration:underline;">${ctaUrl}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 24px 32px;background-color:rgba(6,11,24,0.45);text-align:${align};border-top:1px solid rgba(255,255,255,0.08);">
              <p style="margin:0;font-size:11px;line-height:1.5;color:#94A3B8;">
                ${escapeHtml(footer)}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Sends a Gmail verification email via `smtp.gmail.com:465` (`secure: true`).
 * Strictly `await`s `transporter.sendMail(...)` so Vercel Serverless completes SMTP delivery
 * before the HTTP response is returned. Logs `MAILER ERROR:` and rethrows on failure.
 */
export async function sendVerificationEmail(
  toEmail,
  username,
  token,
  options = {}
) {
  const { locale = 'en', requestOrigin = '' } = options || {};
  const baseUrl = resolvePublicAppUrl(requestOrigin);
  const verifyUrl = `${baseUrl}/api/auth/verify?token=${encodeURIComponent(token)}`;
  const lang = normalizeLocale(locale);
  const copy = VERIFICATION_EMAIL_COPY[lang] || VERIFICATION_EMAIL_COPY.en;

  try {
    const { transporter, gmailUser } = createGmailTransporter();

    const info = await transporter.sendMail({
      from: `"Star Services" <${gmailUser}>`,
      to: toEmail,
      subject: copy.subject,
      text: `${copy.greeting(username)}\n\n${copy.body}\n\n${verifyUrl}\n\n${copy.footer}`,
      html: buildStarServicesEmailHtml({
        locale: lang,
        subject: copy.subject,
        eyebrow: copy.eyebrow,
        heading: copy.heading,
        greeting: copy.greeting(username),
        body: copy.body,
        ctaLabel: copy.cta,
        ctaUrl: verifyUrl,
        fallbackLabel: copy.fallbackLabel,
        footer: copy.footer,
      }),
    });

    return {
      sent: true,
      messageId: info?.messageId || null,
      verifyUrl,
    };
  } catch (err) {
    console.error('MAILER ERROR:', err);
    throw err;
  }
}

export async function sendClientVerificationEmail({
  to,
  username,
  token,
  locale = 'en',
  requestOrigin = '',
}) {
  return sendVerificationEmail(to, username, token, { locale, requestOrigin });
}

/**
 * Sends a Gmail notification email to a client (e.g. order accepted or new seller message).
 * Strictly `await`s `transporter.sendMail(...)` so Vercel Serverless does not terminate
 * the SMTP connection prematurely.
 */
export async function notifyClient({
  toEmail,
  username = 'Client',
  orderId = '',
  eventType = 'message', // 'accepted' | 'message'
  sellerName = 'Star Services',
  previewText = '',
  locale = 'en',
  requestOrigin = '',
} = {}) {
  const cleanEmail = String(toEmail || '').trim();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { sent: false, skipped: true };
  }

  const baseUrl = resolvePublicAppUrl(requestOrigin);
  const orderUrl = orderId ? `${baseUrl}/orders/${encodeURIComponent(orderId)}` : baseUrl;
  const shortId = orderId ? String(orderId).slice(-8).toUpperCase() : 'ORDER';
  const lang = normalizeLocale(locale);
  const copy = NOTIFICATION_EMAIL_COPY[lang] || NOTIFICATION_EMAIL_COPY.en;

  const isAccepted = eventType === 'accepted';
  const subject = isAccepted
    ? copy.acceptedSubject(shortId)
    : copy.messageSubject(shortId);
  const heading = isAccepted ? copy.acceptedHeading : copy.messageHeading;
  const body = isAccepted
    ? copy.acceptedBody(sellerName, shortId)
    : copy.messageBody(sellerName, shortId);
  const trimmedPreview = String(previewText || '').trim().slice(0, 280);

  try {
    const { transporter, gmailUser } = createGmailTransporter();

    const info = await transporter.sendMail({
      from: `"Star Services" <${gmailUser}>`,
      to: cleanEmail,
      subject,
      text: `${copy.greeting(username)}\n\n${body}${
        trimmedPreview ? `\n\n"${trimmedPreview}"` : ''
      }\n\n${orderUrl}\n\n${copy.footer}`,
      html: buildStarServicesEmailHtml({
        locale: lang,
        subject,
        eyebrow: copy.eyebrow,
        heading,
        greeting: copy.greeting(username),
        body,
        quoteBox: trimmedPreview,
        ctaLabel: copy.cta,
        ctaUrl: orderUrl,
        fallbackLabel: copy.fallbackLabel,
        footer: copy.footer,
      }),
    });

    return {
      sent: true,
      messageId: info?.messageId || null,
      orderUrl,
    };
  } catch (err) {
    console.error('MAILER ERROR:', err);
    throw err;
  }
}
