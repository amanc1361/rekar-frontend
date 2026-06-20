import { SepidarImportClient } from '@/features/accounting/components/SepidarImportClient';
import { listFiscalYearsAction } from '@/features/accounting/actions';

export const metadata = { title: 'ایمپورت از Excel' };

export default async function ImportPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  const fyResult = await listFiscalYearsAction(tenantId);
  const fiscalYears = fyResult.status === 'success' ? fyResult.data : [];
  return <SepidarImportClient tenantId={tenantId} fiscalYears={fiscalYears} />;
}
