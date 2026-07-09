import { type NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@/lib/auth/cookies';

// پراکسیِ استریمیِ نسخه‌ی PDFِ دفتر روزنامه.
// PDF توسط Headless Chrome روی بک‌اند تولید و chunk‌به‌chunk استریم می‌شود؛
// اینجا بدون بافر کردن، بدنه را pipe می‌کنیم. مشتری فقط یک فایل PDF می‌گیرد
// (نمایشگر PDF مرورگر/سیستم‌عامل)، پس در هیچ حجمی مرورگر هنگ نمی‌کند.
export async function GET(req: NextRequest) {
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
    `${apiURL}/accounting/reports/journal-ledger/print.pdf?${qs.toString()}`,
    { headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId } },
  );

  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: 'pdf failed' }, { status: upstream.status || 500 });
  }

  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="journal-ledger.pdf"',
      'Cache-Control': 'no-store',
    },
  });
}
