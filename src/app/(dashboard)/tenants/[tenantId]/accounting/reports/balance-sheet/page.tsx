import { RouteBreadcrumbs } from "@/components/layout";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { getTenantAction } from "@/features/tenant/actions";
import { requireUser } from "@/lib/auth/session";
import { BalanceSheetClient } from "./BalanceSheetClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "ترازنامه" };
export default async function BalanceSheetPage({ params }: Props) {
  const { tenantId } = await params;
  const [fyResult, tenantResult, user] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getTenantAction(tenantId),
    requireUser(),
  ]);
  return (
    <AccountingPageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        {" "}
        ترازنامه{" "}
      </h1>{" "}
      {fyResult.status === "error" ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        <BalanceSheetClient
          tenantId={tenantId}
          fiscalYears={fyResult.data}
          tenant={tenantResult.status === "success" ? tenantResult.data.tenant : null}
          user={user}
        />
      )}{" "}
    </AccountingPageContainer>
  );
}
