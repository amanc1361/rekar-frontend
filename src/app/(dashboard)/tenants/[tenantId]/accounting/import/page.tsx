import { SepidarImportClient } from '@/features/accounting/components/SepidarImportClient';
import { listFiscalYearsAction } from '@/features/accounting/actions';
import { AccountingPageContainer } from '@/features/accounting/components/AccountingPageContainer';

export const metadata = { title: 'ایمپورت از Excel' };

export default async function ImportPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  const fyResult = await listFiscalYearsAction(tenantId);
  const fiscalYears = fyResult.status === 'success' ? fyResult.data : [];
  return (
    <AccountingPageContainer>
      <SepidarImportClient tenantId={tenantId} fiscalYears={fiscalYears} />
    </AccountingPageContainer>
  );
}
