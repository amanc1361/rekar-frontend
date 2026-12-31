import { notFound } from 'next/navigation';
import { Alert } from '@/components/ui';
import { getJournalAction, listAccountsAction, listFiscalYearsAction } from '@/features/accounting/actions';
import { AccountingPageContainer } from '@/features/accounting/components/AccountingPageContainer';
import { getTenantAction } from '@/features/tenant/actions';
import { JournalDetailClient } from './JournalDetailClient';
import type { LedgerAccount } from '@/types/api';

type Props = {
  params: Promise<{ tenantId: string; entryId: string }>;
  searchParams?: Promise<{ fromReport?: string; saved?: string }>;
};

export default async function JournalDetailPage({ params, searchParams }: Props) {
  const { tenantId, entryId } = await params;
  const resolvedSearchParams = await searchParams;
  const [result, accountsResult, tenantResult, fiscalYearsResult] = await Promise.all([
    getJournalAction(tenantId, entryId),
    listAccountsAction(tenantId, { postable: true }),
    getTenantAction(tenantId),
    listFiscalYearsAction(tenantId),
  ]);

  if (result.status === 'error') {
    if (result.message?.includes('not found')) {
      notFound();
    }
    return (
      <AccountingPageContainer wide>
        <Alert variant="danger">{result.message}</Alert>
      </AccountingPageContainer>
    );
  }

  const accountsById: Record<string, LedgerAccount> = {};
  if (accountsResult.status === 'success') {
    for (const account of accountsResult.data) {
      accountsById[account.id] = account;
    }
  }

  return (
    <JournalDetailClient
      tenantId={tenantId}
      entry={result.data}
      tenant={tenantResult.status === 'success' ? tenantResult.data.tenant : null}
      initialFiscalYears={fiscalYearsResult.status === 'success' ? fiscalYearsResult.data : []}
      accountsById={accountsById}
      fromReport={resolvedSearchParams?.fromReport}
      justSaved={resolvedSearchParams?.saved === '1'}
    />
  );
}
