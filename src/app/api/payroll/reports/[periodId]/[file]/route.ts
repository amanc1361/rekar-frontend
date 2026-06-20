import { type NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@/lib/auth/cookies';

const ALLOWED_FILES: Record<string, string> = {
  'insurance.csv':    'insurance.csv',
  'tax.csv':          'tax.csv',
  'bank-payment.csv': 'bank-payment.csv',
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ periodId: string; file: string }> },
) {
  const { periodId, file } = await params;
  const upstreamFile = ALLOWED_FILES[file];
  if (!upstreamFile) {
    return NextResponse.json({ error: 'Invalid file' }, { status: 400 });
  }

  const tenantId = req.nextUrl.searchParams.get('tenantId') || '';
  const format = req.nextUrl.searchParams.get('format') || '';
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
  const qs = format ? `?format=${encodeURIComponent(format)}` : '';
  const upstream = await fetch(
    `${apiURL}/payroll/reports/periods/${periodId}/${upstreamFile}${qs}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Tenant-ID': tenantId,
      },
    },
  );

  if (!upstream.ok) {
    return NextResponse.json({ error: 'export failed' }, { status: upstream.status });
  }

  const contentDisposition = upstream.headers.get('content-disposition') || `attachment; filename="${file}"`;
  const body = await upstream.arrayBuffer();

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': contentDisposition,
    },
  });
}
