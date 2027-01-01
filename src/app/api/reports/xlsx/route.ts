import { NextRequest, NextResponse } from 'next/server';
import { apiAuthedFile } from '@/lib/auth/session';
import { ApiError } from '@/lib/api/errors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ID = '[0-9a-fA-F-]{36}';

/**
 * فقط مسیرهای خروجی Excel گزارش‌ها مجازند؛ این route پراکسی عمومی نیست.
 * فهرست دقیقاً همان endpointهایی است که سازنده‌های xlsxUrl
 * (features/reports/xlsxUrls و features/accounting/api) و پنل انحراف
 * تولید می‌سازند. مجوز و عضویت شرکت را خود بک‌اند بررسی می‌کند.
 */
const ALLOWED_PATHS: RegExp[] = [
  // گزارش‌های حسابداری
  /^\/accounting\/reports\/(trial-balance|balance-sheet|profit-loss|aging|floating-trial-balance)$/,
  new RegExp(`^/accounting/reports/general-ledger/${ID}$`),
  // گزارش‌های انبار
  /^\/inventory\/reports\/(low-stock|goods-movement|reorder-suggestions)$/,
  new RegExp(`^/inventory/reports/kardex/${ID}$`),
  // گزارش‌های فروش
  /^\/sales\/reports\/(by-period|top-customers|top-products|aging)$/,
  // گزارش‌های تولید
  /^\/manufacturing\/reports\/(production-cost|wastage|material-consumption|in-progress)$/,
  new RegExp(`^/manufacturing/orders/${ID}/variance$`),
];

function badRequest(message: string) {
  return NextResponse.json(
    { error: message },
    { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
  );
}

/**
 * دانلود احرازشده‌ی xlsx گزارش‌ها — همان الگوی پیوست فاکتور و بکاپ:
 * توکن از کوکی httpOnly خوانده و با هدرهای Authorization و X-Tenant-ID
 * به بک‌اند فرستاده می‌شود (apiAuthedFile، با refresh خودکار).
 */
export async function GET(req: NextRequest) {
  const tenantId = req.nextUrl.searchParams.get('tenantId') ?? '';
  const rawPath = req.nextUrl.searchParams.get('path') ?? '';
  if (!UUID.test(tenantId)) return badRequest('درخواست نامعتبر');
  // فقط مسیر نسبی داخلی؛ آدرس مطلق یا //host پذیرفته نمی‌شود
  if (!rawPath.startsWith('/') || rawPath.startsWith('//')) return badRequest('درخواست نامعتبر');

  let pathname: string;
  let query: URLSearchParams;
  try {
    const parsed = new URL(rawPath, 'http://internal');
    pathname = parsed.pathname;
    query = parsed.searchParams;
  } catch {
    return badRequest('درخواست نامعتبر');
  }
  if (!ALLOWED_PATHS.some((re) => re.test(pathname))) {
    return badRequest('مسیر گزارش نامعتبر است');
  }
  query.set('format', 'xlsx');

  try {
    const upstream = await apiAuthedFile(`${pathname}?${query.toString()}`, tenantId);
    if (!upstream.ok) {
      const body = await upstream.json().catch(() => null);
      return NextResponse.json(
        { error: body?.error?.message ?? 'دریافت خروجی اکسل ناموفق بود' },
        { status: upstream.status, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }
    return new NextResponse(upstream.body, {
      headers: {
        'Content-Type':
          upstream.headers.get('content-type') ??
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition':
          upstream.headers.get('content-disposition') ?? 'attachment; filename="report.xlsx"',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof ApiError && e.status === 401
            ? 'ابتدا وارد شوید'
            : 'دریافت خروجی اکسل ناموفق بود؛ دوباره تلاش کنید',
      },
      {
        status: e instanceof ApiError ? e.status : 502,
        headers: { 'Cache-Control': 'private, no-store' },
      },
    );
  }
}
