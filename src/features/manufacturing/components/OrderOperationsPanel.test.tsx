import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
import { OrderOperationsPanel } from './OrderOperationsPanel';
import { ManufacturingTrackingFields } from './ManufacturingTrackingFields';
import { listOperationsAction, orderRoutingAction, recordOperationAction, trackingInfoAction } from '../actions';
import type { ProductionOperation, ProductionRouting } from '../types/routing';
import type { ProductionOrder } from '../types';
const navigation = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navigation }));
vi.mock('../actions', () => ({ listOperationsAction: vi.fn(), orderRoutingAction: vi.fn(), recordOperationAction: vi.fn(), listRoutingsAction: vi.fn(), assignRoutingAction: vi.fn(), trackingInfoAction: vi.fn() }));
const op: ProductionOperation = { id: 'op1', production_order_id: 'o1', sequence: 1, step: { key: 'cut', name: 'برش', depends_on: [], standard_minutes: '5', consumption_scope: 'operation' }, status: 'in_progress', good_quantity: '0', defective_quantity: '0', scrap_quantity: '0', labor_minutes: '0', machine_minutes: '0', started_at: null, ended_at: null };
function view(permissions: string[]) {
  return render(<PermissionsProvider permissions={permissions}><OrderOperationsPanel tenantId="t1" order={{ id: 'o1', product_id: 'p1', routing_id: 'r1', routing_frozen: true, status: 'in_progress' } as ProductionOrder} /></PermissionsProvider>);
}
beforeEach(() => {
  vi.mocked(listOperationsAction).mockResolvedValue({ status: 'success', data: [structuredClone(op)] });
  vi.mocked(orderRoutingAction).mockResolvedValue({ status: 'success', data: { routing: { id: 'r1', name: 'مسیر', version: '1' } as ProductionRouting, frozen: true } });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe('operation UI', () => {
  it('keeps read-only progress visible and hides recording actions', async () => {
    view(['prd:operation:read']);
    expect(await screen.findByText('۱. برش')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'ثبت مقدار و زمان' })).toBeNull();
  });
  it('blocks starting a stage with an incomplete prerequisite', async () => {
    vi.mocked(listOperationsAction).mockResolvedValue({ status: 'success', data: [{ ...op, status: 'pending', step: { ...op.step, depends_on: ['missing'] } }] });
    view(['prd:operation:read', 'prd:operation:record']);
    const button = await screen.findByRole('button', { name: 'شروع مرحله' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });
  it('reuses the event key when retrying a report after an error', async () => {
    vi.mocked(recordOperationAction).mockResolvedValueOnce({ status: 'error', message: 'خطای شبکه' }).mockResolvedValueOnce({ status: 'success', data: { id: 'event1' } });
    view(['prd:operation:read', 'prd:operation:record']);
    fireEvent.click(await screen.findByRole('button', { name: 'ثبت مقدار و زمان' }));
    fireEvent.change(screen.getByLabelText('سالم جدید'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('دقیقه کار جدید'), { target: { value: '15' } });
    fireEvent.click(screen.getByRole('button', { name: 'ثبت عملیات' }));
    expect(await screen.findByText('خطای شبکه')).toBeTruthy();
    const first = vi.mocked(recordOperationAction).mock.calls[0][3];
    await waitFor(() => expect((screen.getByRole('button', { name: 'ثبت عملیات' }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'ثبت عملیات' }));
    await waitFor(() => expect(recordOperationAction).toHaveBeenCalledTimes(2));
    const second = vi.mocked(recordOperationAction).mock.calls[1][3];
    expect(first.request_key).toBe(second.request_key);
    expect(second.good_quantity).toBe('2');
    expect(second.labor_minutes).toBe('15');
    await waitFor(() => expect(navigation.refresh).toHaveBeenCalled());
  });
});
describe('Inventory tracking fields', () => {
  it('loads batches from the authorized manufacturing facade over Inventory', async () => {
    vi.mocked(trackingInfoAction).mockResolvedValue({ status: 'success', data: { variant_id: 'v1', product_id: 'p1', code: 'P1', name: 'ماده', tracking_type: 'batch', batches: [{ id: 'b1', batch_number: 'B-1', quantity: '5' }] } });
    const change = vi.fn();
    render(<ManufacturingTrackingFields tenantId="t1" variantId="v1" warehouseId="w1" receipt={false} value={{}} onChange={change} />);
    fireEvent.change(await screen.findByLabelText('بچ مصرف مواد'), { target: { value: 'b1' } });
    expect(trackingInfoAction).toHaveBeenCalledWith('t1', 'v1', 'w1');
    expect(change).toHaveBeenCalledWith({ batch_id: 'b1' });
  });
});
