import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ZarinpalSettings } from './ZarinpalSettings';
import type { ZarinpalSettings as Settings } from '@/features/platform-admin/api';
const save = vi.hoisted(() => vi.fn());
vi.mock('@/features/platform-admin/actions', () => ({ saveZarinpalSettingsAction: save }));
const initial: Settings = { provider: 'zibal', merchant_id: '', has_parsian_pin: false, has_zibal_merchant: false, is_sandbox: false, callback_url: '', updated_at: '' };
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('requires a live merchant, saves it separately, and clears the secret after saving', async () => {
  save.mockResolvedValue({ status: 'success', data: { ...initial, has_zibal_merchant: true } });
  render(<ZarinpalSettings initial={initial} />);
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  expect(save).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('مرچنت زیبال'), { target: { value: 'secret-merchant' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ provider: 'zibal', zibal_merchant: 'secret-merchant', is_sandbox: false })));
  await waitFor(() => expect((screen.getByLabelText('مرچنت زیبال') as HTMLInputElement).value).toBe(''));
  expect(screen.getByText('پیکربندی شده')).toBeTruthy();
});

it('preserves an existing merchant when saving with an empty password field', async () => {
  save.mockResolvedValue({ status: 'success', data: { ...initial, has_zibal_merchant: true } });
  render(<ZarinpalSettings initial={{ ...initial, has_zibal_merchant: true }} />);
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ zibal_merchant: undefined, provider: 'zibal' })));
});

it('allows sandbox without a real merchant and keeps the existing providers available', async () => {
  save.mockResolvedValue({ status: 'success', data: { ...initial, is_sandbox: true } });
  render(<ZarinpalSettings initial={initial} />);
  expect(screen.getByRole('option', { name: 'زرین‌پال' })).toBeTruthy();
  expect(screen.getByRole('option', { name: 'بانک پارسیان' })).toBeTruthy();
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ provider: 'zibal', is_sandbox: true, zibal_merchant: undefined })));
});
