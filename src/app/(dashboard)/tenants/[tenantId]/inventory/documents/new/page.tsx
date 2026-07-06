import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { redirect } from "next/navigation";
import { listWarehousesAction } from "@/features/inventory/actions";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { listAccountsAction } from "@/features/accounting/actions";
import { getInventorySettingsAction } from "@/features/inventory/actions";
import { Alert } from "@/components/ui";
import { DocumentForm } from "../DocumentForm";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
  searchParams: Promise<{
    type?: string;
  }>;
};
export const metadata = { title: "سند جدید انبار" };
export default async function NewDocumentPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const [fyResult, whResult, accountsResult, settingsResult] =
    await Promise.all([
      listFiscalYearsAction(tenantId),
      listWarehousesAction(tenantId),
      listAccountsAction(tenantId, { postable: true, active: true }),
      getInventorySettingsAction(tenantId),
    ]);
  if (fyResult.status === "error")
    return <Alert variant="danger">{fyResult.message}</Alert>;
  if (whResult.status === "error")
    return <Alert variant="danger">{whResult.message}</Alert>;
  const openFYs = fyResult.data.filter((f) => f.status === "open");
  if (openFYs.length === 0) {
    return (
      <TenantModulePageContainer>
        {" "}
        <Alert variant="warning">
          {" "}
          <p className="text-sm">
            برای ثبت سند، ابتدا یک دوره مالی باز کنید.
          </p>{" "}
        </Alert>{" "}
      </TenantModulePageContainer>
    );
  }
  if (whResult.data.length === 0) {
    return (
      <TenantModulePageContainer>
        {" "}
        <Alert variant="warning">
          {" "}
          <p className="text-sm">
            برای ثبت سند، ابتدا یک انبار تعریف کنید.
          </p>{" "}
          <Link
            href={`/tenants/${tenantId}/inventory/warehouses`}
            className="inline-block mt-2 text-sm font-medium text-[var(--text-primary)] hover:underline"
          >
            {" "}
            تعریف انبار →{" "}
          </Link>{" "}
        </Alert>{" "}
      </TenantModulePageContainer>
    );
  }
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        سند جدید
      </h1>{" "}
      <DocumentForm
        tenantId={tenantId}
        mode="create"
        initialType={(sp.type as any) ?? "receipt"}
        fiscalYears={openFYs}
        warehouses={whResult.data}
        accounts={
          accountsResult.status === "success" ? accountsResult.data : []
        }
        settings={
          settingsResult.status === "success" ? settingsResult.data : null
        }
      />{" "}
    </TenantModulePageContainer>
  );
}
