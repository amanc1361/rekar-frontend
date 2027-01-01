import { afterEach, expect, it, vi } from 'vitest';
import {
  attachmentBackendPath,
  downloadAttachment,
  isImageAttachment,
} from './downloadAttachment';

const tenant = '0859d30d-55ef-4df2-9b73-776c7a471089';
const ticket = '9bd28319-8272-43b4-ac58-5ce8dae8ca4b';
const att = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const downloadUrl = `/api/v1/support/tickets/${ticket}/attachments/${att}/download`;

afterEach(() => vi.unstubAllGlobals());

it('پیشوند /api/v1 از download_url برداشته می‌شود تا base API دوباره چسبانده نشود', () => {
  expect(attachmentBackendPath(downloadUrl)).toBe(
    `/support/tickets/${ticket}/attachments/${att}/download`,
  );
  expect(attachmentBackendPath(`/fixed-assets/assets/${ticket}/attachments/${att}/download`)).toBe(
    `/fixed-assets/assets/${ticket}/attachments/${att}/download`,
  );
});

it.each([
  'https://evil.example/api/v1/support/tickets/x/attachments/y/download',
  '//evil.example/x',
  '/api/v1/support/../backup/1/download',
  '',
])('آدرس نامعتبر پیوست رد می‌شود: %s', (url) => {
  expect(() => attachmentBackendPath(url)).toThrow('آدرس پیوست نامعتبر است');
});

it('دانلود از route احرازشده‌ی فرانت با tenantId انجام و blob ذخیره می‌شود', async () => {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response('file-bytes', {
      headers: { 'Content-Disposition': 'attachment; filename="scan.pdf"' },
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  const createObjectURL = vi.fn(() => 'blob:fake');
  const revokeObjectURL = vi.fn();
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(() => undefined);

  await downloadAttachment(downloadUrl, 'scan.pdf', { tenantId: tenant });

  const [url, init] = fetchMock.mock.calls[0];
  const parsed = new URL(url, 'http://internal');
  expect(parsed.pathname).toBe('/api/attachments/download');
  expect(parsed.searchParams.get('tenantId')).toBe(tenant);
  expect(parsed.searchParams.get('path')).toBe(
    `/support/tickets/${ticket}/attachments/${att}/download`,
  );
  expect(init).toEqual({ credentials: 'same-origin', cache: 'no-store' });
  expect(click).toHaveBeenCalledTimes(1);
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake');
  click.mockRestore();
});

it('حالت ادمین پلتفرم با admin=1 به route می‌رود', async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response('x'));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal(
    'URL',
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:fake'), revokeObjectURL: vi.fn() }),
  );
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(() => undefined);

  await downloadAttachment(downloadUrl, 'scan.pdf', { tenantId: tenant, admin: true });

  const parsed = new URL(fetchMock.mock.calls[0][0], 'http://internal');
  expect(parsed.searchParams.get('admin')).toBe('1');
  click.mockRestore();
});

it('خطای سرور با پیام فارسی پرتاب می‌شود', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'دسترسی به این پیوست ندارید' }), { status: 403 }),
    ),
  );
  await expect(downloadAttachment(downloadUrl, 'scan.pdf', { tenantId: tenant })).rejects.toThrow(
    'دسترسی به این پیوست ندارید',
  );
});

it('تصویر از روی content_type یا پسوند شناخته می‌شود', () => {
  expect(isImageAttachment('image/png', 'scan')).toBe(true);
  expect(isImageAttachment('application/octet-stream', 'photo.JPG')).toBe(true);
  expect(isImageAttachment('application/pdf', 'doc.pdf')).toBe(false);
});
