import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AggregationDialog } from './AggregationDialog';
import { aggregateEntriesAction } from '../actions';
import type { FiscalYearAccounting } from '@/types/api';

vi.mock('../actions', () => ({ aggregateEntriesAction: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/features/accounting/components/JalaliCalender', () => ({ JalaliDateInput: ({ id, value, onChange }: {id:string;value:string;onChange:(s:string)=>void}) => <input id={id} value={value} onChange={(e) => onChange(e.target.value)} /> }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });
const fy = [{id:'fy',name:'دوره باز',status:'open'}] as FiscalYearAccounting[];

it('submits a date range for temporary journals', async () => {
  vi.mocked(aggregateEntriesAction).mockResolvedValue({ ok:false,message:'پایان تست' });
  render(<AggregationDialog tenantId="tenant" fiscalYears={fy} initialStatus="temp" onClose={vi.fn()} />);
  expect((screen.getByLabelText('وضعیت اسناد') as HTMLSelectElement).value).toBe('temp');
  expect(screen.getByText(/اسناد مرجع از فهرست و گزارش‌ها حذف می‌شوند/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/شرح سند ادغامی/), {target:{value:'ادغام موقت'}});
  fireEvent.click(screen.getByRole('button',{name:'اجرای ادغام'}));
  await waitFor(() => expect(aggregateEntriesAction).toHaveBeenCalledWith('tenant',expect.objectContaining({status:'temp',fiscal_year_id:'fy',description:'ادغام موقت'})));
});

it('allows the selected journals without a final-only check',async () => {
  vi.mocked(aggregateEntriesAction).mockResolvedValue({ ok:false,message:'پایان تست' });
  render(<AggregationDialog tenantId="tenant" fiscalYears={fy} selectedEntryIds={['a','b']} selectedFiscalYearId="fy" initialStatus="draft" onClose={vi.fn()} />);
  fireEvent.change(screen.getByLabelText(/شرح سند ادغامی/),{target:{value:'ادغام انتخابی'}});
  fireEvent.click(screen.getByRole('button',{name:'اجرای ادغام'}));
  await waitFor(() => expect(aggregateEntriesAction).toHaveBeenCalledWith('tenant',expect.objectContaining({entry_ids:['a','b'],description:'ادغام انتخابی'})));
  expect(screen.queryByText(/فقط اسناد دائم/)).toBeNull();
});
