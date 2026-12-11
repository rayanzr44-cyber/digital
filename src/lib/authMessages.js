import { normalizeLocale } from './i18n';

const AUTH_ERROR_MESSAGES = {
  en: {
    INVALID_JSON: 'Invalid request format. Please try again.',
    MISSING_CREDENTIALS: 'Please enter both your username/email and password.',
    INVALID_IDENTIFIER:
      'Username must be 3–60 characters (letters, numbers, _, ., -) or a valid email address.',
    PASSWORD_TOO_SHORT: 'Password must be at least 6 characters long.',
    USERNAME_TAKEN:
      'This username or email is already registered. Please sign in or choose another.',
    INVALID_CREDENTIALS: 'Incorrect username/email or password.',
    DB_ERROR:
      'Service is temporarily busy connecting to the database. Please try again in a moment.',
    AUTH_FAILED: 'Authentication could not be completed. Please try again.',
  },
  fr: {
    INVALID_JSON: 'Format de requête invalide. Veuillez réessayer.',
    MISSING_CREDENTIALS:
      'Veuillez saisir votre nom d’utilisateur / e-mail et votre mot de passe.',
    INVALID_IDENTIFIER:
      'Le nom d’utilisateur doit contenir 3 à 60 caractères (lettres, chiffres, _, ., -) ou être un e-mail valide.',
    PASSWORD_TOO_SHORT: 'Le mot de passe doit contenir au moins 6 caractères.',
    USERNAME_TAKEN:
      'Ce nom d’utilisateur ou cet e-mail est déjà utilisé. Connectez-vous ou choisissez-en un autre.',
    INVALID_CREDENTIALS: 'Nom d’utilisateur / e-mail ou mot de passe incorrect.',
    DB_ERROR:
      'Connexion à la base de données momentanément indisponible. Veuillez réessayer.',
    AUTH_FAILED: 'Échec de l’authentification. Veuillez réessayer.',
  },
  ar: {
    INVALID_JSON: 'صيغة الطلب غير صالحة. يرجى المحاولة مرة أخرى.',
    MISSING_CREDENTIALS:
      'يرجى إدخال اسم المستخدم أو البريد الإلكتروني وكلمة المرور.',
    INVALID_IDENTIFIER:
      'يجب أن يتكون اسم المستخدم من 3 إلى 60 حرفاً (أحرف، أرقام، _، .، -) أو بريداً إلكترونياً صالحاً.',
    PASSWORD_TOO_SHORT: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
    USERNAME_TAKEN:
      'اسم المستخدم أو البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول أو اختيار اسم آخر.',
    INVALID_CREDENTIALS: 'اسم المستخدم / البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    DB_ERROR:
      'تعذر الاتصال بقاعدة البيانات مؤقتاً. يرجى المحاولة مرة أخرى بعد لحظات.',
    AUTH_FAILED: 'تعذر إتمام عملية المصادقة. يرجى المحاولة مرة أخرى.',
  },
};

export function resolveRequestLocale(request, bodyLocale) {
  if (bodyLocale) return normalizeLocale(bodyLocale);
  const acceptLang = request?.headers?.get?.('accept-language') || '';
  const primary = acceptLang.split(',')[0]?.trim()?.slice(0, 2)?.toLowerCase();
  return normalizeLocale(primary || 'en');
}

export function getAuthErrorMessage(code, locale = 'en') {
  const lang = normalizeLocale(locale);
  const dict = AUTH_ERROR_MESSAGES[lang] || AUTH_ERROR_MESSAGES.en;
  return dict[code] || AUTH_ERROR_MESSAGES.en[code] || AUTH_ERROR_MESSAGES.en.AUTH_FAILED;
}

// Accepts either a clean username (3-60 chars, ASCII or Unicode letters/digits/._-) OR a standard email address (up to 120 chars)
const USERNAME_PATTERN = /^[\p{L}\p{N}_.-]{3,60}$/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidRegistrationIdentifier(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.length < 3 || trimmed.length > 120) return false;
  if (trimmed.includes('@')) {
    return EMAIL_PATTERN.test(trimmed);
  }
  return USERNAME_PATTERN.test(trimmed);
}
