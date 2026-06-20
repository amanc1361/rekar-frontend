import { type NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@/lib/auth/cookies';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const tenantId = req.nextUrl.searchParams.get('tenantId') || '';
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
  const upstream = await fetch(`${apiURL}/backup/${id}/download`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Tenant-ID': tenantId,
    },
  });

  if (!upstream.ok) {
    return NextResponse.json({ error: 'download failed' }, { status: upstream.status });
  }

  const contentDisposition = upstream.headers.get('content-disposition') || `attachment; filename="backup.zip"`;
  const body = await upstream.arrayBuffer();

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': contentDisposition,
    },
  });
}
