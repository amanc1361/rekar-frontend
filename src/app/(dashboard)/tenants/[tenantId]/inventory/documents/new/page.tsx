import { RouteBreadcrumbs } from "@/components/layout";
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
      <div className="max-w-4xl mx-auto py-6 px-4">
        {" "}
        <Alert variant="warning">
          {" "}
          <p className="text-sm">
            برای ثبت سند، ابتدا یک سال مالی باز کنید.
          </p>{" "}
        </Alert>{" "}
      </div>
    );
  }
  if (whResult.data.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-6 px-4">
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
      </div>
    );
  }
  return (
    <div className="max-w-6xl mx-auto py-6 px-4">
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
    </div>
  );
}
