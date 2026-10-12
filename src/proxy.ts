import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED_PATTERN = /^\/(dashboard|tenants|profile)/;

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
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // فروشگاه آنلاین روی دامنه‌ی خودش: {زیردامنه}.rekar.shop/مسیر ← /shop/{زیردامنه}/مسیر
  const shopHost = (request.headers.get('host') ?? '').match(/^([a-z0-9-]+)\.rekar\.shop(:\d+)?$/i);
  if (shopHost && !pathname.startsWith('/shop/')) {
    const url = request.nextUrl.clone();
    url.pathname = `/shop/${shopHost[1].toLowerCase()}${pathname === '/' ? '' : pathname}`;
    return NextResponse.rewrite(url);
  }

  const hasAccess = request.cookies.has(ACCESS_COOKIE);
  const hasRefresh = request.cookies.has(REFRESH_COOKIE);
  const hasSession = hasAccess || hasRefresh;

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
