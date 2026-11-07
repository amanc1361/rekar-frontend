import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CommerceSettings } from './CommerceSettings';

const mocks = vi.hoisted(() => ({ save: vi.fn() }));
vi.mock('./actions', () => ({ saveShopSettingsAction: mocks.save }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('saves automatic publication as an explicit opt-in setting', async () => {
  const initial = {
    enabled: true,
    display_name: 'فروشگاه',
    warehouse_id: 'warehouse-a',
    price_list_id: null,
    bank_account_id: null,
    cod_cash_account_id: null,
    order_expiry_minutes: 60,
    cash_on_delivery: false,
    online_payment: false,
    auto_list_products: false,
  };
  mocks.save.mockResolvedValue({ status: 'success', data: { ...initial, auto_list_products: true } });

  render(<CommerceSettings tenantId="tenant-a" initial={initial} warehouses={[{ id: 'warehouse-a', title: 'انبار' }]}
    priceLists={[]} bankAccounts={[]} cashAccounts={[]} />);

  fireEvent.click(screen.getByRole('switch', { name: 'انتشار خودکار کالاهای جدید' }));
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));

  await waitFor(() => expect(mocks.save).toHaveBeenCalledWith('tenant-a', expect.objectContaining({
    warehouse_id: 'warehouse-a',
    auto_list_products: true,
  })));
});

