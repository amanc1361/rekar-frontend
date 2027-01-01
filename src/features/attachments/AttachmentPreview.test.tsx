import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AttachmentPreview } from './AttachmentPreview';

const tenant = '0859d30d-55ef-4df2-9b73-776c7a471089';
const downloadUrl =
  '/api/v1/support/tickets/9bd28319-8272-43b4-ac58-5ce8dae8ca4b/attachments/7c9e6679-7425-40de-944b-e07fc1f90ae7/download';

beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    }),
  });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: vi.fn(),
  });
  vi.stubGlobal('fetch', vi.fn());
  vi.stubGlobal(
    'URL',
    Object.assign(URL, {
      createObjectURL: vi.fn(() => 'blob:preview'),
      revokeObjectURL: vi.fn(),
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it('تصویر پیوست با blob احرازشده نمایش داده و object URL هنگام بستن آزاد می‌شود', async () => {
  vi.mocked(fetch).mockResolvedValue(
    new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } }),
  );
  const onClose = vi.fn();
  const { unmount } = render(
    <AttachmentPreview downloadUrl={downloadUrl} fileName="scan.png" tenantId={tenant} onClose={onClose} />,
  );
  expect((await screen.findByRole('img')).getAttribute('src')).toBe('blob:preview');
  const [url] = vi.mocked(fetch).mock.calls[0];
  const parsed = new URL(String(url), 'http://internal');
  expect(parsed.pathname).toBe('/api/attachments/download');
  expect(parsed.searchParams.get('tenantId')).toBe(tenant);
  expect(parsed.searchParams.get('path')).not.toContain('/api/v1');
  fireEvent.click(screen.getByRole('button', { name: 'بستن پیش‌نمایش پیوست' }));
  expect(onClose).toHaveBeenCalled();
  unmount();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
});

it('خطای دسترسی با پیام فارسی نشان داده می‌شود و تصویری رندر نمی‌شود', async () => {
  vi.mocked(fetch).mockResolvedValue(
    new Response(JSON.stringify({ error: 'دسترسی به این پیوست ندارید' }), { status: 403 }),
  );
  render(
    <AttachmentPreview downloadUrl={downloadUrl} fileName="scan.png" tenantId={tenant} onClose={vi.fn()} />,
  );
  await screen.findByText('دسترسی به این پیوست ندارید');
  expect(screen.queryByRole('img')).toBeNull();
});
