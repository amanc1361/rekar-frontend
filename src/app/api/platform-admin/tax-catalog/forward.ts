import { NextRequest, NextResponse } from 'next/server';

const API = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';

export async function forwardCatalog(request: NextRequest, mode: 'import' | 'supplement') {
  const token = request.cookies.get('pa_token')?.value;
  if (!token) return NextResponse.json({ success: false, error: { message: 'وارد نشده‌اید' } }, { status: 401 });

  const contentType = request.headers.get('content-type');
  if (!contentType?.startsWith('multipart/form-data')) {
    return NextResponse.json({ success: false, error: { message: 'فایل ZIP ارسال نشده است' } }, { status: 400 });
  }

  const upstream = await fetch(`${API}/platform-admin/tax-catalog/${mode}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': contentType },
    body: request.body,
    // Node fetch requires duplex when a request stream is forwarded.
    duplex: 'half',
  } as RequestInit & { duplex: 'half' });
  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: { 'Content-Type': upstream.headers.get('content-type') ?? 'application/json' },
  });
}
