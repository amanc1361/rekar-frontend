import { NextRequest, NextResponse } from 'next/server';
import { apiAuthedFile } from '@/lib/auth/session';
import { ApiError } from '@/lib/api/errors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BASE = { purchase: 'purchase-invoices', sale: 'sale-invoices', proforma: 'proforma-invoices' } as const;
export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  const tenantId = req.nextUrl.searchParams.get('tenantId') ?? '';
  if (!Object.hasOwn(BASE, kind) || !UUID.test(id) || !UUID.test(tenantId)) return NextResponse.json({ error: 'درخواست نامعتبر' }, { status: 400 });
  try {
    // Backend enforces tenant membership, module/feature access and invoice read permission.
    const upstream = await apiAuthedFile(`/store/${BASE[kind as keyof typeof BASE]}/${id}/attachment`, tenantId);
    if (!upstream.ok) {
      const body = await upstream.json().catch(() => null);
      return NextResponse.json({ error: body?.error?.message ?? 'فایل در دسترس نیست' }, { status: upstream.status, headers: { 'Cache-Control': 'private, no-store' } });
    }
    return new NextResponse(upstream.body, { headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream',
      'Content-Disposition': upstream.headers.get('content-disposition') ?? 'attachment',
      'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store',
      'Content-Security-Policy': "default-src 'none'; sandbox", 'Referrer-Policy': 'no-referrer',
    } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof ApiError && e.status === 401 ? 'ابتدا وارد شوید' : 'دریافت پیوست ناموفق بود؛ دوباره تلاش کنید' }, { status: e instanceof ApiError ? e.status : 502, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
