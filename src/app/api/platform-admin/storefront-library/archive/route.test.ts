import { beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from './route';

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), cookies: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: mocks.cookies }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.cookies.mockResolvedValue({ get: () => ({ value: 'platform-token' }) });
  vi.stubGlobal('fetch', mocks.fetch);
});

it('forwards a protected ZIP preview to the central catalog endpoint', async () => {
  mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ success: true, data: { templates: [], modules: [], media: 0 } })));
  const response = await POST(new NextRequest('https://rekar.ir/api/platform-admin/storefront-library/archive?mode=preview', {
    method: 'POST', body: new Uint8Array([1, 2, 3]), headers: { 'Content-Type': 'application/zip' },
  }));
  expect(response.status).toBe(200);
  expect(mocks.fetch).toHaveBeenCalledWith(expect.stringContaining('/platform-admin/storefront-library/archive/preview'), expect.objectContaining({
    method: 'POST', headers: expect.objectContaining({ Authorization: 'Bearer platform-token' }),
  }));
});

it('whitelists import metadata and rejects unauthenticated access', async () => {
  mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ success: true, data: { kind: 'templates' } })));
  await POST(new NextRequest('https://rekar.ir/api/platform-admin/storefront-library/archive?mode=import&kind=templates&key=safe-template&category=fashion&unknown=secret', {
    method: 'POST', body: new Uint8Array([1]),
  }));
  const upstream = String(mocks.fetch.mock.calls[0][0]);
  expect(upstream).toContain('kind=templates');
  expect(upstream).toContain('key=safe-template');
  expect(upstream).not.toContain('unknown');

  mocks.cookies.mockResolvedValue({ get: () => undefined });
  const denied = await POST(new NextRequest('https://rekar.ir/api/platform-admin/storefront-library/archive?mode=preview', { method: 'POST', body: new Uint8Array([1]) }));
  expect(denied.status).toBe(401);
});
