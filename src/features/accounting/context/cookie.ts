import 'server-only';
import { cookies } from 'next/headers';

const PREFIX = 'rekar_fy_';
const ONE_YEAR = 60 * 60 * 24 * 365;

export async function readSelectedFiscalYearId(tenantId: string): Promise<string | null> {
  const jar = await cookies();
  return jar.get(`${PREFIX}${tenantId}`)?.value ?? null;
}

export async function writeSelectedFiscalYearId(tenantId: string, fyId: string): Promise<void> {
  const jar = await cookies();
  jar.set(`${PREFIX}${tenantId}`, fyId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ONE_YEAR,
  });
}

export async function clearSelectedFiscalYearId(tenantId: string): Promise<void> {
  const jar = await cookies();
  jar.delete(`${PREFIX}${tenantId}`);
}
