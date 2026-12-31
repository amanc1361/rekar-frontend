import { RouteBreadcrumbs } from "@/components/layout";
import { notFound } from "next/navigation";
import {
  getJournalAction,
  listFiscalYearsAction,
  listAccountsAction,
} from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { getTenantAction } from "@/features/tenant/actions";
import { Alert } from "@/components/ui";
import { JournalEntryForm } from "@/features/accounting/components/JournalEntryForm";
import { toFa } from "@/lib/utils";
import type { LedgerAccount } from "@/types/api";
type Props = {
  params: Promise<{
    tenantId: string;
    entryId: string;
  }>;
  searchParams?: Promise<{
    fromReport?: string;
  }>;
};
export const metadata = { title: "ویرایش سند" };
export default async function EditJournalPage({ params, searchParams }: Props) {
  const { tenantId, entryId } = await params;
  const resolvedSearchParams = await searchParams;
  const [entryResult, fyResult, accountsResult, tenantResult] = await Promise.all([
    getJournalAction(tenantId, entryId),
    listFiscalYearsAction(tenantId),
    listAccountsAction(tenantId, { postable: true, active: true }),
    getTenantAction(tenantId),
  ]);
  if (entryResult.status === "error") {
    if (entryResult.message?.includes("not found")) notFound();
    return (
      <AccountingPageContainer wide>
        {" "}
        <Alert variant="danger">{entryResult.message}</Alert>{" "}
      </AccountingPageContainer>
    );
  }
  if (entryResult.data.locked || entryResult.data.status === "voided") {
    return (
      <AccountingPageContainer wide>
        {" "}
        <Alert variant="warning">
          {" "}
          این سند قفل شده یا لغو شده — برای اصلاح، یک سند معکوس بزنید{" "}
        </Alert>{" "}
      </AccountingPageContainer>
    );
  } // map accounts by id برای بازسازی فرم
  const byID: Record<string, LedgerAccount> = {};
  if (accountsResult.status === "success") {
    for (const a of accountsResult.data) {
      byID[a.id] = a;
    }
  }
  const breadcrumbPath =
    resolvedSearchParams?.fromReport === "account-browse"
      ? `/tenants/${tenantId}/accounting/reports/account-browse/${entryId}/edit`
      : undefined;
  return (
    <AccountingPageContainer wide>
      {" "}
      <RouteBreadcrumbs
        tenantId={tenantId}
        overridePathname={breadcrumbPath}
        labels={{
          [entryId]: `سند #${toFa(entryResult.data.document_number)}`,
        }}
      />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        {" "}
        ویرایش سند #{toFa(entryResult.data.document_number)}{" "}
      </h1>{" "}
      <JournalEntryForm
        tenantId={tenantId}
        fiscalYears={fyResult.status === "success" ? fyResult.data : []}
        tenant={tenantResult.status === "success" ? tenantResult.data.tenant : null}
        initialEntry={entryResult.data}
        initialAccountsByID={byID}
      />{" "}
    </AccountingPageContainer>
  );
}
