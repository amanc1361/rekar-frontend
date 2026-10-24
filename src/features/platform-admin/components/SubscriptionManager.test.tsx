import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SubscriptionManager, subscriptionLastDay } from './SubscriptionManager';

const mocks = vi.hoisted(() => ({ list: vi.fn(), save: vi.fn(), cancel: vi.fn(), confirm: vi.fn() }));
vi.mock('../actions', () => ({ moduleSubscriptionsAction: mocks.list, manualSubscriptionAction: mocks.save, cancelSubscriptionAction: mocks.cancel }));
vi.mock('@/components/ui/ConfirmDialog', () => ({ confirmAction: mocks.confirm }));
vi.mock('@/features/accounting/components/JalaliCalender', () => ({ JalaliDateInput: ({ id, value, onChange, disabled }: { id: string; value: string; onChange: (v: string) => void; disabled: boolean }) => <input id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} /> }));

beforeEach(() => {
  mocks.list.mockResolvedValue({ status: 'success', data: [
    { module_code: 'SAL', module_name: 'فروش', expires_at: '2027-03-20T20:30:00Z', is_active: true, is_trial: false, cancelled_at: null },
    { module_code: 'INV', module_name: 'انبار', expires_at: '2026-01-01T20:30:00Z', is_active: false, is_trial: false, cancelled_at: '2026-01-01T00:00:00Z' },
  ] });
  mocks.save.mockResolvedValue({ status: 'success', data: { ok: true } });
  mocks.cancel.mockResolvedValue({ status: 'success', data: { ok: true } });
  mocks.confirm.mockResolvedValue(true);
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('admin subscription dates', () => {
  it('sends an exact end date for the existing module only, including a reduction', async () => {
    const changed = vi.fn();
    render(<SubscriptionManager tenantId="tenant-a" onChanged={changed} />);
    const input = await screen.findByLabelText('تاریخ پایان فروش');
    fireEvent.change(input, { target: { value: '2026-10-21' } });
    fireEvent.click(screen.getByRole('button', { name: /^ذخیره تاریخ$/ }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith('tenant-a', '2026-10-21', ['SAL']));
    await waitFor(() => expect(changed).toHaveBeenCalled());
    expect(await screen.findByLabelText('تاریخ پایان انبار')).toBeTruthy();
  });
  it('reactivates only the cancelled module with the selected end date and reloads its state', async () => {
    const changed = vi.fn();
    render(<SubscriptionManager tenantId="tenant-a" onChanged={changed} />);
    fireEvent.change(await screen.findByLabelText('تاریخ پایان انبار'), { target: { value: '2028-03-20' } });
    mocks.list.mockResolvedValue({ status: 'success', data: [
      { module_code: 'INV', module_name: 'انبار', expires_at: '2028-03-20T20:30:00Z', is_active: true, is_trial: false, cancelled_at: null },
    ] });
    fireEvent.click(screen.getByRole('button', { name: 'فعال‌سازی دوباره' }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith('tenant-a', '2028-03-20', ['INV']));
    await waitFor(() => expect(changed).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('button', { name: 'فعال‌سازی دوباره' })).toBeNull());
    expect(screen.getByRole('button', { name: 'لغو اشتراک ماژول' })).toBeTruthy();
  });
  it('keeps reactivation available and shows backend errors', async () => {
    mocks.save.mockResolvedValue({ status: 'error', message: 'تاریخ پایان معتبر نیست' });
    const changed = vi.fn();
    render(<SubscriptionManager tenantId="tenant-a" onChanged={changed} />);
    fireEvent.click(await screen.findByRole('button', { name: 'فعال‌سازی دوباره' }));
    expect(await screen.findByText('تاریخ پایان معتبر نیست')).toBeTruthy();
    expect(changed).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'فعال‌سازی دوباره' })).toBeTruthy();
  });
  it('does not reactivate when confirmation is dismissed', async () => {
    mocks.confirm.mockResolvedValue(false);
    render(<SubscriptionManager tenantId="tenant-a" />);
    fireEvent.click(await screen.findByRole('button', { name: 'فعال‌سازی دوباره' }));
    await waitFor(() => expect(mocks.confirm).toHaveBeenCalled());
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it('can cancel the whole subscription without changing access settings', async () => {
    render(<SubscriptionManager tenantId="tenant-a" />);
    fireEvent.click(await screen.findByRole('button', { name: 'لغو همه اشتراک‌ها' }));
    await waitFor(() => expect(mocks.cancel).toHaveBeenCalledWith('tenant-a', 'لغو توسط مدیر پلتفرم', undefined));
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it('does not mutate anything when confirmation is dismissed', async () => {
    mocks.confirm.mockResolvedValue(false);
    render(<SubscriptionManager tenantId="tenant-a" />);
    fireEvent.click(await screen.findByRole('button', { name: 'لغو اشتراک ماژول' }));
    await waitFor(() => expect(mocks.confirm).toHaveBeenCalled());
    expect(mocks.cancel).not.toHaveBeenCalled();
  });
  it('shows the last covered Tehran date, including UTC date boundary', () => {
    expect(subscriptionLastDay('2026-10-21T20:30:00Z')).toBe('2026-10-21');
    expect(subscriptionLastDay('2026-10-21T23:00:00Z')).toBe('2026-10-22');
    expect(subscriptionLastDay(null)).toBe('');
  });
});
