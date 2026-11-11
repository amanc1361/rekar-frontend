import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MoadianKeyGenerator } from './MoadianKeyGenerator';

const generate = vi.hoisted(() => vi.fn());
vi.mock('./actions', () => ({ generateMoadianKeyMaterialAction: generate }));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

const settings = {
  api_version: 'v1' as const, vat_called: true, memory_id: '', economic_code: '', key_configured: false, key_fingerprint: '',
  certificate_configured: false, is_active: false, official_connection: 'رسمی', updated_by: null, updated_at: null,
  csr_defaults: { organization: 'شرکت ریکار', national_id: '14001234567' },
};

it('prefills tenant identity and generates and stores one-time key material', async () => {
  generate.mockResolvedValue({ status: 'success', data: {
    private_key_pem: 'PRIVATE', public_key_pem: 'PUBLIC', csr_pem: 'CSR', fingerprint: 'a'.repeat(64),
    private_key_saved: true, settings: { ...settings, key_configured: true, key_fingerprint: 'a'.repeat(64) },
  } });
  const changed = vi.fn();
  render(<MoadianKeyGenerator tenantId="tenant-a" settings={settings} onSettingsChanged={changed} />);

  expect((screen.getByLabelText('نام رسمی شرکت (O)') as HTMLInputElement).value).toBe('شرکت ریکار');
  expect((screen.getByLabelText('شناسه ملی (serialNumber)') as HTMLInputElement).value).toBe('14001234567');
  fireEvent.change(screen.getByLabelText('نام لاتین بدون فاصله (CN)'), { target: { value: 'RekarCompany' } });
  fireEvent.change(screen.getByLabelText('استان (ST)'), { target: { value: 'تهران' } });
  fireEvent.change(screen.getByLabelText('شهر (L)'), { target: { value: 'تهران' } });
  fireEvent.change(screen.getByLabelText('پست الکترونیکی'), { target: { value: 'finance@example.ir' } });
  fireEvent.click(screen.getByRole('button', { name: 'تولید کلیدها و CSR' }));

  await waitFor(() => expect(generate).toHaveBeenCalledWith('tenant-a', expect.objectContaining({
    common_name: 'RekarCompany', organization: 'شرکت ریکار', national_id: '14001234567', email: 'finance@example.ir', save_private_key: true,
  })));
  expect(await screen.findByText('کلید خصوصی برای شرکت جاری ثبت و اتصال', { exact: false })).toBeTruthy();
  expect(changed).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'دانلود کلید خصوصی' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'دانلود کلید عمومی' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'دانلود CSR' })).toBeTruthy();
});
