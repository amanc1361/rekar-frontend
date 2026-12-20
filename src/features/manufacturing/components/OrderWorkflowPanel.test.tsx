import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
import { OrderWorkflowPanel } from './OrderWorkflowPanel';
import { BOMPublicationPanel } from './BOMPublicationPanel';
import { orderWorkflowAction, orderHistoryAction, publishBOMAction, reviseBOMAction } from '../actions';
import type { BillOfMaterials, ProductionOrder } from '../types';

const navigation = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navigation }));
vi.mock('../actions', () => ({ orderWorkflowAction: vi.fn(), orderHistoryAction: vi.fn(), publishBOMAction: vi.fn(), reviseBOMAction: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
function view(status: ProductionOrder['status'], permissions: string[]) {
  return render(<PermissionsProvider permissions={permissions}><OrderWorkflowPanel tenantId="t1" order={{ id: 'o1', status } as ProductionOrder} /></PermissionsProvider>);
}
describe('manufacturing workflow permissions', () => {
  it('does not expose approval or release to an operator', () => {
    view('draft', ['prd:order:read', 'prd:issue:post']);
    expect(screen.queryByRole('button', { name: 'تأیید دستور' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'آزادسازی' })).toBeNull();
  });
  it('approves with the dedicated action and refreshes the source order', async () => {
    vi.mocked(orderWorkflowAction).mockResolvedValue({ status: 'success', data: { status: 'approved' } });
    view('draft', ['prd:order:approve']);
    fireEvent.click(screen.getByRole('button', { name: 'تأیید دستور' }));
    await waitFor(() => expect(orderWorkflowAction).toHaveBeenCalledWith('t1', 'o1', 'approve', ''));
    await waitFor(() => expect(navigation.refresh).toHaveBeenCalled());
  });
  it('requires a hold reason and preserves the server error', async () => {
    vi.mocked(orderWorkflowAction).mockResolvedValue({ status: 'error', message: 'خطای کنترل عملیات' });
    view('in_progress', ['prd:order:hold']);
    fireEvent.click(screen.getByRole('button', { name: 'توقف' }));
    expect(orderWorkflowAction).not.toHaveBeenCalled();
    expect(screen.getByText('دلیل توقف، لغو یا اصلاح را وارد کنید')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('دلیل تغییر وضعیت'), { target: { value: 'تعمیر دستگاه' } });
    fireEvent.click(screen.getByRole('button', { name: 'توقف' }));
    expect(await screen.findByText('خطای کنترل عملیات')).toBeTruthy();
    expect(orderWorkflowAction).toHaveBeenCalledWith('t1', 'o1', 'hold', 'تعمیر دستگاه');
  });
  it('requires both cost visibility and close permission', () => {
    view('completed', ['prd:order:close']);
    expect(screen.queryByRole('button', { name: 'بستن و نهایی‌سازی بها' })).toBeNull();
  });
  it('reads status history only when requested', async () => {
    vi.mocked(orderHistoryAction).mockResolvedValue({ status: 'success', data: [{ id: 'h1', from_status: 'in_progress', to_status: 'on_hold', reason: 'علت توقف', user_id: 'u1', created_at: '2026-12-20T08:00:00Z' }] });
    view('on_hold', ['prd:order:read']);
    expect(orderHistoryAction).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'تاریخچه' }));
    expect(await screen.findByText(/علت توقف/)).toBeTruthy();
  });
});
describe('BOM publication', () => {
  it('offers revision creation for a published BOM and never destructive editing', async () => {
    vi.mocked(reviseBOMAction).mockResolvedValue({ status: 'success', data: { id: 'b2' } });
    render(<PermissionsProvider permissions={['prd:bom:create', 'prd:bom:publish']}><BOMPublicationPanel tenantId="t1" bom={{ id: 'b1', published_at: '2026-12-20' } as BillOfMaterials} /></PermissionsProvider>);
    expect(screen.queryByRole('button', { name: 'انتشار نسخه' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'ساخت نسخه جدید' }));
    fireEvent.change(screen.getByLabelText('کد نسخه جدید'), { target: { value: 'B-2' } });
    fireEvent.change(screen.getByLabelText('شماره نسخه جدید'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'ایجاد نسخه' }));
    await waitFor(() => expect(reviseBOMAction).toHaveBeenCalledWith('t1', 'b1', 'B-2', '2'));
    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/tenants/t1/manufacturing/boms/b2'));
    expect(publishBOMAction).not.toHaveBeenCalled();
  });
});
