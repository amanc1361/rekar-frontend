import { afterEach, expect, it, vi } from 'vitest';
import { apiFetch } from './client';
afterEach(() => vi.unstubAllGlobals());
it('sends attachment FormData unchanged with authentication and a browser-generated multipart boundary', async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data: { attachment_name: 'invoice.pdf' } })));
  vi.stubGlobal('fetch', fetch);
  const form = new FormData(); form.set('file', new File(['%PDF-1.4'], 'invoice.pdf'));
  await apiFetch('/store/purchase-invoices/id/attachment', { method: 'POST', body: form, accessToken: 'test-token', tenantId: 'tenant' });
  const options = fetch.mock.calls[0][1];
  expect(options.body).toBe(form);
  expect(options.headers['Content-Type']).toBeUndefined();
  expect(options.headers.Authorization).toBe('Bearer test-token');
  expect(options.headers['X-Tenant-ID']).toBe('tenant');
});
