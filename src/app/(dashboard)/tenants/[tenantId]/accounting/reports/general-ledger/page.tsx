import { RouteBreadcrumbs } from "@/components/layout";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { GeneralLedgerClient } from "./GeneralLedgerClient";
import { getTenantAction } from "@/features/tenant/actions";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
  searchParams: Promise<{
    account?: string;
    fy?: string;
  }>;
};
export const metadata = { title: "دفتر کل" };
export default async function GeneralLedgerPage({
  params,
  searchParams,
}: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const [fyResult, tenantResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getTenantAction(tenantId),
  ]);
  const tenant = tenantResult.status === "success" ? tenantResult.data.tenant : null;
  return (
    <AccountingPageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        {" "}
        دفتر کل{" "}
      </h1>{" "}
      {fyResult.status === "error" ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        <GeneralLedgerClient
          tenantId={tenantId}
          fiscalYears={fyResult.data}
          initialAccountId={sp.account ?? null}
          initialFyId={sp.fy ?? null}
          tenantName={tenant?.name}
          tenantSubtitle={tenant?.legal_name}
        />
      )}{" "}
    </AccountingPageContainer>
  );
}
