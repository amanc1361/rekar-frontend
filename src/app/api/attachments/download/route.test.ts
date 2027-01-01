import { beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from './route';

const mocks = vi.hoisted(() => ({ file: vi.fn(), cookie: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ apiAuthedFile: mocks.file }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: mocks.cookie }),
}));

const tenant = '0859d30d-55ef-4df2-9b73-776c7a471089';
const parent = '9bd28319-8272-43b4-ac58-5ce8dae8ca4b';
const att = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

function request(params: Record<string, string>) {
  const qs = new URLSearchParams(params);
  return GET(new NextRequest(`https://rekar.ir/api/attachments/download?${qs.toString()}`));
}

beforeEach(() => vi.clearAllMocks());

it.each([
  `/support/tickets/${parent}/attachments/${att}/download`,
  `/fixed-assets/assets/${parent}/attachments/${att}/download`,
  `/sales/documents/${parent}/attachments/${att}/download`,
])('پیوست سه حوزه با مسیر و شرکت درست از بک‌اند احرازشده گرفته می‌شود: %s', async (path) => {
  mocks.file.mockResolvedValue(
    new Response('file-bytes', {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="scan.pdf"',
      },
    }),
  );
  const res = await request({ tenantId: tenant, path });
  expect(mocks.file).toHaveBeenCalledWith(path, tenant);
  expect(res.status).toBe(200);
  expect(await res.text()).toBe('file-bytes');
  expect(res.headers.get('Content-Disposition')).toContain('scan.pdf');
  expect(res.headers.get('Cache-Control')).toBe('private, no-store');
});

it('download_url کامل با /api/v1 هم پذیرفته و پیشوندش برداشته می‌شود', async () => {
  mocks.file.mockResolvedValue(new Response('x'));
  await request({
    tenantId: tenant,
    path: `/api/v1/support/tickets/${parent}/attachments/${att}/download`,
  });
  expect(mocks.file).toHaveBeenCalledWith(
    `/support/tickets/${parent}/attachments/${att}/download`,
    tenant,
  );
});

it.each([
  '/accounting/journal',
  '/backup/123/download',
  `/support/tickets/${parent}/attachments/${att}`,
  `/support/tickets/${parent}/attachments/${att}/download/extra`,
  `//evil.example/support/tickets/${parent}/attachments/${att}/download`,
  `/support/../backup/${att}/download`,
  '/sales/pricelists',
])('مسیر خارج از فهرست پیوست‌ها رد می‌شود: %s', async (path) => {
  const res = await request({ tenantId: tenant, path });
  expect(res.status).toBe(400);
  expect(mocks.file).not.toHaveBeenCalled();
});

it('بدون شرکت معتبر در حالت کاربر رد می‌شود', async () => {
  const res = await request({
    path: `/support/tickets/${parent}/attachments/${att}/download`,
  });
  expect(res.status).toBe(400);
  expect(mocks.file).not.toHaveBeenCalled();
});

it.each([401, 403, 404])('رد دسترسی بک‌اند با همان وضعیت و پیام فارسی برمی‌گردد: %s', async (status) => {
  mocks.file.mockResolvedValue(
    new Response(JSON.stringify({ error: { message: 'دسترسی ندارید' } }), { status }),
  );
  const res = await request({
    tenantId: tenant,
    path: `/fixed-assets/assets/${parent}/attachments/${att}/download`,
  });
  expect(res.status).toBe(status);
  expect(await res.json()).toEqual({ error: 'دسترسی ندارید' });
});

it('حالت ادمین با توکن pa_token و هدر tenant به بک‌اند می‌زند', async () => {
  mocks.cookie.mockReturnValue({ value: 'admin-token' });
  const fetchMock = vi.fn().mockResolvedValue(
    new Response('img', { headers: { 'Content-Type': 'image/png' } }),
  );
  vi.stubGlobal('fetch', fetchMock);
  const path = `/support/tickets/${parent}/attachments/${att}/download`;
  const res = await request({ tenantId: tenant, path, admin: '1' });
  expect(res.status).toBe(200);
  expect(mocks.file).not.toHaveBeenCalled();
  const [url, init] = fetchMock.mock.calls[0];
  expect(String(url).endsWith(path)).toBe(true);
  expect(String(url)).not.toContain('/api/v1/api/v1');
  expect(init.headers).toEqual({
    Authorization: 'Bearer admin-token',
    'X-Tenant-ID': tenant,
  });
  vi.unstubAllGlobals();
});

it('حالت ادمین بدون کوکی نشست ۴۰۱ فارسی می‌دهد', async () => {
  mocks.cookie.mockReturnValue(undefined);
  const res = await request({
    tenantId: tenant,
    path: `/support/tickets/${parent}/attachments/${att}/download`,
    admin: '1',
  });
  expect(res.status).toBe(401);
  expect(await res.json()).toEqual({
    error: 'نشست ادمین منقضی شده است؛ دوباره وارد شوید',
  });
});
