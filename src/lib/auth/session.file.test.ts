import { afterEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ access: vi.fn(), refresh: vi.fn(), set: vi.fn(), clear: vi.fn(), api: vi.fn() }));
vi.mock('./cookies', () => ({ getAccessToken: mocks.access, getRefreshToken: mocks.refresh, setAuthCookies: mocks.set, clearAuthCookies: mocks.clear }));
vi.mock('@/lib/api/client', () => ({ apiFetch: mocks.api, apiFetchWithMeta: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
import { apiAuthedFile } from './session';
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });
it('refreshes an expired session before retrying an authenticated file request', async () => {
  mocks.access.mockResolvedValue('expired'); mocks.refresh.mockResolvedValue('refresh-token');
  mocks.api.mockResolvedValue({ tokens: { access_token: 'renewed', refresh_token: 'next-refresh', access_expires_in: 900, refresh_expires_in: 3600 } });
  const fetch = vi.fn().mockResolvedValueOnce(new Response('', { status: 401 })).mockResolvedValueOnce(new Response('file'));
  vi.stubGlobal('fetch', fetch);
  expect(await (await apiAuthedFile('/store/sale-invoices/id/attachment', 'tenant')).text()).toBe('file');
  expect(fetch.mock.calls[1][1].headers).toMatchObject({ Authorization: 'Bearer renewed', 'X-Tenant-ID': 'tenant' });
  expect(mocks.set).toHaveBeenCalledOnce();
});
it('denies files without a valid session', async () => {
  mocks.access.mockResolvedValue(null); mocks.refresh.mockResolvedValue(null); vi.stubGlobal('fetch', vi.fn());
  await expect(apiAuthedFile('/file', 'tenant')).rejects.toMatchObject({ status: 401 }); expect(fetch).not.toHaveBeenCalled();
});
