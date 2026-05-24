import { RouteBreadcrumbs } from "@/components/layout";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { TrialBalanceClient } from "./TrialBalanceClient";
import { getTenantAction } from "@/features/tenant/actions";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "تراز آزمایشی" };
export default async function TrialBalancePage({ params }: Props) {
  const { tenantId } = await params;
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
        تراز آزمایشی{" "}
      </h1>{" "}
      {fyResult.status === "error" ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        <TrialBalanceClient
          tenantId={tenantId}
          fiscalYears={fyResult.data}
          tenantName={tenant?.name}
          tenantSubtitle={tenant?.legal_name}
        />
      )}{" "}
    </AccountingPageContainer>
  );
}
