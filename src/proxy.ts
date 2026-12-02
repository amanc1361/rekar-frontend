import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED_PATTERN = /^\/(dashboard|tenants|profile|retail)/;

const ACCESS_COOKIE = 'rekar_access';
const REFRESH_COOKIE = 'rekar_refresh';

/**
 * proxy — اولین لایه‌ی محافظت روت‌ها (در Next.js 16 جایگزین middleware شد)
 *
 * این فقط یک پیش-بررسی سریع است: آیا access یا refresh cookie وجود دارد یا نه.
 * بررسی واقعی validity در getCurrentUser() انجام می‌شود.
 *
 * علت این لایه: جلوگیری از flash پیشخوان قبل از redirect.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHost = request.headers.get('host') ?? request.nextUrl.host;
  const hostname = requestHost.toLowerCase().replace(/:\d+$/, '');
  const localPlatform = hostname === 'localhost' || hostname === '127.0.0.1';
  if (!localPlatform && hostname && !pathname.startsWith('/shop/')) {
    try {
      const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';
      const response = await fetch(`${api}/public/shop/host/${encodeURIComponent(hostname)}`, { next: { revalidate: 60 } });
      const payload = await response.json() as { success?: boolean; data?: { kind?: string; subdomain?: string } };
      if (response.ok && payload.success && payload.data?.kind === 'platform') return NextResponse.next();
      if (response.ok && payload.success && payload.data?.kind === 'storefront' && payload.data.subdomain) {
        const url = request.nextUrl.clone();
        url.pathname = `/shop/${payload.data.subdomain}${pathname === '/' ? '' : pathname}`;
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set('x-rekar-storefront-host', '1');
        return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
      }
    } catch { /* در خطای resolver نیز دامنه ناشناخته fail-closed می‌ماند */ }
    return new NextResponse('Storefront domain not found', { status: 404 });
  }

  const hasAccess = request.cookies.has(ACCESS_COOKIE);
  const hasRefresh = request.cookies.has(REFRESH_COOKIE);
  const hasSession = hasAccess || hasRefresh || request.cookies.has('rekar_support');

  // /dashboard، /tenants، /profile — نیاز به session
  if (PROTECTED_PATTERN.test(pathname)) {
    if (!hasSession) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/robots.txt',
    '/sitemap.xml',
    /*
     * تطبیق با همه روت‌ها به‌جز:
     * - api/* (روت‌های Next API)
     * - _next/static (فایل‌های static)
     * - _next/image (Image Optimization)
     * - favicon.ico, sw.js
     * - public/ (مثل fonts/*)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|sw.js|fonts|.*\\.).*)',
  ],
};
