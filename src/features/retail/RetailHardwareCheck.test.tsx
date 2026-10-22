import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { RetailHardwareCheck } from './RetailHardwareCheck';
import type { Register } from '@/features/pos/types';

const register = {
  id: 'register-a', name: 'صندوق اصلی', receipt_paper: 'receipt', is_active: true,
  warehouse_id: 'warehouse', cash_account_id: 'cash', card_account_id: null, walk_in_party_id: null,
  vat_enabled: false, send_to_tax: false, open_shift: null, price_list_id: null, max_discount_percent: '0',
} satisfies Register;

beforeEach(() => localStorage.clear());

it('confirms a scanner only after receiving a non-empty code followed by Enter', () => {
  render(<RetailHardwareCheck tenantId="tenant-a" registers={[register]} scaleEnabled={false} />);
  const input = screen.getByLabelText('آزمون بارکدخوان');
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(screen.getByText('۰ از ۳ کنترل تأیید شده است.')).toBeTruthy();
  fireEvent.change(input, { target: { value: '6260000000017' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(screen.getByText(/کد دریافت شد/).textContent).toContain('6260000000017');
  expect(screen.getByText('۱ از ۳ کنترل تأیید شده است.')).toBeTruthy();
  expect(JSON.parse(localStorage.getItem('rekar.retail.hardware.tenant-a') ?? '{}').scanner).toBe(true);
});
