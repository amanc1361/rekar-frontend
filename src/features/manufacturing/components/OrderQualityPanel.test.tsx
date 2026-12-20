import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
import { OrderQualityPanel } from './OrderQualityPanel';
import { approveQualityAction, listQualityAction, qualityTargetsAction, qualityTemplatesAction, recordQualityAction } from '../actions';
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('../actions', () => ({ approveQualityAction: vi.fn(), listQualityAction: vi.fn(), qualityTargetsAction: vi.fn(), qualityTemplatesAction: vi.fn(), recordQualityAction: vi.fn() }));
const template = { id: 'q1', code: 'QC', name: 'کنترل ظاهر', version: '1', criteria: [{ key: 'look', name: 'ظاهر', type: 'boolean' as const, minimum: null, maximum: null, options: [], accepted_values: [] }] };
function view(perms: string[]) { return render(<PermissionsProvider permissions={perms}><OrderQualityPanel tenantId="t" orderId="o" status="in_progress" /></PermissionsProvider>); }
beforeEach(() => {
 vi.mocked(listQualityAction).mockResolvedValue({ status: 'success', data: { data: [], total: 0 } });
 vi.mocked(qualityTemplatesAction).mockResolvedValue({ status: 'success', data: { data: [template], total: 1 } });
 vi.mocked(qualityTargetsAction).mockResolvedValue({ status: 'success', data: [{ id: 'r1', type: 'receipt', label: 'PR-1', template_id: null }] });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('does not request quality data without read permission', () => { view(['prd:order:read']); expect(screen.queryByRole('button')).toBeNull(); expect(listQualityAction).not.toHaveBeenCalled(); });
it('retains the request key while retrying inspection recording', async () => {
 vi.mocked(recordQualityAction).mockResolvedValue({ status: 'error', message: 'خطای شبکه' });
 view(['prd:quality:read', 'prd:quality:record']); fireEvent.click(screen.getByText('کنترل کیفیت (اختیاری)'));
 fireEvent.click(await screen.findByText('ثبت بازرسی'));
 await waitFor(() => expect(screen.getByRole('option', { name: 'رسید محصول · PR-1' })).toBeTruthy());
 fireEvent.change(screen.getByLabelText('مرجع بازرسی'), { target: { value: 'receipt:r1' } });
 fireEvent.change(screen.getByLabelText('نسخه چک‌لیست'), { target: { value: 'q1' } });
 fireEvent.change(screen.getByLabelText('ظاهر'), { target: { value: 'true' } });
 fireEvent.click(screen.getByText('ثبت نتیجه')); expect(await screen.findByText('خطای شبکه')).toBeTruthy();
 await waitFor(() => expect((screen.getByText('ثبت نتیجه') as HTMLButtonElement).disabled).toBe(false));
 const key = vi.mocked(recordQualityAction).mock.calls[0][2].request_key;
 fireEvent.click(screen.getByText('ثبت نتیجه')); await waitFor(() => expect(recordQualityAction).toHaveBeenCalledTimes(2)); expect(vi.mocked(recordQualityAction).mock.calls[1][2].request_key).toBe(key);
});
it('keeps approval separate from inspection recording', async () => {
 vi.mocked(listQualityAction).mockResolvedValue({ status: 'success', data: { data: [{ id: 'inspect1', production_order_id: 'o', template_snapshot: template, target_type: 'receipt', target_id: 'r1', measurements: [{ key: 'look', value: 'false', accepted: null }], result: 'fail', disposition: 'review', notes: 'بررسی', inspected_at: '2026-06-03', approved_at: null, supersedes_id: null, superseded: false }], total: 1 } });
 view(['prd:quality:read', 'prd:quality:record']); fireEvent.click(screen.getByText('کنترل کیفیت (اختیاری)')); expect(await screen.findByText('منتظر تأیید')).toBeTruthy(); expect(screen.queryByText('تأیید بازرسی')).toBeNull(); expect(approveQualityAction).not.toHaveBeenCalled();
});
