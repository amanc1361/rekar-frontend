import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import { Plus } from "lucide-react";
import {
  listDocumentsAction,
  listWarehousesAction,
} from "@/features/inventory/actions";
import {
  listFiscalYearsAction,
  getActiveFiscalYearAction,
} from "@/features/accounting/actions";
import { Alert, Button } from "@/components/ui";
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
export const metadata = { title: "اسناد انبار" };
export default async function DocumentsPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const [fyResult, activeFYResult, warehousesResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getActiveFiscalYearAction(tenantId),
    listWarehousesAction(tenantId),
  ]);
  const activeFY =
    activeFYResult.status === "success" ? activeFYResult.data : null;
  const fiscalYears = fyResult.status === "success" ? fyResult.data : []; // load documents for active FY
  const docsResult = activeFY
    ? await listDocumentsAction(tenantId, {
        fiscal_year_id: activeFY.id,
        type: sp.type as any,
        status: sp.status as any,
      })
    : { status: "success" as const, data: [] };
  return (
    <div className="max-w-7xl mx-auto py-6 px-4">
      {" "}
      <div className="flex items-center justify-between mb-6">
        {" "}
        <div>
          {" "}
          <RouteBreadcrumbs tenantId={tenantId} />{" "}
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
            اسناد انبار
          </h1>{" "}
        </div>{" "}
        <Link href={`/tenants/${tenantId}/inventory/documents/new`}>
          {" "}
          <Button variant="primary" iconStart={<Plus size={14} />}>
            سند جدید
          </Button>{" "}
        </Link>{" "}
      </div>{" "}
      {!activeFY ? (
        <Alert variant="warning">
          {" "}
          <p className="text-sm">
            برای مشاهده اسناد، ابتدا یک سال مالی فعال داشته باشید.
          </p>{" "}
        </Alert>
      ) : docsResult.status === "error" ? (
        <Alert variant="danger">{docsResult.message}</Alert>
      ) : (
        <DocumentsClient
          tenantId={tenantId}
          initialDocuments={docsResult.data}
          warehouses={
            warehousesResult.status === "success" ? warehousesResult.data : []
          }
          fiscalYears={fiscalYears}
          initialFyId={activeFY.id}
          initialType={sp.type ?? ""}
          initialStatus={sp.status ?? ""}
        />
      )}{" "}
    </div>
  );
}
