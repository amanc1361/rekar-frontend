import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { RetailShell } from './RetailShell';
vi.mock('next/navigation', () => ({ usePathname: () => '/retail/tenant-a/sales' }));
afterEach(cleanup);
it('keeps sales navigation in the retail workspace and gives an explicit return to the full workspace', () => {
  render(<RetailShell tenantId="tenant-a" tenantName="فروشگاه نمونه" userName="فروشنده" areas={['sales', 'shifts']}><p>صفحه فروش</p></RetailShell>);
  expect(screen.getByRole('link', { name: 'صندوق فروش' }).getAttribute('href')).toBe('/retail/tenant-a/sales');
  expect(screen.getByRole('link', { name: 'صندوق فروش' }).getAttribute('aria-current')).toBe('page');
  expect(screen.getByRole('link', { name: 'محیط کامل' }).getAttribute('href')).toBe('/tenants/tenant-a');
  expect(screen.queryByRole('link', { name: 'حساب‌های دریافت' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'گزارش دخل' })).toBeNull();
  expect(screen.getByText('صفحه فروش')).toBeTruthy();
});
