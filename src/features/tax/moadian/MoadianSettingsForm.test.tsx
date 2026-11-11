import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MoadianSettingsForm } from './MoadianSettingsForm';

const mocks = vi.hoisted(() => ({ save: vi.fn(), test: vi.fn(), audit: vi.fn() }));
vi.mock('./actions', () => ({
  saveMoadianSettingsAction: mocks.save,
  testMoadianConnectionAction: mocks.test,
  getMoadianSettingsAuditAction: mocks.audit,
  generateMoadianKeyMaterialAction: vi.fn(),
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

const initial = {
  api_version: 'v1' as const, vat_called: true, memory_id: 'A1B2C3', economic_code: '14001234567', key_configured: false, key_fingerprint: '',
  certificate_configured: false, is_active: false, official_connection: 'اتصال رسمی', updated_by: null, updated_at: null,
  csr_defaults: { organization: 'شرکت نمونه', national_id: '14001234567' },
};

it('saves only RSA credential input and refreshes the security audit', async () => {
  mocks.save.mockResolvedValue({ status: 'success', data: { ...initial, key_configured: true, key_fingerprint: 'a'.repeat(64), is_active: true, updated_at: '2026-11-09T10:00:00Z' } });
  mocks.audit.mockResolvedValue({ status: 'success', data: [] });
  render(<MoadianSettingsForm tenantId="tenant-a" initial={initial} audit={[]} />);

  fireEvent.change(screen.getByLabelText('کلید خصوصی (PEM)'), { target: { value: '-----BEGIN PRIVATE KEY-----\nkey\n-----END PRIVATE KEY-----' } });
  fireEvent.click(screen.getByLabelText('اتصال فعال'));
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));

  await waitFor(() => expect(mocks.save).toHaveBeenCalledWith('tenant-a', expect.objectContaining({
    api_version: 'v1', vat_called: true, memory_id: 'A1B2C3', private_key_pem: expect.stringContaining('PRIVATE KEY'), remove_private_key: false,
    remove_certificate: false, is_active: true,
  })));
  await waitFor(() => expect(mocks.audit).toHaveBeenCalledWith('tenant-a'));
});

it('saves the official VAT call status explicitly', async () => {
  mocks.save.mockResolvedValue({ status: 'success', data: { ...initial, vat_called: false } });
  mocks.audit.mockResolvedValue({ status: 'success', data: [] });
  render(<MoadianSettingsForm tenantId="tenant-a" initial={initial} audit={[]} />);

  fireEvent.change(screen.getByLabelText('وضعیت فراخوان مالیات بر ارزش افزوده'), { target: { value: 'not_called' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledWith('tenant-a', expect.objectContaining({ vat_called: false })));
});

it('keeps v1 as default and can explicitly select v2', async () => {
  mocks.save.mockResolvedValue({ status: 'success', data: { ...initial, api_version: 'v2' as const } });
  mocks.audit.mockResolvedValue({ status: 'success', data: [] });
  render(<MoadianSettingsForm tenantId="tenant-a" initial={initial} audit={[]} />);

  expect((screen.getByLabelText('نسخه اتصال سامانه مودیان') as HTMLSelectElement).value).toBe('v1');
  fireEvent.change(screen.getByLabelText('نسخه اتصال سامانه مودیان'), { target: { value: 'v2' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledWith('tenant-a', expect.objectContaining({ api_version: 'v2' })));
});

it('marks an official failure as failure and clears stale results after editing', async () => {
  mocks.test.mockResolvedValue({ status: 'success', data: {
    configuration_ok: true, official_ok: false, problems: [], official: 'دریافت توکن ناموفق', tested_at: '2026-11-09T10:00:00Z',
  } });
  render(<MoadianSettingsForm tenantId="tenant-a" initial={{ ...initial, key_configured: true, key_fingerprint: 'b'.repeat(64), is_active: true }} audit={[]} />);

  fireEvent.click(screen.getByRole('button', { name: 'تست ارتباط تنظیمات ذخیره‌شده' }));
  expect(await screen.findByText(/دریافت توکن ناموفق/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText('شناسه‌ی یکتای حافظه‌ی مالیاتی'), { target: { value: 'Z1B2C3' } });
  expect(screen.queryByText(/دریافت توکن ناموفق/)).toBeNull();
  expect((screen.getByRole('button', { name: 'تست ارتباط تنظیمات ذخیره‌شده' }) as HTMLButtonElement).disabled).toBe(true);
});

it('can explicitly remove a stored key and deactivates the connection', async () => {
  mocks.save.mockResolvedValue({ status: 'success', data: { ...initial } });
  mocks.audit.mockResolvedValue({ status: 'success', data: [] });
  render(<MoadianSettingsForm tenantId="tenant-a" initial={{ ...initial, key_configured: true, key_fingerprint: 'c'.repeat(64), is_active: true }} audit={[]} />);

  fireEvent.click(screen.getByLabelText('حذف کلید خصوصی ذخیره‌شده و غیرفعال‌کردن اتصال'));
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledWith('tenant-a', expect.objectContaining({ remove_private_key: true, is_active: false })));
});
