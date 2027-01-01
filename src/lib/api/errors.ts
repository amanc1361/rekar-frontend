/**
 * ApiError — خطاهای backend به این کلاس map می‌شوند
 * در client از instanceof برای تشخیص نوع خطا استفاده می‌کنیم
 *
 * قرارداد اختیاری فاز ۲ برای قفل موقت و محدودیت تلاش (پاسخ‌های فعلی بدون
 * این فیلدها هم دقیقاً مثل قبل کار می‌کنند):
 *   error: {
 *     code: 'ACCOUNT_LOCKED' | 'RATE_LIMITED' | ...,
 *     message: string,
 *     details?: Record<string, string>,
 *     retry_after_seconds?: number,   // یا هدر Retry-After
 *     locked_until?: string,          // RFC3339
 *     attempts_remaining?: number,
 *   }
 */
export type ApiErrorOptions = {
  retryAfterSeconds?: number | null;
  lockedUntil?: string | null;
  attemptsRemaining?: number | null;
};

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: Record<string, string>;
  readonly retryAfterSeconds: number | null;
  readonly lockedUntil: string | null;
  readonly attemptsRemaining: number | null;

  constructor(
    code: string,
    message: string,
    status: number,
    details?: Record<string, string>,
    options: ApiErrorOptions = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
    this.retryAfterSeconds = positiveNumber(options.retryAfterSeconds);
    this.lockedUntil =
      typeof options.lockedUntil === 'string' && options.lockedUntil ? options.lockedUntil : null;
    this.attemptsRemaining =
      typeof options.attemptsRemaining === 'number' &&
      Number.isFinite(options.attemptsRemaining) &&
      options.attemptsRemaining >= 0
        ? Math.floor(options.attemptsRemaining)
        : null;
  }

  /** خطاهای validation معمولاً status=422 و details دارند */
  get isValidation(): boolean {
    return this.status === 422 && this.details !== undefined;
  }

  /** کاربر باید موبایلش را verify کند */
  get needsPhoneVerification(): boolean {
    return this.code === 'PHONE_NOT_VERIFIED';
  }

  /** توکن expired یا invalid است */
  get isUnauthenticated(): boolean {
    return this.status === 401;
  }

  /** قفل موقت حساب یا محدودیت تلاش — بر اساس کد یا وضعیت ۴۲۹ */
  get isRateLimited(): boolean {
    return this.status === 429 || RATE_LIMIT_CODES.has(this.code);
  }

  get isAccountLocked(): boolean {
    return LOCK_CODES.has(this.code);
  }
}

function positiveNumber(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.ceil(value)
    : null;
}

const LOCK_CODES = new Set([
  'ACCOUNT_LOCKED',
  'ACCOUNT_TEMPORARILY_LOCKED',
  'LOGIN_LOCKED',
  'USER_LOCKED',
]);

const RATE_LIMIT_CODES = new Set([
  ...LOCK_CODES,
  'RATE_LIMITED',
  'RATE_LIMIT_EXCEEDED',
  'TOO_MANY_ATTEMPTS',
  'TOO_MANY_REQUESTS',
  'LOGIN_RATE_LIMITED',
  'OTP_MAX_ATTEMPTS_EXCEEDED',
  'OTP_HOURLY_LIMIT_EXCEEDED',
  'RESEND_COOLDOWN_ACTIVE',
]);

/**
 * NetworkError — خطاهای شبکه‌ای (سرور پاسخ نمی‌دهد)
 */
export class NetworkError extends Error {
  constructor(message = 'Network error — please check your connection') {
    super(message);
    this.name = 'NetworkError';
  }
}

/**
 * ترجمه پیام خطا به فارسی
 * این map کاملاً اختیاری است — در صورت نبود کد، از message انگلیسی استفاده می‌شود
 */
export const ERROR_MESSAGES_FA: Record<string, string> = {
  // Auth
  INVALID_CREDENTIALS: 'موبایل یا رمز عبور اشتباه است',
  PHONE_NOT_VERIFIED: 'لطفاً ابتدا موبایل خود را تایید کنید',
  ACCOUNT_DISABLED: 'حساب شما غیرفعال شده است',
  PHONE_ALREADY_REGISTERED: 'این شماره قبلاً ثبت شده است؛ اگر حساب شماست وارد شوید و اگر رمز را فراموش کرده‌اید، بازیابی رمز را بزنید',
  EMAIL_ALREADY_REGISTERED: 'این ایمیل قبلاً استفاده شده است',
  ACCOUNT_ALREADY_EXISTS: 'برای این شماره یا ایمیل قبلاً حساب ساخته شده است؛ وارد شوید یا رمز را بازیابی کنید',
  PHONE_PENDING_VERIFICATION: 'برای این شماره ثبت‌نام تأییدنشده وجود دارد؛ کد تأیید پیامک‌شده را وارد کنید تا ثبت‌نام با رمز خودتان کامل شود',
  REGISTRATION_PENDING_VERIFICATION: 'ثبت‌نام این شماره هنوز تأیید نشده است؛ کد تأیید پیامک‌شده را وارد کنید تا ثبت‌نام با رمز خودتان کامل شود',
  REGISTRATION_EXPIRED: 'مهلت تأیید ثبت‌نام تمام شده است؛ دوباره ثبت‌نام کنید',
  VERIFICATION_REQUIRED: 'برای ادامه، شماره موبایل را با کد پیامکی تأیید کنید',

  // قفل موقت و محدودیت تلاش ورود
  ACCOUNT_LOCKED: 'حساب شما به‌دلیل تلاش‌های ناموفق موقتاً قفل شده است',
  ACCOUNT_TEMPORARILY_LOCKED: 'حساب شما به‌دلیل تلاش‌های ناموفق موقتاً قفل شده است',
  LOGIN_LOCKED: 'ورود به این حساب به‌دلیل تلاش‌های ناموفق موقتاً قفل شده است',
  USER_LOCKED: 'حساب شما به‌دلیل تلاش‌های ناموفق موقتاً قفل شده است',
  RATE_LIMITED: 'تلاش‌های شما بیش از حد مجاز شده است',
  RATE_LIMIT_EXCEEDED: 'تلاش‌های شما بیش از حد مجاز شده است',
  TOO_MANY_ATTEMPTS: 'تعداد تلاش‌های ناموفق زیاد شده است',
  TOO_MANY_REQUESTS: 'درخواست‌های شما بیش از حد مجاز شده است',
  LOGIN_RATE_LIMITED: 'تلاش‌های ورود بیش از حد مجاز شده است',

  // OTP
  OTP_NOT_FOUND: 'کدی فعال نیست — لطفاً درخواست کد جدید بدهید',
  OTP_INVALID: 'کد وارد شده اشتباه است',
  OTP_EXPIRED: 'کد منقضی شده است — کد جدید بگیرید',
  OTP_MAX_ATTEMPTS_EXCEEDED: 'تعداد تلاش‌های ناموفق زیاد است — کد جدید بگیرید',
  OTP_HOURLY_LIMIT_EXCEEDED: 'تعداد درخواست‌ها در ساعت بیش از حد است',
  RESEND_COOLDOWN_ACTIVE: 'لطفاً قبل از درخواست مجدد صبر کنید',
  SMS_DELIVERY_FAILED: 'ارسال پیامک ناموفق بود — لطفاً دوباره تلاش کنید',

  // دعوت‌نامه — پذیرش دعوت برای حساب موجود باید رمز همان حساب را بخواهد
  INVITATION_EXPIRED: 'این دعوت‌نامه منقضی شده است',
  INVITATION_USED: 'این دعوت‌نامه قبلاً استفاده شده است؛ می‌توانید مستقیماً وارد شوید',
  INVITATION_REVOKED: 'این دعوت‌نامه توسط مدیر لغو شده است',
  INVITATION_NOT_FOUND: 'دعوت‌نامه یافت نشد',
  INVITATION_EXISTING_ACCOUNT: 'برای این شماره یا ایمیل حسابی وجود دارد؛ برای پذیرش دعوت، رمز عبور همان حساب را وارد کنید',
  INVITATION_PASSWORD_REQUIRED: 'برای این شماره یا ایمیل حسابی وجود دارد؛ برای پذیرش دعوت، رمز عبور همان حساب را وارد کنید',
  INVITATION_PASSWORD_MISMATCH: 'رمز عبور حساب موجود درست نیست؛ رمز همان حساب را وارد کنید یا از بازیابی رمز استفاده کنید',
  EXISTING_ACCOUNT_PASSWORD_MISMATCH: 'رمز عبور حساب موجود درست نیست؛ رمز همان حساب را وارد کنید یا از بازیابی رمز استفاده کنید',

  // اشتراک سند و مجوز
  FORBIDDEN: 'برای این کار مجوز ندارید',
  PERMISSION_DENIED: 'برای این کار مجوز ندارید',
  DOCUMENT_SHARE_EXPIRED: 'این لینک اشتراک منقضی شده است؛ از فرستنده لینک تازه بخواهید',
  SHARE_LINK_EXPIRED: 'این لینک اشتراک منقضی شده است؛ از فرستنده لینک تازه بخواهید',
  DOCUMENT_SHARE_NOT_FOUND: 'این لینک اشتراک معتبر نیست یا باطل شده است',

  // جلسه پشتیبانی
  SUPPORT_SESSION_READ_ONLY: 'این نشست پشتیبانی فقط‌خواندنی است و تغییر اطلاعات در آن ممکن نیست',
  SUPPORT_READ_ONLY: 'این نشست پشتیبانی فقط‌خواندنی است و تغییر اطلاعات در آن ممکن نیست',

  // Reset password
  RESET_TOKEN_EXPIRED: 'توکن منقضی شده — مجدداً کد بخواهید',
  INVALID_RESET_TOKEN: 'توکن نامعتبر است',

  // Validation
  VALIDATION_ERROR: 'لطفاً موارد قرمز را اصلاح کنید',
  INVALID_JSON: 'داده‌های ارسالی نامعتبر است',

  // Network
  INTERNAL_ERROR: 'خطای داخلی سرور — لطفاً بعداً تلاش کنید',
  NOT_FOUND: 'آیتم درخواستی یافت نشد',
};

/** مدت انتظار فارسی؛ دقیقه‌ها رو به بالا گرد می‌شوند تا کاربر زود تلاش نکند. */
export function retryAfterMessageFa(seconds: number | null | undefined): string | null {
  const valid = positiveNumber(seconds);
  if (valid === null) return null;
  if (valid < 60) {
    return `${valid.toLocaleString('fa-IR')} ثانیه دیگر دوباره تلاش کنید`;
  }
  const minutes = Math.ceil(valid / 60);
  return `${minutes.toLocaleString('fa-IR')} دقیقه دیگر دوباره تلاش کنید`;
}

function waitSeconds(error: ApiError, now: number): number | null {
  if (error.retryAfterSeconds !== null) return error.retryAfterSeconds;
  if (error.lockedUntil) {
    const at = Date.parse(error.lockedUntil);
    if (!Number.isNaN(at) && at > now) return Math.ceil((at - now) / 1000);
  }
  return null;
}

/** پیام مناسب برای نمایش به کاربر */
export function getErrorMessage(error: unknown, now: number = Date.now()): string {
  if (error instanceof ApiError) {
    let message =
      ERROR_MESSAGES_FA[error.code] ??
      (error.status === 429
        ? 'تلاش‌های شما بیش از حد مجاز شده است'
        : error.message);
    if (error.isRateLimited) {
      const wait = retryAfterMessageFa(waitSeconds(error, now));
      message += wait ? `؛ ${wait}` : '؛ چند دقیقه دیگر دوباره تلاش کنید';
    } else if (error.attemptsRemaining !== null && error.attemptsRemaining > 0) {
      message += `؛ ${error.attemptsRemaining.toLocaleString('fa-IR')} تلاش دیگر باقی مانده است`;
    }
    return message;
  }
  if (error instanceof NetworkError) {
    return 'مشکل در اتصال به سرور — اتصال اینترنت را بررسی کنید';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'خطای ناشناخته';
}
