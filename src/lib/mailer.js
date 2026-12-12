import nodemailer from 'nodemailer';
import { normalizeLocale } from './i18n';

const EMAIL_COPY = {
  en: {
    subject: 'Verify your Star Services account',
    eyebrow: 'STAR SERVICES — ACCOUNT VERIFICATION',
    heading: 'Confirm your email address',
    greeting: (name) => `Hello ${name},`,
    body: 'Thank you for registering at Star Services. Click the button below to verify your email address and activate your client account.',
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
    body: 'Merci pour votre inscription sur Star Services. Cliquez sur le bouton ci-dessous pour vérifier votre adresse e-mail et activer votre compte client.',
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
    body: 'شكراً لتسجيلك في متجر Star Services. اضغط على الزر أدناه لتأكيد بريدك الإلكتروني وتفعيل حسابك فوراً.',
    cta: 'تفعيل حسابي الآن',
    fallbackLabel: 'أو افتح رابط التفعيل مباشرة في المتصفح:',
    footer: 'إذا لم تقم بإنشاء حساب في Star Services، يمكنك تجاهل هذه الرسالة.',
  },
};

export function resolvePublicAppUrl(requestOrigin = '') {
  const configured = String(process.env.NEXT_PUBLIC_APP_URL || '').trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (requestOrigin) {
    return String(requestOrigin).trim().replace(/\/+$/, '');
  }
  const nextAuthUrl = String(process.env.NEXTAUTH_URL || '').trim();
  if (nextAuthUrl) {
    return nextAuthUrl.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

function createGmailTransporter() {
  const gmailUser = String(process.env.GMAIL_USER || '').trim();
  // Strip spaces so 16-char Google App Passwords ("abcd efgh ijkl mnop") work seamlessly
  const gmailAppPassword = String(process.env.GMAIL_APP_PASSWORD || '').replace(
    /\s+/g,
    ''
  );

  if (!gmailUser || !gmailAppPassword) {
    return { transporter: null, gmailUser: '', configured: false };
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });

  return { transporter, gmailUser, configured: true };
}

function buildVerificationEmailHtml({ username, verifyUrl, locale }) {
  const lang = normalizeLocale(locale);
  const copy = EMAIL_COPY[lang] || EMAIL_COPY.en;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const align = lang === 'ar' ? 'right' : 'left';

  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${copy.subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#060B18;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F8F7F4;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#060B18;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#0F1E4A;border:1px solid rgba(255,255,255,0.12);border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 18px 32px;text-align:${align};border-bottom:1px solid rgba(255,255,255,0.08);">
              <div style="font-size:11px;font-weight:700;letter-spacing:1.6px;color:#F45B1A;text-transform:uppercase;">
                ${copy.eyebrow}
              </div>
              <h1 style="margin:10px 0 0 0;font-size:22px;font-weight:700;color:#F8F7F4;">
                ${copy.heading}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 32px;text-align:${align};">
              <p style="margin:0 0 12px 0;font-size:15px;font-weight:600;color:#F8F7F4;">
                ${copy.greeting(username)}
              </p>
              <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#CBD5E1;">
                ${copy.body}
              </p>
              <div style="margin:24px 0;">
                <a href="${verifyUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#F45B1A;color:#FFFFFF;font-size:14px;font-weight:700;text-decoration:none;padding:13px 26px;border-radius:12px;">
                  ${copy.cta}
                </a>
              </div>
              <p style="margin:22px 0 6px 0;font-size:12px;color:#94A3B8;">
                ${copy.fallbackLabel}
              </p>
              <p style="margin:0;font-size:12px;word-break:break-all;">
                <a href="${verifyUrl}" style="color:#F45B1A;text-decoration:underline;">${verifyUrl}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 24px 32px;background-color:rgba(6,11,24,0.45);text-align:${align};border-top:1px solid rgba(255,255,255,0.08);">
              <p style="margin:0;font-size:11px;line-height:1.5;color:#94A3B8;">
                ${copy.footer}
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

export async function sendClientVerificationEmail({
  to,
  username,
  token,
  locale = 'en',
  requestOrigin = '',
}) {
  const baseUrl = resolvePublicAppUrl(requestOrigin);
  const verifyUrl = `${baseUrl}/api/auth/verify?token=${encodeURIComponent(token)}`;
  const lang = normalizeLocale(locale);
  const copy = EMAIL_COPY[lang] || EMAIL_COPY.en;

  const { transporter, gmailUser, configured } = createGmailTransporter();

  if (!configured || !transporter) {
    console.warn(
      `[Mailer] GMAIL_USER or GMAIL_APP_PASSWORD is not configured. Verification URL for ${to}: ${verifyUrl}`
    );
    return {
      sent: false,
      configured: false,
      verifyUrl,
      error: 'GMAIL_USER or GMAIL_APP_PASSWORD is not set in environment variables',
    };
  }

  try {
    const info = await transporter.sendMail({
      from: `"Star Services" <${gmailUser}>`,
      to,
      subject: copy.subject,
      text: `${copy.greeting(username)}\n\n${copy.body}\n\n${verifyUrl}\n\n${copy.footer}`,
      html: buildVerificationEmailHtml({ username, verifyUrl, locale: lang }),
    });

    return {
      sent: true,
      configured: true,
      messageId: info?.messageId || null,
      verifyUrl,
    };
  } catch (error) {
    console.error('[Mailer] Failed to send verification email via Gmail:', error);
    return {
      sent: false,
      configured: true,
      verifyUrl,
      error: error?.message || 'SMTP send failed',
    };
  }
}
