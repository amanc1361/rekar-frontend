import { type NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@/lib/auth/cookies';

export async function POST(req: NextRequest) {
  const tenantId = req.nextUrl.searchParams.get('tenant_id') || '';
  if (!tenantId) {
    return NextResponse.json({ message: 'tenant_id required' }, { status: 400 });
  }
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  // فرستادن FormData به upstream بدون پارس
  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
  const upstream = await fetch(`${apiURL}/treasury/pos/transactions/import`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'X-Tenant-ID': tenantId,
    },
    body: req.body,
    // @ts-ignore — required for streaming in Node
    duplex: 'half',
  });

  const text = await upstream.text();
  return new NextResponse(text, {
    status: upstream.status,
    headers: { 'Content-Type': 'application/json' },
  });
}
