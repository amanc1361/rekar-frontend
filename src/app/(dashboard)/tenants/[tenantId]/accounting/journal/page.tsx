import { RouteBreadcrumbs } from "@/components/layout";
import {
  listJournalsAction,
  listFiscalYearsAction,
} from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { getTenantAction } from "@/features/tenant/actions";
import { Alert, Button, Pagination } from "@/components/ui";
import { JournalListClient } from "./JournalListClient";
import { NewJournalButton } from "./NewJournalButton";
import { BulkPromoteButton } from "./BulkPromoteButton";
import { resolveFiscalYearId } from "@/features/accounting/server/resolveFiscalYear";
import Link from "next/link";
import { Trash2, Hash } from "lucide-react";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
  searchParams: Promise<{
    status?: string;
    q?: string;
    fy?: string;
    page?: string;
    sort_by?: string;
    sort_dir?: string;
  }>;
};
export const metadata = { title: "اسناد حسابداری" };
export default async function JournalListPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const currentPage = Math.max(1, Number(sp.page) || 1);
  const effectiveFy = await resolveFiscalYearId(tenantId, sp.fy);
  const [listResult, fyResult, tenantResult] = await Promise.all([
    listJournalsAction(tenantId, {
      status: sp.status,
      q: sp.q,
      fiscal_year_id: effectiveFy,
      page: currentPage,
      sort_by: sp.sort_by,
      sort_dir: sp.sort_dir,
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
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/accounting/numbering`}>
            <Button variant="ghost" size="sm" iconStart={<Hash size={14} />}>
              شماره‌گذاری
            </Button>
          </Link>
          <Link href={`/tenants/${tenantId}/accounting/journal/deleted`}>
            <Button variant="ghost" size="sm" iconStart={<Trash2 size={14} />}>
              اسناد حذف‌شده
            </Button>
          </Link>
          {fyResult.status === "success" && (
            <BulkPromoteButton tenantId={tenantId} fiscalYears={fyResult.data} />
          )}
          <NewJournalButton href={`/tenants/${tenantId}/accounting/journal/new`} />{" "}
        </div>{" "}
      </div>{" "}
      {listResult.status === "error" ? (
        <Alert variant="danger">{listResult.message}</Alert>
      ) : (
        <>
          <JournalListClient
            tenantId={tenantId}
            initialEntries={listResult.data}
            fiscalYears={fyResult.status === "success" ? fyResult.data : []}
            tenant={tenantResult.status === "success" ? tenantResult.data.tenant : null}
            initialFilters={{
              status: sp.status ?? "",
              q: sp.q ?? "",
              fy: sp.fy ?? "",
              sortBy: sp.sort_by ?? "document_number",
              sortDir: sp.sort_dir ?? "asc",
            }}
          />
          {listResult.meta && (
            <Pagination
              page={listResult.meta.page}
              perPage={listResult.meta.per_page}
              total={listResult.meta.total}
            />
          )}
        </>
      )}{" "}
    </AccountingPageContainer>
  );
}
