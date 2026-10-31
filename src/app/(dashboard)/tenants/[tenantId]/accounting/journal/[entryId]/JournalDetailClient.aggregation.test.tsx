import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { JournalDetailClient } from './JournalDetailClient';
import { undoAggregationAction } from '@/features/accounting/actions';
import type { JournalEntry } from '@/types/api';
const router=vi.hoisted(() => ({push:vi.fn(),refresh:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>router}));
vi.mock('@/features/rbac/hooks/PermissionsContext',()=>({usePermissions:()=>({canAll:()=>true})}));
vi.mock('@/features/accounting/actions',()=>({undoAggregationAction:vi.fn(),listFiscalYearsAction:vi.fn()}));
vi.mock('@/components/ui/ConfirmDialog',()=>({confirmAction:vi.fn(async()=>true)}));
vi.mock('@/components/layout',()=>({RouteBreadcrumbs:()=>null}));
vi.mock('./JournalVoucherPrintView',()=>({JournalVoucherPrintView:()=>null}));
vi.mock('@/features/accounting/components/JournalAttachments',()=>({JournalAttachments:()=>null}));
const entry={id:'summary',fiscal_year_id:'fy',document_number:3,entry_date:'2026-05-01',description:'ادغام',source:'aggregated',status:'temp',total_debit:'200',total_credit:'200',is_balanced:true,lines:[],locked:false} as unknown as JournalEntry;
afterEach(()=>{cleanup();vi.clearAllMocks();});

it.each(['temp','final'] as const)('undoes a %s summary and returns to the tenant journal list',async(status)=>{
  vi.mocked(undoAggregationAction).mockResolvedValue({status:'success',data:{restored:2}});
  render(<JournalDetailClient tenantId="company" entry={{...entry,status}} initialFiscalYears={[]} accountsById={{}} />);
  expect(screen.queryByRole('button',{name:'حذف نرم'})).toBeNull();
  expect(screen.queryByRole('button',{name:'ابطال'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'بازگردانی ادغام'}));
  await waitFor(()=>expect(undoAggregationAction).toHaveBeenCalledWith('company','summary'));
  await waitFor(()=>expect(router.push).toHaveBeenCalledWith('/tenants/company/accounting/journal'));
});
it('shows an undo failure and keeps the current document',async()=>{
  vi.mocked(undoAggregationAction).mockResolvedValue({status:'error',message:'دوره مالی بسته است'});
  render(<JournalDetailClient tenantId="company" entry={entry} initialFiscalYears={[]} accountsById={{}} />);
  fireEvent.click(screen.getByRole('button',{name:'بازگردانی ادغام'}));
  await screen.findByText('دوره مالی بسته است');
  expect(router.push).not.toHaveBeenCalled();
});
it('does not offer mutations for retired documents',()=>{
  render(<JournalDetailClient tenantId="company" entry={{...entry,deleted_at:'2026-05-01',aggregation_reversed_at:'2026-05-01'}} initialFiscalYears={[]} accountsById={{}} />);
  expect(screen.queryByRole('button',{name:'بازگردانی ادغام'})).toBeNull();
  expect(screen.queryByRole('button',{name:'ثبت دائم'})).toBeNull();
});
