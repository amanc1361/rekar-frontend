import { afterEach, expect, it, vi } from 'vitest';
import { adminLoginRateLimitMessage } from './loginRateLimit';
import { adminLoginApi } from './index';

afterEach(() => vi.unstubAllGlobals());

it('Retry-After ثانیه‌ای به دقیقه‌ی فارسی رو به بالا گرد می‌شود', () => {
  expect(adminLoginRateLimitMessage('120')).toBe(
    'تلاش‌های ورود زیاد شده؛ ۲ دقیقه دیگر دوباره تلاش کنید',
  );
  expect(adminLoginRateLimitMessage('61')).toBe(
    'تلاش‌های ورود زیاد شده؛ ۲ دقیقه دیگر دوباره تلاش کنید',
  );
  expect(adminLoginRateLimitMessage('30')).toBe(
    'تلاش‌های ورود زیاد شده؛ ۱ دقیقه دیگر دوباره تلاش کنید',
  );
});

it('Retry-After تاریخی هم خوانده می‌شود', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  expect(adminLoginRateLimitMessage('Fri, 01 Jan 2027 00:05:00 GMT', now)).toBe(
    'تلاش‌های ورود زیاد شده؛ ۵ دقیقه دیگر دوباره تلاش کنید',
  );
});

it.each([null, '', 'نامعتبر'])('بدون Retry-After معتبر پیام کلی فارسی داده می‌شود: %s', (v) => {
  expect(adminLoginRateLimitMessage(v)).toBe(
    'تلاش‌های ورود زیاد شده؛ چند دقیقه دیگر دوباره تلاش کنید',
  );
});

it('پاسخ ۴۲۹ ورود ادمین با پیام فارسی و زمان انتظار پرتاب می‌شود', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: false, error: { message: 'too many' } }), {
        status: 429,
        headers: { 'Retry-After': '900' },
      }),
    ),
  );
  await expect(adminLoginApi('admin', 'secret')).rejects.toThrow(
    'تلاش‌های ورود زیاد شده؛ ۱۵ دقیقه دیگر دوباره تلاش کنید',
  );
});

it('پاسخ ۴۲۹ بدون Retry-After هم پیام فارسی می‌دهد', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response('too many', { status: 429 })),
  );
  await expect(adminLoginApi('admin', 'secret')).rejects.toThrow(
    'تلاش‌های ورود زیاد شده؛ چند دقیقه دیگر دوباره تلاش کنید',
  );
});
