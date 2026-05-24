import { RouteBreadcrumbs } from "@/components/layout";
import {
  listFiscalYearsAction,
  listDimensionTypesAction,
} from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { SubsidiaryLedgerClient } from "./SubsidiaryLedgerClient";
import { getTenantAction } from "@/features/tenant/actions";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "دفتر معین" };
export default async function SubsidiaryLedgerPage({ params }: Props) {
  const { tenantId } = await params;
  const [fyResult, dtResult, tenantResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    listDimensionTypesAction(tenantId),
    getTenantAction(tenantId),
  ]);
  const tenant = tenantResult.status === "success" ? tenantResult.data.tenant : null;
  return (
    <AccountingPageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        {" "}
        دفتر معین{" "}
      </h1>{" "}
      {fyResult.status === "error" ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        <SubsidiaryLedgerClient
          tenantId={tenantId}
          fiscalYears={fyResult.data}
          dimensionTypes={dtResult.status === "success" ? dtResult.data : []}
          tenantName={tenant?.name}
          tenantSubtitle={tenant?.legal_name}
        />
      )}{" "}
    </AccountingPageContainer>
  );
}
