import {
  getActiveFiscalYearAction,
} from '@/features/accounting/actions';
import { ActiveFiscalYearProvider } from '@/features/accounting/hooks/active_fiscal_year';
import { ActiveFiscalYearBanner } from '@/features/accounting/components/ActiveFiscalYearBanner';
import { SectionGuard } from '@/features/rbac/server/SectionGuard';

type Props = {
  children: React.ReactNode;
  params: Promise<{ tenantId: string }>;
};

export default async function AccountingLayout({ children, params }: Props) {
  const { tenantId } = await params;

  const fyResult = await getActiveFiscalYearAction(tenantId);
  const activeFY = fyResult.status === 'success' ? fyResult.data : null;

  return (
    <SectionGuard tenantId={tenantId} moduleCode="ACC">
      <ActiveFiscalYearProvider tenantId={tenantId} initialFiscalYear={activeFY}>
        <ActiveFiscalYearBanner tenantId={tenantId} />
        {children}
      </ActiveFiscalYearProvider>
    </SectionGuard>
  );
}
