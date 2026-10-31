import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ManagementOverview } from './ManagementOverview';
import { getDashboardAction } from '@/features/accounting/actions';
vi.mock('@/features/accounting/actions', () => ({ getDashboardAction: vi.fn() }));
afterEach(() => {cleanup();vi.resetAllMocks();});

it('links the draft journal alert to the current company',async () => {
  vi.mocked(getDashboardAction).mockResolvedValue({status:'success',data:{
    kpis:{cash_and_bank_balance:'0',net_profit_ytd:'0',profit_margin:'0',total_receivables:'0',total_payables:'0'},
    alerts:[{type:'open_entries',severity:'warning',title:'اسناد در انتظار تأیید',count:2,action_url:'/accounting/journal?status=draft'}],
  }} as Awaited<ReturnType<typeof getDashboardAction>>);
  render(await ManagementOverview({tenantId:'company',fiscalYearId:'fy'}));
  expect(screen.getByRole('link',{name:/اسناد در انتظار تأیید/}).getAttribute('href')).toBe('/tenants/company/accounting/journal?status=draft');
});
