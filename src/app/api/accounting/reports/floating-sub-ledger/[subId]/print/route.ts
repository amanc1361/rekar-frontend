import { type NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@/lib/auth/cookies';

// پراکسیِ استریمی برای نسخه‌ی چاپ کارت حساب تفصیل.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ subId: string }> },
) {
  const { subId } = await params;
  const sp = req.nextUrl.searchParams;
  const tenantId = sp.get('tenantId') || '';
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
  const qs = new URLSearchParams();
  sp.forEach((v, k) => {
    if (k !== 'tenantId') qs.set(k, v);
  });

  const upstream = await fetch(
    `${apiURL}/accounting/reports/floating-sub-ledger/${subId}/print?${qs.toString()}`,
    { headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId } },
  );

  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: 'print failed' }, { status: upstream.status || 500 });
  }

  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
