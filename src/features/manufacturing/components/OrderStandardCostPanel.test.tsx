import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
import { OrderStandardCostPanel } from './OrderStandardCostPanel';
import { assignStandardAction, compareStandardAction, listStandardsAction } from '../actions';
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('../actions', () => ({ assignStandardAction: vi.fn(), compareStandardAction: vi.fn(), listStandardsAction: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
function view(permissions: string[], status = 'draft') { return render(<PermissionsProvider permissions={permissions}><OrderStandardCostPanel tenantId="t" orderId="o" productId="p" bomId="b" status={status} /></PermissionsProvider>); }
const comparison = { standard: { id: 's1', product_id: 'p', bom_id: 'b', code: 'STD', name: 'هزینه ساخت', version: '1', material_per_unit: '12', labor_per_unit: '3', overhead_per_unit: '5', valid_from: '2026-01-01', valid_to: null, published_at: '2026-01-01' }, frozen: true, planned_quantity: '4', completed_quantity: '2', standard_budget: '80', actual_material_cost: '40', actual_labor_cost: '4', actual_overhead_cost: '0', actual_total_cost: '44', allocated_cost: '22', standard_completed_cost: '40', completed_variance: '-18', in_process_cost: '22' };
it('does not request financial data without cost read permission', () => { view(['prd:order:read']); expect(screen.queryByRole('button')).toBeNull(); expect(compareStandardAction).not.toHaveBeenCalled(); });
it('shows a frozen comparison without offering to replace the standard after approval', async () => { vi.mocked(compareStandardAction).mockResolvedValue({ status: 'success', data: comparison }); view(['prd:cost:read', 'prd:order:update'], 'released'); fireEvent.click(screen.getByText('بهای استاندارد و واقعی (اختیاری)')); expect(await screen.findByText('نسخه ثابت دستور')).toBeTruthy(); expect(screen.getByText('انحراف بهای خروجی')).toBeTruthy(); expect(screen.getByText('مانده هزینه در جریان ساخت')).toBeTruthy(); expect(screen.queryByText('ثبت نسخه انتخابی')).toBeNull(); expect(assignStandardAction).not.toHaveBeenCalled(); });
it('only offers published versions of the same BOM', async () => {
 vi.mocked(compareStandardAction).mockResolvedValue({ status: 'success', data: { ...comparison, standard: null, frozen: false } }); vi.mocked(listStandardsAction).mockResolvedValue({ status: 'success', data: { data: [comparison.standard, { ...comparison.standard, id: 's2', bom_id: 'other', name: 'فرمول دیگر' }, { ...comparison.standard, id: 's3', published_at: null, name: 'منتشرنشده' }], total: 3 } });
 view(['prd:cost:read', 'prd:order:update']); fireEvent.click(screen.getByText('بهای استاندارد و واقعی (اختیاری)')); await waitFor(() => expect(screen.getByRole('option', { name: 'هزینه ساخت · نسخه 1' })).toBeTruthy()); expect(screen.queryByRole('option', { name: /فرمول دیگر/ })).toBeNull(); expect(screen.queryByRole('option', { name: /منتشرنشده/ })).toBeNull();
});
