import { normalizeLocale } from './i18n';

const AUTH_ERROR_MESSAGES = {
  en: {
    INVALID_JSON: 'Invalid request format. Please try again.',
    MISSING_CREDENTIALS: 'Please enter both your username/email and password.',
    MISSING_REGISTER_FIELDS:
      'Username, email address, and password are all required.',
    INVALID_USERNAME:
      'Username must be 3–40 characters using letters, numbers, underscores, dots, or hyphens.',
    INVALID_EMAIL: 'Please enter a valid email address.',
    INVALID_IDENTIFIER:
      'Username must be 3–60 characters or a valid email address.',
    PASSWORD_TOO_SHORT: 'Password must be at least 6 characters long.',
    USERNAME_TAKEN:
      'This username is already taken. Please choose another username.',
    EMAIL_TAKEN:
      'This email address is already registered. Please sign in or verify your inbox.',
    EMAIL_NOT_VERIFIED:
      'Your account is not verified yet. Please check your Gmail inbox and click the verification link to activate your account.',
    VERIFICATION_SENT:
      'Account created! Please check your Gmail inbox to verify your account before logging in.',
    RESEND_SUCCESS:
      'A new verification email has been sent. Please check your Gmail inbox (and Spam folder).',
    MAIL_NOT_CONFIGURED:
      'Email verification service is not configured (missing GMAIL_USER or GMAIL_APP_PASSWORD). Please contact support.',
    EMAIL_SEND_FAILED:
      'Account was saved, but Gmail could not send the verification email. Please check your email address or click Resend Verification Email.',
    ALREADY_VERIFIED: 'This account is already verified. You can sign in now.',
    ACCOUNT_NOT_FOUND: 'No pending account found for that username or email.',
    INVALID_CREDENTIALS: 'Incorrect username/email or password.',
    DB_ERROR:
      'Service is temporarily busy connecting to the database. Please try again in a moment.',
    AUTH_FAILED: 'Authentication could not be completed. Please try again.',
  },
  fr: {
    INVALID_JSON: 'Format de requête invalide. Veuillez réessayer.',
    MISSING_CREDENTIALS:
      'Veuillez saisir votre nom d’utilisateur / email et votre mot de passe.',
    MISSING_REGISTER_FIELDS:
      'Le nom d’utilisateur, l’adresse email et le mot de passe sont obligatoires.',
    INVALID_USERNAME:
      'Le nom d’utilisateur doit contenir 3 à 40 caractères (lettres, chiffres, _, ., -).',
    INVALID_EMAIL: 'Veuillez saisir une adresse email valide.',
    INVALID_IDENTIFIER:
      'Le nom d’utilisateur doit contenir 3 à 60 caractères ou être un email valide.',
    PASSWORD_TOO_SHORT: 'Le mot de passe doit contenir au moins 6 caractères.',
    USERNAME_TAKEN:
      'Ce nom d’utilisateur est déjà pris. Veuillez en choisir un autre.',
    EMAIL_TAKEN:
      'Cette adresse email est déjà enregistrée. Connectez-vous ou vérifiez votre boîte de réception.',
    EMAIL_NOT_VERIFIED:
      'Votre compte n’est pas encore vérifié. Veuillez consulter votre boîte Gmail et cliquer sur le lien de confirmation.',
    VERIFICATION_SENT:
      'Compte créé ! Veuillez vérifier votre boîte de réception Gmail pour activer votre compte avant de vous connecter.',
    RESEND_SUCCESS:
      'Un nouvel email de vérification vient d’être envoyé. Vérifiez votre boîte Gmail (ainsi que les spams).',
    MAIL_NOT_CONFIGURED:
      'Le service de vérification Gmail n’est pas configuré (GMAIL_USER ou GMAIL_APP_PASSWORD manquant).',
    EMAIL_SEND_FAILED:
      'Compte enregistré, mais l’envoi de l’e-mail de vérification via Gmail a échoué. Vérifiez votre adresse ou cliquez sur Renvoyer l’e-mail de vérification.',
    ALREADY_VERIFIED:
      'Ce compte est déjà vérifié. Vous pouvez vous connecter.',
    ACCOUNT_NOT_FOUND:
      'Aucun compte en attente trouvé pour cet identifiant ou email.',
    INVALID_CREDENTIALS: 'Nom d’utilisateur / email ou mot de passe incorrect.',
    DB_ERROR:
      'Connexion à la base de données momentanément indisponible. Veuillez réessayer.',
    AUTH_FAILED: 'Échec de l’authentification. Veuillez réessayer.',
  },
  ar: {
    INVALID_JSON: 'صيغة الطلب غير صالحة. يرجى المحاولة مرة أخرى.',
    MISSING_CREDENTIALS:
      'يرجى إدخال اسم المستخدم أو البريد الإلكتروني وكلمة المرور.',
    MISSING_REGISTER_FIELDS:
      'اسم المستخدم والبريد الإلكتروني وكلمة المرور مطلوبة جميعاً.',
    INVALID_USERNAME:
      'يجب أن يتكون اسم المستخدم من 3 إلى 40 حرفاً (أحرف، أرقام، _، .، -).',
    INVALID_EMAIL: 'يرجى إدخال عنوان بريد إلكتروني صالح.',
    INVALID_IDENTIFIER:
      'يجب أن يتكون اسم المستخدم من 3 إلى 60 حرفاً أو بريداً إلكترونياً صالحاً.',
    PASSWORD_TOO_SHORT: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
    USERNAME_TAKEN: 'اسم المستخدم هذا مستخدم بالفعل. يرجى اختيار اسم آخر.',
    EMAIL_TAKEN:
      'هذا البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول أو التحقق من بريدك الوارد.',
    EMAIL_NOT_VERIFIED:
      'لم يتم تفعيل حسابك بعد. يرجى التحقق من بريد Gmail الخاص بك والضغط على رابط التفعيل.',
    VERIFICATION_SENT:
      'تم إنشاء الحساب! يرجى التحقق من صندوق الوارد في Gmail لتفعيل حسابك قبل تسجيل الدخول.',
    RESEND_SUCCESS:
      'تم إرسال رابط تفعيل جديد إلى بريدك الإلكتروني. يرجى التحقق من صندوق الوارد في Gmail.',
    MAIL_NOT_CONFIGURED:
      'خدمة التحقق عبر Gmail غير مفعلة حالياً (يرجى ضبط GMAIL_USER و GMAIL_APP_PASSWORD).',
    EMAIL_SEND_FAILED:
      'تم حفظ الحساب، ولكن تعذر إرسال رسالة التحقق عبر Gmail. يرجى التأكد من البريد الإلكتروني أو الضغط على إعادة إرسال رسالة التحقق.',
    ALREADY_VERIFIED: 'هذا الحساب مفعل بالفعل. يمكنك تسجيل الدخول الآن.',
    ACCOUNT_NOT_FOUND:
      'لم يتم العثور على حساب بانتظار التفعيل بهذا الاسم أو البريد الإلكتروني.',
    INVALID_CREDENTIALS:
      'اسم المستخدم / البريد الإلكتروني أو كلمة المرور غير صحيحة.',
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
  return (
    dict[code] ||
    AUTH_ERROR_MESSAGES.en[code] ||
    AUTH_ERROR_MESSAGES.en.AUTH_FAILED
  );
}

const USERNAME_ONLY_PATTERN = /^[\p{L}\p{N}_.-]{3,40}$/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidUsername(value) {
  if (typeof value !== 'string') return false;
  return USERNAME_ONLY_PATTERN.test(value.trim());
}

export function isValidEmail(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length <= 120 && EMAIL_PATTERN.test(trimmed);
}
