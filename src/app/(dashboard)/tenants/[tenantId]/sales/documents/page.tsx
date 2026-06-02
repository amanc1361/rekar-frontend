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
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
  searchParams: Promise<{
    type?: string;
    status?: string;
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
  const docsResult = activeFY
    ? await listSalesDocsAction(tenantId, {
        fiscal_year_id: activeFY.id,
        type: sp.type as any,
        status: sp.status as any,
      })
    : { status: "success" as const, data: [] };
  return (
    <TenantModulePageContainer>
      {" "}
      <div className="flex items-center justify-between mb-6">
        {" "}
        <div>
          {" "}
          <RouteBreadcrumbs tenantId={tenantId} />{" "}
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
            اسناد فروش
          </h1>{" "}
        </div>{" "}
        <div className="flex items-center gap-2">
          <PrintButton filename="sales-documents" />
          <F2ShortcutLinkButton href={`/tenants/${tenantId}/sales/documents/new${sp.type ? `?type=${sp.type}` : ""}`}>
            سند جدید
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
    </TenantModulePageContainer>
  );
}
