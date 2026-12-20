import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
import { OrderDemandsPanel } from './OrderDemandsPanel';
import { OrderAdvancedCostPanel } from './OrderAdvancedCostPanel';
import { OrderOutputPlanPanel } from './OrderOutputPlanPanel';
import { OrderSubcontractsPanel } from './OrderSubcontractsPanel';
import { applyOverheadAction, demandsAction, overheadApplicationsAction, outputPlanAction, subcontractsAction, wipAtAction } from '../actions';
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('./AccountingCostSourcePicker', () => ({ AccountingCostSourcePicker: () => null }));
vi.mock('@/features/store/parties/actions', () => ({ listPartiesAction: vi.fn() }));
vi.mock('@/features/inventory/components/VariantPicker', () => ({ VariantPicker: () => null }));
vi.mock('../actions', () => ({ applyOverheadAction: vi.fn(), demandsAction: vi.fn(), demandOptionsAction: vi.fn(), saveDemandsAction: vi.fn(), overheadApplicationsAction: vi.fn(), reverseOverheadAction: vi.fn(), wipAtAction: vi.fn(), productionResourcesAction: vi.fn(), outputPlanAction: vi.fn(), saveOutputPlanAction: vi.fn(), subcontractsAction: vi.fn(), createSubcontractAction: vi.fn(), subcontractEventAction: vi.fn(), closeSubcontractAction: vi.fn(), reverseSubcontractEventAction: vi.fn(), subcontractStateAction: vi.fn(), listProductionCostsAction: vi.fn() }));
beforeEach(() => { vi.mocked(overheadApplicationsAction).mockResolvedValue({ status: 'success', data: [] }); vi.mocked(subcontractsAction).mockResolvedValue({ status: 'success', data: [] }); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('does not request demand, contractor or financial data without permission', () => {
 render(<PermissionsProvider permissions={['prd:order:read']}><OrderDemandsPanel tenantId="t" orderId="o" status="released" /><OrderAdvancedCostPanel tenantId="t" orderId="o" status="released" /><OrderSubcontractsPanel tenantId="t" orderId="o" planned="2" status="released" warehouses={[]} issues={[]} receipts={[]} /></PermissionsProvider>); expect(screen.queryByRole('button')).toBeNull(); expect(demandsAction).not.toHaveBeenCalled(); expect(overheadApplicationsAction).not.toHaveBeenCalled(); expect(subcontractsAction).not.toHaveBeenCalled();
});
it('shows a changed sales source without offering to rewrite a released plan', async () => {
 const source = { source_type: 'shop_order' as const, source_order_id: 's', source_line_id: 'l', product_id: 'p', variant_id: 'v', number: '101', customer: 'مشتری', status: 'paid', quantity: '3', delivered_quantity: '0' };
 vi.mocked(demandsAction).mockResolvedValue({ status: 'success', data: { rows: [{ id: 'a', source_type: 'shop_order', source_line_id: 'l', quantity: '2', snapshot: source, current: { ...source, status: 'cancelled' }, changed: true, produced_quantity: '1', remaining_quantity: '1' }], stock_planned_quantity: '2', stock_produced_quantity: '0', allocation_policy: 'sequence' } });
 render(<PermissionsProvider permissions={['prd:demand:read', 'prd:demand:manage', 'prd:order:update']}><OrderDemandsPanel tenantId="t" orderId="o" status="released" /></PermissionsProvider>); fireEvent.click(screen.getByText('تقاضای مشتری و تولید برای موجودی (اختیاری)')); expect(await screen.findByText('سفارش مرجع تغییر کرده')).toBeTruthy(); expect(screen.queryByText('ویرایش تخصیص')).toBeNull();
});
it('shows product quantities to an operator without exposing allocation money', async () => {
 vi.mocked(outputPlanAction).mockResolvedValue({ status: 'success', data: { method: 'weighted', rows: [{ id: 'x', variant_id: 'v', role: 'main', name: 'محصول اصلی', planned_quantity: '2', received_quantity: '1', weight: '1' }, { id: 'y', variant_id: 'w', role: 'joint', name: 'محصول مشترک', planned_quantity: '4', received_quantity: '4', weight: '1' }] } });
 render(<PermissionsProvider permissions={['prd:order:read']}><OrderOutputPlanPanel tenantId="t" orderId="o" planned="2" status="released" /></PermissionsProvider>); fireEvent.click(screen.getByText('چندمحصولی و تخصیص خروجی (اختیاری)')); expect(await screen.findByText('محصول مشترک · مشترک')).toBeTruthy(); expect(screen.queryByText(/بهای تخصیص‌یافته:/)).toBeNull(); expect(screen.queryByText('تنظیم برنامه خروجی‌ها')).toBeNull();
});
it('keeps an overhead request key stable after a failed response', async () => {
 vi.mocked(applyOverheadAction).mockResolvedValue({ status: 'error', message: 'خطای شبکه' });
 render(<PermissionsProvider permissions={['prd:cost:read', 'prd:cost:create', 'prd:overhead:apply']}><OrderAdvancedCostPanel tenantId="t" orderId="o" status="in_progress" /></PermissionsProvider>); fireEvent.click(screen.getByText('قواعد سربار و WIP تاریخ‌دار (پیشرفته)')); fireEvent.click(screen.getByText('محاسبه و تخصیص سربار')); fireEvent.change(screen.getByLabelText('گروه سربار'), { target: { value: 'electricity' } }); fireEvent.click(screen.getByText('ثبت تخصیص سربار')); expect(await screen.findByText('خطای شبکه')).toBeTruthy(); await waitFor(() => expect((screen.getByText('ثبت تخصیص سربار') as HTMLButtonElement).disabled).toBe(false)); const key = vi.mocked(applyOverheadAction).mock.calls[0][2].request_key; fireEvent.click(screen.getByText('ثبت تخصیص سربار')); await waitFor(() => expect(applyOverheadAction).toHaveBeenCalledTimes(2)); expect(vi.mocked(applyOverheadAction).mock.calls[1][2].request_key).toBe(key);
});
it('requests WIP for the selected date and identifies reconstructed history', async () => {
 vi.mocked(wipAtAction).mockResolvedValue({ status: 'success', data: { as_of: '2026-06-03', material_cost: '40', labor_cost: '20', overhead_cost: '0', allocated_cost: '30', wip_cost: '30', reconstructed_history: true, total: 0, rows: [] } });
 render(<PermissionsProvider permissions={['prd:cost:read']}><OrderAdvancedCostPanel tenantId="t" orderId="o" status="in_progress" /></PermissionsProvider>); fireEvent.click(screen.getByText('قواعد سربار و WIP تاریخ‌دار (پیشرفته)')); fireEvent.change(screen.getByLabelText('تاریخ WIP'), { target: { value: '1405/03/13' } }); fireEvent.blur(screen.getByLabelText('تاریخ WIP')); fireEvent.click(screen.getByText('نمایش WIP')); expect(await screen.findByText(/بخشی از بازه پیش از ثبت تاریخچه کامل است/)).toBeTruthy(); expect(vi.mocked(wipAtAction).mock.calls[0]).toEqual(['t', 'o', '2026-06-03', 1]);
});
