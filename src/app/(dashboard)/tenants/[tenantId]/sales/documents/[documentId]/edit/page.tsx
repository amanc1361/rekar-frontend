import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  getSalesDocAction,
  getCustomerAction,
  getSalesSettingsAction,
} from "@/features/sales/actions";
import {
  listWarehousesAction,
  listProductsAction,
} from "@/features/inventory/actions";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { Alert } from "@/components/ui";
import { DocumentForm } from "../../DocumentForm";
import { toFa } from "@/lib/utils";
type Props = {
  params: Promise<{
    tenantId: string;
    documentId: string;
  }>;
};
export const metadata = { title: "ویرایش سند فروش" };
export default async function EditSalesDocPage({ params }: Props) {
  const { tenantId, documentId } = await params;
  const docResult = await getSalesDocAction(tenantId, documentId);
  if (docResult.status === "error") {
    if (docResult.message?.includes("not found")) notFound();
    return <Alert variant="danger">{docResult.message}</Alert>;
  }
  if (docResult.data.status !== "draft") {
    redirect(`/tenants/${tenantId}/sales/documents/${documentId}`);
  }
  const [customerResult, fyResult, whResult, productsResult, settingsResult] =
    await Promise.all([
      getCustomerAction(tenantId, docResult.data.customer_id),
      listFiscalYearsAction(tenantId),
      listWarehousesAction(tenantId),
      listProductsAction(tenantId, { active: true }),
      getSalesSettingsAction(tenantId),
    ]);
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs
        tenantId={tenantId}
        labels={{ [documentId]: `سند #${toFa(docResult.data.document_number)}` }}
      />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        ویرایش سند
      </h1>{" "}
      <DocumentForm
        tenantId={tenantId}
        mode="edit"
        document={docResult.data}
        fiscalYears={fyResult.status === "success" ? fyResult.data : []}
        warehouses={whResult.status === "success" ? whResult.data : []}
        existingCustomer={
          customerResult.status === "success" ? customerResult.data : null
        }
        existingProducts={
          productsResult.status === "success" ? productsResult.data : []
        }
        settings={
          settingsResult.status === "success" ? settingsResult.data : null
        }
      />{" "}
    </TenantModulePageContainer>
  );
}
