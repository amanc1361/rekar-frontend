import { expect, it } from 'vitest';
import { ApiError, getErrorMessage } from './errors';

it('قفل موقت ورود با مدت انتظار فارسی نمایش داده می‌شود', () => {
  const error = new ApiError('ACCOUNT_LOCKED', 'locked', 429, undefined, {
    retryAfterSeconds: 900,
  });
  expect(getErrorMessage(error)).toBe(
    'حساب شما به‌دلیل تلاش‌های ناموفق موقتاً قفل شده است؛ ۱۵ دقیقه دیگر دوباره تلاش کنید',
  );
});

it('بدون retry_after، زمان locked_until مبنای مدت انتظار است', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  const error = new ApiError('ACCOUNT_LOCKED', 'locked', 423, undefined, {
    lockedUntil: '2027-01-01T00:05:00Z',
  });
  expect(getErrorMessage(error, now)).toContain('۵ دقیقه دیگر دوباره تلاش کنید');
});

it('پاسخ ۴۲۹ بدون کد شناخته‌شده هم پیام فارسی محدودیت تلاش می‌گیرد', () => {
  const error = new ApiError('SOMETHING_NEW', 'slow down', 429);
  expect(getErrorMessage(error)).toBe(
    'تلاش‌های شما بیش از حد مجاز شده است؛ چند دقیقه دیگر دوباره تلاش کنید',
  );
});

it('تعداد تلاش باقی‌مانده، اگر بک‌اند بفرستد، به پیام اضافه می‌شود', () => {
  const error = new ApiError('INVALID_CREDENTIALS', 'bad', 401, undefined, {
    attemptsRemaining: 2,
  });
  expect(getErrorMessage(error)).toBe(
    'موبایل یا رمز عبور اشتباه است؛ ۲ تلاش دیگر باقی مانده است',
  );
});

it('ثبت‌نام تأییدنشده و رمز حساب موجود در دعوت پیام فارسی روشن دارند', () => {
  expect(
    getErrorMessage(new ApiError('PHONE_PENDING_VERIFICATION', 'pending', 409)),
  ).toContain('ثبت‌نام تأییدنشده');
  expect(
    getErrorMessage(new ApiError('INVITATION_PASSWORD_MISMATCH', 'bad', 401)),
  ).toContain('رمز عبور حساب موجود درست نیست');
  expect(
    getErrorMessage(new ApiError('DOCUMENT_SHARE_EXPIRED', 'gone', 410)),
  ).toContain('لینک اشتراک منقضی شده است');
  expect(
    getErrorMessage(new ApiError('SUPPORT_SESSION_READ_ONLY', 'no', 403)),
  ).toContain('فقط‌خواندنی');
});
