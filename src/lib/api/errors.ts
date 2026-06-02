/**
 * ApiError — خطاهای backend به این کلاس map می‌شوند
 * در client از instanceof برای تشخیص نوع خطا استفاده می‌کنیم
 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: Record<string, string>;

  constructor(code: string, message: string, status: number, details?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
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
}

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
  PHONE_ALREADY_REGISTERED: 'این شماره قبلاً ثبت شده است',
  EMAIL_ALREADY_REGISTERED: 'این ایمیل قبلاً استفاده شده است',

  // OTP
  OTP_NOT_FOUND: 'کدی فعال نیست — لطفاً درخواست کد جدید بدهید',
  OTP_INVALID: 'کد وارد شده اشتباه است',
  OTP_EXPIRED: 'کد منقضی شده است',
  OTP_MAX_ATTEMPTS_EXCEEDED: 'تعداد تلاش‌های ناموفق زیاد است — کد جدید بگیرید',
  OTP_HOURLY_LIMIT_EXCEEDED: 'تعداد درخواست‌ها در ساعت بیش از حد است',
  RESEND_COOLDOWN_ACTIVE: 'لطفاً قبل از درخواست مجدد صبر کنید',
  SMS_DELIVERY_FAILED: 'ارسال پیامک ناموفق بود — لطفاً دوباره تلاش کنید',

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

/** پیام مناسب برای نمایش به کاربر */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return ERROR_MESSAGES_FA[error.code] ?? error.message;
  }
  if (error instanceof NetworkError) {
    return 'مشکل در اتصال به سرور — اتصال اینترنت را بررسی کنید';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'خطای ناشناخته';
}
