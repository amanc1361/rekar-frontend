import { cookies } from 'next/headers';
import { type NextRequest, NextResponse } from 'next/server';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';
const MAX_ARCHIVE_BYTES = 64 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get('mode');
  if (mode !== 'preview' && mode !== 'import') {
    return NextResponse.json({ success: false, error: { message: 'درخواست نامعتبر است' } }, { status: 400 });
  }
  const token = (await cookies()).get('pa_token')?.value;
  if (!token) {
    return NextResponse.json({ success: false, error: { message: 'وارد نشده‌اید' } }, { status: 401 });
  }
  const length = Number(req.headers.get('content-length') ?? 0);
  if (length > MAX_ARCHIVE_BYTES) {
    return NextResponse.json({ success: false, error: { message: 'حجم بسته حداکثر ۶۴ مگابایت است' } }, { status: 413 });
  }
  const body = await req.arrayBuffer();
  if (body.byteLength === 0 || body.byteLength > MAX_ARCHIVE_BYTES) {
    return NextResponse.json({ success: false, error: { message: 'حجم بسته حداکثر ۶۴ مگابایت است' } }, { status: 413 });
  }
  const params = new URLSearchParams();
  if (mode === 'import') {
    for (const key of ['kind', 'key', 'category', 'tags', 'preview_image_url', 'gallery_image_urls', 'release_notes', 'min_engine_version', 'max_engine_version', 'required_module_keys', 'featured']) {
      const value = req.nextUrl.searchParams.get(key);
      if (value) params.set(key, value);
    }
  }
  const suffix = params.size ? `?${params.toString()}` : '';
  try {
    const upstream = await fetch(`${API}/platform-admin/storefront-library/archive/${mode}${suffix}`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/zip', Authorization: `Bearer ${token}` },
      body,
      cache: 'no-store',
    });
    return new NextResponse(await upstream.text(), {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return NextResponse.json({ success: false, error: { message: 'ارتباط با سرویس کتابخانه ناموفق بود' } }, { status: 502 });
  }
}
