import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PosApp, ZSummary } from './PosApp';
import type { Register, ShiftReport } from './types';
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('./actions', () => ({ openShiftAction: vi.fn(), closeShiftAction: vi.fn(), shiftReportAction: vi.fn() }));
vi.mock('./PosTerminal', () => ({ PosTerminal: () => <div>فروش</div> }));
vi.mock('@/features/treasury/core/ui', () => ({ AmountInput: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => <input value={value} onChange={(e) => onChange(e.target.value)} /> }));
vi.mock('./zprint', () => ({ printZReport: vi.fn() }));
beforeEach(() => localStorage.clear());
afterEach(cleanup);
const props = { tenantId: 'tenant-a', company: null, userName: '', canManage: true };
it('preserves the default register-creation link for the existing workspace', () => {
  render(<PosApp {...props} registers={[]} />);
  expect(screen.getByRole('link', { name: 'تعریف صندوق' }).getAttribute('href')).toBe('/tenants/tenant-a/storefront/registers');
});
it('uses the independent retail route when explicitly provided', () => {
  render(<PosApp {...props} registers={[]} registersHref="/retail/tenant-a/registers" storageKey="rekar.retail.tenant-a.register" />);
  expect(screen.getByRole('link', { name: 'تعریف صندوق' }).getAttribute('href')).toBe('/retail/tenant-a/registers');
});
it('does not select a register saved by another tenant or the existing workspace', () => {
  localStorage.setItem('rekar.pos.register', 'reg-a');
  localStorage.setItem('rekar.retail.tenant-b.register', 'reg-a');
  const registers = [{ id: 'reg-a', name: 'اول', is_active: true, open_shift: null }, { id: 'reg-b', name: 'دوم', is_active: true, open_shift: null }] as Register[];
  render(<PosApp {...props} registers={registers} storageKey="rekar.retail.tenant-a.register" />);
  expect(screen.getByRole('button', { name: /اول/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: /دوم/ })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'شروع فروش' })).toBeNull();
});
const report = { shift: { opening_float: '100', counted_cash: '120' }, sales_count: 0, total: '0', cash: '0', card: '0', credit: '0', refunds: '0', returns_count: 0, expected_cash: '120', difference: '0' } as ShiftReport;
it('shows linked cash movements while preserving the authoritative expected cash returned by the server', () => {
  render(<ZSummary r={{ ...report, cash_movements_in: '30', cash_movements_out: '10' }} />);
  expect(screen.getByText('دریافت نقد مرتبط با شیفت').parentElement?.textContent).toContain('۳۰');
  expect(screen.getByText('پرداخت نقد مرتبط با شیفت').parentElement?.textContent).toContain('۱۰');
  expect(screen.getByText('نقد مورد انتظار در کشو').parentElement?.textContent).toContain('۱۲۰');
});
it('keeps reports from older servers usable when movement totals are absent', () => {
  render(<ZSummary r={report} />);
  expect(screen.queryByText('دریافت نقد مرتبط با شیفت')).toBeNull();
  expect(screen.getByText('نقد مورد انتظار در کشو')).toBeTruthy();
});
