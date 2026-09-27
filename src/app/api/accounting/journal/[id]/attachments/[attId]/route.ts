import { type NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@/lib/auth/cookies';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * دانلود پیوست سند — پراکسی احرازشده. backend مجوز خواندن سند را چک
 * می‌کند؛ هیچ لینک عمومی به فایل وجود ندارد.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string; attId: string }> }) {
  const { id, attId } = await params;
  const tenantId = req.nextUrl.searchParams.get('tenantId') || '';
  if (!UUID.test(id) || !UUID.test(attId) || !UUID.test(tenantId)) {
    return NextResponse.json({ error: 'درخواست نامعتبر' }, { status: 400 });
  }
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ error: 'ابتدا وارد شوید' }, { status: 401 });

  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
  const upstream = await fetch(`${apiURL}/accounting/journal/${id}/attachments/${attId}`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId },
  });
  if (!upstream.ok) {
    return NextResponse.json({ error: 'فایل در دسترس نیست' }, { status: upstream.status });
  }
  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream',
      'Content-Disposition': upstream.headers.get('content-disposition') ?? 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  });
}
