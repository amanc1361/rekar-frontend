import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
import { OrderReworkPanel } from './OrderReworkPanel';
import { linkReworkAction, reworkAction, reworkSourcesAction } from '../actions';
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('../actions', () => ({ linkReworkAction: vi.fn(), reworkAction: vi.fn(), reworkSourcesAction: vi.fn() }));
beforeEach(() => {
 vi.mocked(reworkAction).mockResolvedValue({ status: 'success', data: { incoming: null, outgoing: [] } });
 vi.mocked(reworkSourcesAction).mockResolvedValue({ status: 'success', data: { data: [{ id: 's1', order_no: 'PO-1', receipt_no: 'PR-1', quantity: '3', allocated_quantity: '1', warehouse_name: 'معیوب', warehouse_id: 'w1', batch_number: 'B1', serials: [], reason: 'خراش' }], total: 1 } });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });
function view(permissions: string[]) { return render(<PermissionsProvider permissions={permissions}><OrderReworkPanel tenantId="t" orderId="o" planned="2" status="draft" /></PermissionsProvider>); }
it('keeps rework references hidden without permission', () => { view(['prd:order:read']); expect(screen.queryByRole('button')).toBeNull(); expect(reworkAction).not.toHaveBeenCalled(); });
it('shows lineage without offering a link to read-only operators', async () => {
 vi.mocked(reworkAction).mockResolvedValue({ status: 'success', data: { incoming: { id: 'rw', source_order_id: 'original', source_receipt_id: 'r', quantity: '2', reason: 'اصلاح', receipt_no: 'PR-1', order_no: 'PO-1' }, outgoing: [] } });
 view(['prd:rework:read']); fireEvent.click(screen.getByText('دوباره‌کاری و دستورهای مرتبط (اختیاری)')); expect(await screen.findByText('مبدأ: PO-1 · PR-1')).toBeTruthy(); expect(screen.queryByText('تعیین مبدأ دوباره‌کاری')).toBeNull();
});
it('retains the request key if linking needs retry', async () => {
 vi.mocked(linkReworkAction).mockResolvedValue({ status: 'error', message: 'خطای شبکه' });
 view(['prd:rework:read', 'prd:rework:create', 'prd:order:update']); fireEvent.click(screen.getByText('دوباره‌کاری و دستورهای مرتبط (اختیاری)')); fireEvent.click(await screen.findByText('تعیین مبدأ دوباره‌کاری'));
 await waitFor(() => expect(screen.getByRole('option', { name: /PO-1 · PR-1/ })).toBeTruthy());
 fireEvent.change(screen.getByLabelText('رسید معیوب قابل اصلاح'), { target: { value: 's1' } }); fireEvent.change(screen.getByLabelText('علت و شرح اصلاح'), { target: { value: 'رفع خراش' } });
 fireEvent.click(screen.getByText('ثبت ارتباط')); expect(await screen.findByText('خطای شبکه')).toBeTruthy(); await waitFor(() => expect((screen.getByText('ثبت ارتباط') as HTMLButtonElement).disabled).toBe(false));
 const first = vi.mocked(linkReworkAction).mock.calls[0][2]; fireEvent.click(screen.getByText('ثبت ارتباط')); await waitFor(() => expect(linkReworkAction).toHaveBeenCalledTimes(2)); expect(vi.mocked(linkReworkAction).mock.calls[1][2].request_key).toBe(first.request_key); expect(first.quantity).toBe('2');
});
