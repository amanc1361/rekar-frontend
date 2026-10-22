import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { VoucherForm } from './FinancialForms';
import { ids } from './catalog.fixtures';
import type { CashAccount } from '@/features/treasury/core/types';
const mocks=vi.hoisted(()=>({save:vi.fn(),push:vi.fn(),refresh:vi.fn(),loadDraft:vi.fn(),saveDraft:vi.fn(),completeDraft:vi.fn(),deleteDraft:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({push:mocks.push,refresh:mocks.refresh})}));
vi.mock('./financial-actions',()=>({
  createRetailVoucherAction:mocks.save,createRetailPurchaseAction:vi.fn(),searchRetailPurchaseGoodsAction:vi.fn(),searchRetailSuppliersAction:vi.fn(),searchRetailVoucherPartiesAction:vi.fn(),
  loadFinancialDraftAction:mocks.loadDraft,saveFinancialDraftAction:mocks.saveDraft,completeFinancialDraftAction:mocks.completeDraft,deleteFinancialDraftAction:mocks.deleteDraft,
}));
const accounts=[{id:ids.warehouse,title:'نقد صندوق',kind:'cash',is_active:true},{id:ids.unit,title:'نقد دیگر',kind:'cash',is_active:true}] as CashAccount[];
const shift={id:ids.type,register_id:ids.list,register_name:'صندوق الف',cash_account_id:ids.warehouse,opened_at:'2026-10-21T08:00:00Z',movement_date:'2026-10-21'};
const props={tenantId:ids.product,userId:'user-a',kind:'receipt' as const,accounts,initialParty:{id:ids.variant,name:'مشتری'}};
beforeEach(()=>{
  sessionStorage.clear();vi.resetAllMocks();
  mocks.loadDraft.mockResolvedValue({status:'success',data:{draft:null}});
  mocks.saveDraft.mockImplementation((_tenant:string,operation:string,payload:Record<string,unknown>,summary:string)=>Promise.resolve({status:'success',data:{operation,client_request_id:payload.clientRequestId,payload,summary,status:'pending',updated_at:'2026-10-22T00:00:00Z'}}));
  mocks.completeDraft.mockResolvedValue({status:'success',data:{}});mocks.deleteDraft.mockResolvedValue({status:'success'});
});
afterEach(cleanup);
it('locks the cash account and uses the shift date when a linked drawer is selected',async()=>{
  mocks.save.mockResolvedValue({status:'error',message:'lost',uncertain:true});
  const view=render(<VoucherForm {...props} cashShifts={[shift]} />);
  await waitFor(()=>expect(view.container.querySelector('fieldset')?.disabled).toBe(false));
  fireEvent.change(screen.getByLabelText('ارتباط با کشوی شیفت (اختیاری)'),{target:{value:ids.type}});
  const account=screen.getByLabelText(/صندوق نقدی/) as HTMLSelectElement;
  expect(account.value).toBe(ids.warehouse);expect(account.disabled).toBe(true);
  expect((screen.getByLabelText(/تاریخ قبض/) as HTMLInputElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText(/مبلغ \(ریال\)/),{target:{value:'۳۰'}});
  fireEvent.submit(screen.getByRole('button',{name:'ثبت دریافت پول'}).closest('form')!);
  await waitFor(()=>expect(mocks.save).toHaveBeenCalledTimes(1));
  const sent=mocks.save.mock.calls[0][2];
  expect(sent).toMatchObject({registerShiftId:ids.type,date:'2026-10-21',lines:[{method:'cash',accountId:ids.warehouse,amount:'30'}]});
  view.unmount();
  render(<VoucherForm {...props} cashShifts={[]} />);
  await screen.findByRole('button',{name:'پیگیری ثبت قبلی'});
  fireEvent.click(screen.getByRole('button',{name:'پیگیری ثبت قبلی'}));
  await waitFor(()=>expect(mocks.save).toHaveBeenCalledTimes(2));
  expect(mocks.save.mock.calls[1][2]).toEqual(sent);
});
it('does not offer a drawer link when backend capability was unavailable',async()=>{
  render(<VoucherForm {...props} />);
  expect(screen.queryByLabelText('ارتباط با کشوی شیفت (اختیاری)')).toBeNull();
});
