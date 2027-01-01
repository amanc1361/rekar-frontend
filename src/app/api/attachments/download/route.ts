import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { apiAuthedFile } from '@/lib/auth/session';
import { ApiError } from '@/lib/api/errors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ID = '[0-9a-fA-F-]{36}';

/**
 * فقط دانلود پیوست سه حوزه مجاز است؛ این route پراکسی عمومی نیست:
 * - تیکت:      /support/tickets/<id>/attachments/<attId>/download
 *              (و گونه‌ی پنل ادمین زیر /platform-admin/support/...)
 * - دارایی ثابت: /fixed-assets/assets/<id>/attachments/<attId>/download
 * - فروش قدیمی: /sales/.../attachments/<attId>/download
 * مجوز و عضویت شرکت را خود بک‌اند بررسی می‌کند.
 */
const ALLOWED_PATH = new RegExp(
  `^/(?:support|fixed-assets|sales|platform-admin/support)` +
    `(?:/[a-z0-9-]+|/${ID})*/attachments/${ID}/download$`,
);

/** همان کوکی نشست ادمین پلتفرم (features/platform-admin/actions) */
const PA_COOKIE = 'pa_token';

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: { 'Cache-Control': 'private, no-store' } },
  );
}

/**
 * دانلود احرازشده‌ی پیوست — همان الگوی دانلود اکسل/بکاپ/پیوست فاکتور:
 * توکن از کوکی httpOnly خوانده و با هدرهای Authorization و X-Tenant-ID
 * به بک‌اند فرستاده می‌شود. در حالت ادمین پلتفرم (admin=1) توکن از کوکی
 * pa_token می‌آید. مسیر ورودی بدون پیشوند /api/v1 است تا base API
 * (NEXT_PUBLIC_API_URL) دوباره چسبانده نشود.
 */
export async function GET(req: NextRequest) {
  const tenantId = req.nextUrl.searchParams.get('tenantId') ?? '';
  const rawPath = req.nextUrl.searchParams.get('path') ?? '';
  const admin = req.nextUrl.searchParams.get('admin') === '1';
  if (
    !rawPath.startsWith('/') ||
    rawPath.startsWith('//') ||
    rawPath.includes('\\') ||
    rawPath.split('/').some((seg) => seg === '..' || seg.toLowerCase() === '%2e%2e')
  ) {
    return jsonError('درخواست نامعتبر', 400);
  }
  if (tenantId && !UUID.test(tenantId)) return jsonError('درخواست نامعتبر', 400);
  if (!admin && !UUID.test(tenantId)) return jsonError('درخواست نامعتبر', 400);

  let pathname: string;
  try {
    pathname = new URL(rawPath, 'http://internal').pathname;
  } catch {
    return jsonError('درخواست نامعتبر', 400);
  }
  // اگر download_url کامل (/api/v1/...) رسیده باشد، پیشوندش برداشته می‌شود
  if (pathname.startsWith('/api/v1/')) pathname = pathname.slice('/api/v1'.length);
  if (!ALLOWED_PATH.test(pathname)) return jsonError('مسیر پیوست نامعتبر است', 400);

  try {
    const upstream = admin
      ? await fetchAsAdmin(pathname, tenantId)
      : await apiAuthedFile(pathname, tenantId);
    if (!upstream.ok) {
      const body = await upstream.json().catch(() => null);
      return jsonError(
        body?.error?.message ??
          (upstream.status === 401
            ? admin
              ? 'نشست ادمین منقضی شده است؛ دوباره وارد شوید'
              : 'ابتدا وارد شوید'
            : 'دریافت پیوست ناموفق بود'),
        upstream.status,
      );
    }
    return new NextResponse(upstream.body, {
      headers: {
        'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream',
        'Content-Disposition': upstream.headers.get('content-disposition') ?? 'attachment',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'Referrer-Policy': 'no-referrer',
      },
    });
  } catch (e) {
    return jsonError(
      e instanceof ApiError && e.status === 401
        ? admin
          ? 'نشست ادمین منقضی شده است؛ دوباره وارد شوید'
          : 'ابتدا وارد شوید'
        : 'دریافت پیوست ناموفق بود؛ دوباره تلاش کنید',
      e instanceof ApiError ? e.status : 502,
    );
  }
}

async function fetchAsAdmin(pathname: string, tenantId: string): Promise<Response> {
  const token = (await cookies()).get(PA_COOKIE)?.value;
  if (!token) throw new ApiError('UNAUTHENTICATED', 'نشست ادمین منقضی شده است', 401);
  const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';
  return fetch(`${api}${pathname}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      ...(tenantId ? { 'X-Tenant-ID': tenantId } : {}),
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(60_000),
  });
}
