import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import JournalEntryPoint from './page';
import { listMyTenantsAction } from '@/features/tenant/actions';
import { redirect } from 'next/navigation';
vi.mock('@/features/tenant/actions',()=>({listMyTenantsAction:vi.fn()}));
vi.mock('next/navigation',()=>({redirect:vi.fn((url:string)=>{throw new Error(`redirect:${url}`);})}));
afterEach(()=>{cleanup();vi.clearAllMocks();});
const tenant=(id:string)=>({tenant:{id,name:`شرکت ${id}`}});
it('redirects a single company while preserving the draft filter',async()=>{
  vi.mocked(listMyTenantsAction).mockResolvedValue({status:'success',data:[tenant('one')]} as Awaited<ReturnType<typeof listMyTenantsAction>>);
  await expect(JournalEntryPoint({searchParams:Promise.resolve({status:'draft'})})).rejects.toThrow('redirect:/tenants/one/accounting/journal?status=draft');
  expect(redirect).toHaveBeenCalledWith('/tenants/one/accounting/journal?status=draft');
});
it('offers the user their companies when the legacy URL has no company context',async()=>{
  vi.mocked(listMyTenantsAction).mockResolvedValue({status:'success',data:[tenant('one'),tenant('two')]} as Awaited<ReturnType<typeof listMyTenantsAction>>);
  render(await JournalEntryPoint({searchParams:Promise.resolve({status:'temp'})}));
  expect(screen.getByRole('link',{name:'شرکت two'}).getAttribute('href')).toBe('/tenants/two/accounting/journal?status=temp');
  expect(redirect).not.toHaveBeenCalled();
});
