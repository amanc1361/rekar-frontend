import { RouteBreadcrumbs } from "@/components/layout";
import {
  listJournalsAction,
  listFiscalYearsAction,
} from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { getTenantAction } from "@/features/tenant/actions";
import { Alert } from "@/components/ui";
import { JournalListClient } from "./JournalListClient";
import { NewJournalButton } from "./NewJournalButton";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
  searchParams: Promise<{
    status?: string;
    q?: string;
    fy?: string;
  }>;
};
export const metadata = { title: "اسناد حسابداری" };
export default async function JournalListPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const [listResult, fyResult, tenantResult] = await Promise.all([
    listJournalsAction(tenantId, {
      status: sp.status,
      q: sp.q,
      fiscal_year_id: sp.fy,
    }),
    listFiscalYearsAction(tenantId),
    getTenantAction(tenantId),
  ]);
  return (
    <AccountingPageContainer>
      {" "}
      <div className="flex items-center justify-between mb-6">
        {" "}
        <div>
          {" "}
          <RouteBreadcrumbs tenantId={tenantId} />{" "}
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
            {" "}
            اسناد حسابداری{" "}
          </h1>{" "}
        </div>{" "}
        <NewJournalButton href={`/tenants/${tenantId}/accounting/journal/new`} />{" "}
      </div>{" "}
      {listResult.status === "error" ? (
        <Alert variant="danger">{listResult.message}</Alert>
      ) : (
        <JournalListClient
          tenantId={tenantId}
          initialEntries={listResult.data}
          fiscalYears={fyResult.status === "success" ? fyResult.data : []}
          tenant={tenantResult.status === "success" ? tenantResult.data.tenant : null}
          initialFilters={{
            status: sp.status ?? "",
            q: sp.q ?? "",
            fy: sp.fy ?? "",
          }}
        />
      )}{" "}
    </AccountingPageContainer>
  );
}
