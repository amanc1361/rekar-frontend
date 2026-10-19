import { type NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@/lib/auth/cookies';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * آپلود پیوست سند — پراکسی احرازشده به backend.
 * بدنه‌ی multipart بدون پارس جلو فرستاده می‌شود؛ Content-Type (با boundary)
 * هم منتقل می‌شود، وگرنه backend فرم را نمی‌تواند بخواند.
 * شناسه‌ها با الگوی UUID چک می‌شوند تا مسیر upstream دستکاری‌پذیر نباشد.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tenantId = req.nextUrl.searchParams.get('tenantId') || '';
  if (!UUID.test(id) || !UUID.test(tenantId)) {
    return NextResponse.json({ error: { message: 'درخواست نامعتبر' } }, { status: 400 });
  }
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ error: { message: 'ابتدا وارد شوید' } }, { status: 401 });

  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
  const upstream = await fetch(`${apiURL}/accounting/journal/${id}/attachments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Tenant-ID': tenantId,
      'Content-Type': req.headers.get('content-type') ?? 'application/octet-stream',
    },
    body: req.body,
    // @ts-expect-error — برای جریان بدنه در Node لازم است
    duplex: 'half',
  });
  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: { 'Content-Type': 'application/json' },
  });
}
