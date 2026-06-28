import { RouteBreadcrumbs } from "@/components/layout";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { resolveFiscalYearId } from "@/features/accounting/server/resolveFiscalYear";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { getTenantAction } from "@/features/tenant/actions";
import { requireUser } from "@/lib/auth/session";
import { GeneralLedgerClient } from "./GeneralLedgerClient";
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
  const [fyResult, tenantResult, user] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getTenantAction(tenantId),
    requireUser(),
  ]);
  const effectiveFy = await resolveFiscalYearId(tenantId, sp.fy);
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
          initialFyId={effectiveFy ?? null}
          tenant={tenantResult.status === "success" ? tenantResult.data.tenant : null}
          user={user}
        />
      )}{" "}
    </AccountingPageContainer>
  );
}
