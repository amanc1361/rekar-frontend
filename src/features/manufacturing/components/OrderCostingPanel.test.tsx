import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
import { OrderCostingPanel } from './OrderCostingPanel';
import { addProductionCostAction, listProductionCostsAction } from '../actions';
import type { ProductionOrder } from '../types';
vi.mock('../actions', () => ({ addProductionCostAction: vi.fn(), listProductionCostsAction: vi.fn(), listOperationsAction: vi.fn(), deleteProductionCostAction: vi.fn(), applyDefaultRatesAction: vi.fn() }));
vi.mock('@/features/accounting/components/MoneyInput', () => ({ MoneyInput: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => <input aria-label="مبلغ هزینه" value={value} onChange={e => onChange(e.target.value)} /> }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('keeps the cost request key after a network failure so retry cannot duplicate wages', async () => {
 vi.mocked(listProductionCostsAction).mockResolvedValue({ status: 'success', data: [] });
 vi.mocked(addProductionCostAction).mockResolvedValue({ status: 'error', message: 'خطای شبکه' });
 render(<PermissionsProvider permissions={['prd:cost:read', 'prd:cost:create']}><OrderCostingPanel tenantId="t" order={{ id: 'o', status: 'in_progress', cost_status: 'open' } as ProductionOrder} /></PermissionsProvider>);
 fireEvent.click(await screen.findByText('افزودن هزینه')); fireEvent.change(screen.getByLabelText('مبلغ هزینه'), { target: { value: '1000' } }); fireEvent.click(screen.getByText('ثبت'));
 expect(await screen.findByText('خطای شبکه')).toBeTruthy(); await waitFor(() => expect((screen.getByText('ثبت') as HTMLButtonElement).disabled).toBe(false));
 const first = vi.mocked(addProductionCostAction).mock.calls[0][2]; fireEvent.click(screen.getByText('ثبت')); await waitFor(() => expect(addProductionCostAction).toHaveBeenCalledTimes(2)); expect(first.request_key).toBeTruthy(); expect(vi.mocked(addProductionCostAction).mock.calls[1][2].request_key).toBe(first.request_key);
});
it('sends hours and rate to the server without using a browser float for wages', async () => {
 vi.mocked(listProductionCostsAction).mockResolvedValue({ status: 'success', data: [] });
 vi.mocked(addProductionCostAction).mockResolvedValue({ status: 'error', message: 'آزمون' });
 render(<PermissionsProvider permissions={['prd:cost:read', 'prd:cost:create']}><OrderCostingPanel tenantId="t" order={{ id: 'o', status: 'in_progress', cost_status: 'open' } as ProductionOrder} /></PermissionsProvider>);
 fireEvent.click(await screen.findByText('افزودن هزینه')); fireEvent.change(screen.getByLabelText('مبنای هزینه'), { target: { value: 'hours' } }); fireEvent.change(screen.getByLabelText('مقدار مبنای هزینه'), { target: { value: '1.25' } }); fireEvent.change(screen.getByLabelText('فی مبنای هزینه'), { target: { value: '40' } }); fireEvent.change(screen.getByLabelText('نیروی اجرایی یا گروه'), { target: { value: 'گروه تعمیر' } }); fireEvent.click(screen.getByText('ثبت'));
 await waitFor(() => expect(addProductionCostAction).toHaveBeenCalledOnce()); const input = vi.mocked(addProductionCostAction).mock.calls[0][2]; expect(input.calculation_basis).toBe('hours'); expect(input.basis_quantity).toBe('1.25'); expect(input.unit_rate).toBe('40'); expect(input.amount).toBe('0'); expect(input.work_label).toBe('گروه تعمیر');
});
