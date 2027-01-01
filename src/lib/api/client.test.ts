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

it('reads optional phase-2 lock fields from the error body', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
    success: false,
    error: {
      code: 'ACCOUNT_LOCKED', message: 'locked',
      retry_after_seconds: 600, locked_until: '2027-01-01T00:10:00Z', attempts_remaining: 0,
    },
  }), { status: 429 })));
  await expect(apiFetch('/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({
    code: 'ACCOUNT_LOCKED', status: 429, retryAfterSeconds: 600,
    lockedUntil: '2027-01-01T00:10:00Z', attemptsRemaining: 0,
  });
});

it('falls back to the Retry-After header and survives a non-JSON 429', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
    new Response('too many', { status: 429, headers: { 'Retry-After': '120' } }),
  ));
  await expect(apiFetch('/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({
    code: 'RATE_LIMITED', status: 429, retryAfterSeconds: 120,
  });
});
