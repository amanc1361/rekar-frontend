import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getJournalAction,
  listFiscalYearsAction,
  listAccountsAction,
} from "@/features/accounting/actions";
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
};
export const metadata = { title: "ویرایش سند" };
export default async function EditJournalPage({ params }: Props) {
  const { tenantId, entryId } = await params;
  const [entryResult, fyResult, accountsResult, tenantResult] = await Promise.all([
    getJournalAction(tenantId, entryId),
    listFiscalYearsAction(tenantId),
    listAccountsAction(tenantId, { postable: true, active: true }),
    getTenantAction(tenantId),
  ]);
  if (entryResult.status === "error") {
    if (entryResult.message?.includes("not found")) notFound();
    return (
      <div className="max-w-3xl mx-auto py-6 px-4">
        {" "}
        <Alert variant="danger">{entryResult.message}</Alert>{" "}
      </div>
    );
  }
  if (entryResult.data.locked || entryResult.data.status === "voided") {
    return (
      <div className="max-w-3xl mx-auto py-6 px-4">
        {" "}
        <Alert variant="warning">
          {" "}
          این سند قفل شده یا باطل شده — برای اصلاح، یک سند معکوس بزنید{" "}
        </Alert>{" "}
      </div>
    );
  } // map accounts by id برای بازسازی فرم
  const byID: Record<string, LedgerAccount> = {};
  if (accountsResult.status === "success") {
    for (const a of accountsResult.data) {
      byID[a.id] = a;
    }
  }
  return (
    <div className="max-w-6xl mx-auto py-6 px-4">
      {" "}
      <RouteBreadcrumbs
        tenantId={tenantId}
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
    </div>
  );
}
