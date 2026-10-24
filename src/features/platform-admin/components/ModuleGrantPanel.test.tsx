import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ModuleGrantPanel } from './ModuleGrantPanel';

const mocks = vi.hoisted(() => ({ catalog: vi.fn(), quote: vi.fn(), grant: vi.fn() }));
vi.mock('@/features/platform-admin/actions', () => ({ billingCatalogAction: mocks.catalog, billingQuoteAction: mocks.quote, grantModulesAction: mocks.grant }));
beforeEach(() => {
  mocks.catalog.mockResolvedValue({ status: 'success', data: { modules: [{ code: 'RETAIL', name: 'نسخه فروشگاهی', monthly_price: '5000000', discount_percent: '0', is_purchasable: true }], periods: [{ code: 'annual', name: 'سالانه', discount_percent: '0' }] } });
  mocks.quote.mockResolvedValue({ status: 'success', data: { lines: [{ module_code: 'RETAIL', module_name: 'نسخه فروشگاهی', line_total: '5000000' }], total: '5000000', months: 12 } });
  mocks.grant.mockResolvedValue({ status: 'success', data: {} });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('does not grant RETAIL until selected and explicitly activated for this company', async () => {
  render(<ModuleGrantPanel tenantId="company-a" />);
  const retail = await screen.findByRole('button', { name: /نسخه فروشگاهی/ });
  const activate = screen.getByRole('button', { name: 'فعال‌سازی برای این شرکت' }) as HTMLButtonElement;
  expect(activate.disabled).toBe(true);
  expect(mocks.grant).not.toHaveBeenCalled();
  fireEvent.click(retail);
  await waitFor(() => expect(activate.disabled).toBe(false));
  expect(mocks.grant).not.toHaveBeenCalled();
  fireEvent.click(activate);
  await waitFor(() => expect(mocks.grant).toHaveBeenCalledWith('company-a', { module_codes: ['RETAIL'], period_code: 'annual' }));
});

it('shows quote errors and prevents an incomplete grant', async () => {
  mocks.quote.mockResolvedValue({ status: 'error', message: 'پیش‌نیاز در دسترس نیست' });
  render(<ModuleGrantPanel tenantId="company-a" />);
  fireEvent.click(await screen.findByRole('button', { name: /نسخه فروشگاهی/ }));
  expect(await screen.findByText('پیش‌نیاز در دسترس نیست')).toBeTruthy();
  expect((screen.getByRole('button', { name: 'فعال‌سازی برای این شرکت' }) as HTMLButtonElement).disabled).toBe(true);
  expect(mocks.grant).not.toHaveBeenCalled();
});
