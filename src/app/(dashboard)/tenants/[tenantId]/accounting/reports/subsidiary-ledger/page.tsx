import { RouteBreadcrumbs } from "@/components/layout";
import {
  listFiscalYearsAction,
} from "@/features/accounting/actions";
import { listTafsiliTypesAction } from "@/features/accounting/actions/tafsili";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { getTenantAction } from "@/features/tenant/actions";
import { requireUser } from "@/lib/auth/session";
import { SubsidiaryLedgerClient } from "./SubsidiaryLedgerClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "دفتر معین" };
export default async function SubsidiaryLedgerPage({ params }: Props) {
  const { tenantId } = await params;
  const [fyResult, dtResult, tenantResult, user] = await Promise.all([
    listFiscalYearsAction(tenantId),
    listTafsiliTypesAction(tenantId),
    getTenantAction(tenantId),
    requireUser(),
  ]);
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
          tafsiliTypes={dtResult.status === "success" ? dtResult.data : []}
          tenant={tenantResult.status === "success" ? tenantResult.data.tenant : null}
          user={user}
        />
      )}{" "}
    </AccountingPageContainer>
  );
}
