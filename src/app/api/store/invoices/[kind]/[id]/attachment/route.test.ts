import { beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from './route';
const mocks = vi.hoisted(() => ({ file: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ apiAuthedFile: mocks.file }));
const tenant = '0859d30d-55ef-4df2-9b73-776c7a471089';
const id = '9bd28319-8272-43b4-ac58-5ce8dae8ca4b';
function request(kind = 'sale', tenantId = tenant) {
  return GET(new NextRequest(`https://rekar.ir/api/store/invoices/${kind}/${id}/attachment?tenantId=${tenantId}`), { params: Promise.resolve({ kind, id }) });
}
beforeEach(() => vi.clearAllMocks());
it('proxies private file bytes and preserves authenticated tenant scope', async () => {
  mocks.file.mockResolvedValue(new Response('%PDF-1.4\n%%EOF', { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename=test.pdf' } }));
  const res = await request();
  expect(mocks.file).toHaveBeenCalledWith(`/store/sale-invoices/${id}/attachment`, tenant);
  expect(await res.text()).toBe('%PDF-1.4\n%%EOF');
  expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
  expect(res.headers.get('Content-Security-Policy')).toContain('sandbox');
});
it.each(['other', 'toString', '__proto__'])('rejects an unknown invoice kind %s', async (kind) => {
  expect((await request(kind)).status).toBe(400); expect(mocks.file).not.toHaveBeenCalled();
});
it('rejects missing tenant ids', async () => { expect((await request('sale', '')).status).toBe(400); expect(mocks.file).not.toHaveBeenCalled(); });
it.each([401, 403, 404])('preserves backend access denial %s', async (status) => {
  mocks.file.mockResolvedValue(new Response(JSON.stringify({ error: { message: 'دسترسی ندارید' } }), { status }));
  const res = await request(); expect(res.status).toBe(status); expect(await res.json()).toEqual({ error: 'دسترسی ندارید' });
});
