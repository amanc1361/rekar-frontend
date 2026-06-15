import Link from "next/link";
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listSalesDocsAction } from "@/features/sales/actions";
import {
  listFiscalYearsAction,
  getActiveFiscalYearAction,
} from "@/features/accounting/actions";
import { listCustomersAction } from "@/features/sales/actions";
import { Alert } from "@/components/ui";
import { PrintButton } from '@/components/print';
import { F2ShortcutLinkButton } from "@/components/keyboard/F2ShortcutLinkButton";
import { DocumentsClient } from "./DocumentsClient";

const pageTitleByType: Record<string, string> = {
  invoice: "فاکتورهای فروش",
  order: "سفارش‌های فروش",
  quote: "پیش‌فاکتورها",
};

type Props = {
  params: Promise<{
    tenantId: string;
  }>;
  searchParams: Promise<{
    type?: string;
    status?: string;
    page?: string;
  }>;
};
export const metadata = { title: "اسناد فروش" };
export default async function SalesDocumentsPage({
  params,
  searchParams,
}: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const [fyResult, activeFYResult, customersResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getActiveFiscalYearAction(tenantId),
    listCustomersAction(tenantId, { active: true }),
  ]);
  const activeFY =
    activeFYResult.status === "success" ? activeFYResult.data : null;
  const fiscalYears = fyResult.status === "success" ? fyResult.data : [];
  const pageTitle = sp.type ? pageTitleByType[sp.type] ?? "اسناد فروش" : "اسناد فروش";
  const PAGE_SIZE = 50;
  const currentPage = Math.max(1, Number(sp.page) || 1);
  const docsResult = activeFY
    ? await listSalesDocsAction(tenantId, {
        fiscal_year_id: activeFY.id,
        type: sp.type as any,
        status: sp.status as any,
        limit: PAGE_SIZE,
        offset: (currentPage - 1) * PAGE_SIZE,
      })
    : { status: "success" as const, data: [] };
  return (
    <TenantModulePageContainer>
      {" "}
      <div className="flex items-center justify-between mb-6">
        {" "}
        <div>
          {" "}
          <RouteBreadcrumbs
            tenantId={tenantId}
            labels={{ [`/tenants/${tenantId}/sales/documents`]: pageTitle }}
          />{" "}
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
            {pageTitle}
          </h1>{" "}
        </div>{" "}
        <div className="flex items-center gap-2">
          <PrintButton filename="sales-documents" />
          <F2ShortcutLinkButton href={`/tenants/${tenantId}/sales/documents/new${sp.type ? `?type=${sp.type}` : ""}`}>
            فاکتور جدید
          </F2ShortcutLinkButton>
        </div>{" "}
      </div>{" "}
      {!activeFY ? (
        <Alert variant="warning">ابتدا یک سال مالی فعال داشته باشید.</Alert>
      ) : docsResult.status === "error" ? (
        <Alert variant="danger">{docsResult.message}</Alert>
      ) : (
        <DocumentsClient
          tenantId={tenantId}
          initialDocuments={docsResult.data}
          customers={
            customersResult.status === "success" ? customersResult.data : []
          }
          fiscalYears={fiscalYears}
          initialFyId={activeFY.id}
          initialType={sp.type ?? ""}
          initialStatus={sp.status ?? ""}
        />
      )}{" "}
      {activeFY && docsResult.status === "success" && (currentPage > 1 || docsResult.data.length === PAGE_SIZE) && (
        <div className="flex items-center justify-center gap-3 mt-6">
          {currentPage > 1 && (
            <Link
              href={`/tenants/${tenantId}/sales/documents?${new URLSearchParams({ ...(sp.type ? { type: sp.type } : {}), ...(sp.status ? { status: sp.status } : {}), page: String(currentPage - 1) }).toString()}`}
              className="px-4 py-2 rounded-md border border-[var(--border-primary)] text-sm hover:bg-[var(--bg-secondary)]"
            >
              صفحه قبل
            </Link>
          )}
          <span className="text-sm text-[var(--text-muted)]">صفحه {currentPage.toLocaleString("fa-IR")}</span>
          {docsResult.data.length === PAGE_SIZE && (
            <Link
              href={`/tenants/${tenantId}/sales/documents?${new URLSearchParams({ ...(sp.type ? { type: sp.type } : {}), ...(sp.status ? { status: sp.status } : {}), page: String(currentPage + 1) }).toString()}`}
              className="px-4 py-2 rounded-md border border-[var(--border-primary)] text-sm hover:bg-[var(--bg-secondary)]"
            >
              صفحه بعد
            </Link>
          )}
        </div>
      )}
    </TenantModulePageContainer>
  );
}
