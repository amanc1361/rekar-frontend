import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { BillingManager } from './BillingManager';
import { PricingCalculator } from '@/features/marketing/components/PricingCalculator';
const mocks = vi.hoisted(() => ({ price: vi.fn(), period: vi.fn(), vat: vi.fn() }));
vi.mock('@/features/platform-admin/actions', () => ({ updateModulePriceAction: mocks.price, updateBillingPeriodAction: mocks.period, updateBillingSettingsAction: mocks.vat }));
vi.mock('@/features/accounting/components/MoneyInput', () => ({ MoneyInput: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => <input value={value} onChange={(e) => onChange(e.target.value)} /> }));
const retail = { code: 'RETAIL', name: 'نسخه فروشگاهی', description: '', sort_order: 96, monthly_price: '5000000', discount_percent: '0', is_core: false, is_purchasable: true, requires: ['SAL', 'TREASURY'] };
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('lists RETAIL in prices and saves its price as optional without creating a subscription', async () => {
  mocks.price.mockResolvedValue({ status: 'success', data: {} });
  render(<BillingManager modules={[retail]} periods={[]} vat={{ enabled: true, rate_percent: '10' }} />);
  const row = screen.getByText('RETAIL').closest('tr')!;
  expect((within(row).getByRole('checkbox', { name: 'هسته بودن نسخه فروشگاهی' }) as HTMLInputElement).disabled).toBe(true);
  expect(mocks.price).not.toHaveBeenCalled();
  fireEvent.change(within(row).getAllByRole('textbox')[0], { target: { value: '650000' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره‌ی همه‌ی تغییرات' }));
  await waitFor(() => expect(mocks.price).toHaveBeenCalledWith('RETAIL', { monthly_price: '6500000', discount_percent: '0', is_core: false, is_purchasable: true }));
});

it('shows RETAIL as an optional choice in public prices', () => {
  render(<PricingCalculator modules={[{ ...retail, requires: [] }]} periods={[{ code: 'monthly', name: 'ماهانه', months: 1, discount_percent: '0' }]} vat={{ enabled: true, rate_percent: '10' }} />);
  const choice = screen.getByRole('button', { name: /نسخه فروشگاهی/ });
  expect(screen.getByText('۰ ماژول انتخاب شده')).toBeTruthy();
  fireEvent.click(choice);
  expect(screen.getByText('۱ ماژول انتخاب شده')).toBeTruthy();
});
