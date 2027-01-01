import { beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from './route';

const mocks = vi.hoisted(() => ({ file: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ apiAuthedFile: mocks.file }));

const tenant = '0859d30d-55ef-4df2-9b73-776c7a471089';
const account = '9bd28319-8272-43b4-ac58-5ce8dae8ca4b';

function request(path: string, tenantId = tenant) {
  const qs = new URLSearchParams({ tenantId, path });
  return GET(new NextRequest(`https://rekar.ir/api/reports/xlsx?${qs.toString()}`));
}

beforeEach(() => vi.clearAllMocks());

it('گزارش حسابداری را با مسیر و شرکت درست از بک‌اند احرازشده می‌گیرد', async () => {
  mocks.file.mockResolvedValue(
    new Response('xlsx-bytes', {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="trial-balance.xlsx"',
      },
    }),
  );
  const res = await request('/accounting/reports/trial-balance?fiscal_year_id=abc&format=xlsx');
  expect(mocks.file).toHaveBeenCalledWith(
    '/accounting/reports/trial-balance?fiscal_year_id=abc&format=xlsx',
    tenant,
  );
  expect(res.status).toBe(200);
  expect(await res.text()).toBe('xlsx-bytes');
  expect(res.headers.get('Content-Disposition')).toContain('trial-balance.xlsx');
  expect(res.headers.get('Cache-Control')).toBe('private, no-store');
});

it('مسیر دارای شناسه (دفتر کل) و گزارش تولید مجازند و format=xlsx اجباری است', async () => {
  mocks.file.mockResolvedValue(new Response('x'));
  await request(`/accounting/reports/general-ledger/${account}?fiscal_year_id=abc`);
  expect(mocks.file).toHaveBeenCalledWith(
    `/accounting/reports/general-ledger/${account}?fiscal_year_id=abc&format=xlsx`,
    tenant,
  );
  await request('/manufacturing/reports/in-progress?format=xlsx');
  expect(mocks.file).toHaveBeenLastCalledWith('/manufacturing/reports/in-progress?format=xlsx', tenant);
});

it.each([
  '/accounting/journal',
  '/backup/123/download',
  '/accounting/reports/trial-balance/extra',
  '//evil.example/accounting/reports/trial-balance',
  'https://evil.example/accounting/reports/trial-balance',
  '/accounting/reports/../journal',
])('مسیر خارج از فهرست گزارش‌ها رد می‌شود: %s', async (path) => {
  const res = await request(path);
  expect(res.status).toBe(400);
  expect(mocks.file).not.toHaveBeenCalled();
});

it('شرکت نامعتبر رد می‌شود', async () => {
  const res = await request('/accounting/reports/trial-balance?format=xlsx', 'not-a-uuid');
  expect(res.status).toBe(400);
  expect(mocks.file).not.toHaveBeenCalled();
});

it.each([401, 403])('رد دسترسی بک‌اند با همان وضعیت برمی‌گردد: %s', async (status) => {
  mocks.file.mockResolvedValue(
    new Response(JSON.stringify({ error: { message: 'دسترسی ندارید' } }), { status }),
  );
  const res = await request('/accounting/reports/balance-sheet?format=xlsx');
  expect(res.status).toBe(status);
  expect(await res.json()).toEqual({ error: 'دسترسی ندارید' });
});
