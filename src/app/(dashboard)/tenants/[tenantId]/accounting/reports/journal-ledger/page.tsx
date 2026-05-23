import { RouteBreadcrumbs } from "@/components/layout";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { JournalLedgerClient } from "./JournalLedgerClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "دفتر روزنامه" };
export default async function JournalLedgerPage({ params }: Props) {
  const { tenantId } = await params;
  const fyResult = await listFiscalYearsAction(tenantId);
  return (
    <AccountingPageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        {" "}
        دفتر روزنامه{" "}
      </h1>{" "}
      {fyResult.status === "error" ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        <JournalLedgerClient tenantId={tenantId} fiscalYears={fyResult.data} />
      )}{" "}
    </AccountingPageContainer>
  );
}
