import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  getDocumentAction,
  listWarehousesAction,
  listProductsAction,
  getInventorySettingsAction,
} from "@/features/inventory/actions";
import {
  listFiscalYearsAction,
  listAccountsAction,
} from "@/features/accounting/actions";
import { Alert } from "@/components/ui";
import { DocumentForm } from "../../DocumentForm";
import { toFa } from "@/lib/utils";
type Props = {
  params: Promise<{
    tenantId: string;
    documentId: string;
  }>;
};
export const metadata = { title: "ویرایش سند انبار" };
export default async function EditDocumentPage({ params }: Props) {
  const { tenantId, documentId } = await params;
  const [
    docResult,
    fyResult,
    whResult,
    productsResult,
    accountsResult,
    settingsResult,
  ] = await Promise.all([
    getDocumentAction(tenantId, documentId),
    listFiscalYearsAction(tenantId),
    listWarehousesAction(tenantId),
    listProductsAction(tenantId, { active: true }),
    listAccountsAction(tenantId, { postable: true, active: true }),
    getInventorySettingsAction(tenantId),
  ]);
  if (docResult.status === "error") {
    if (docResult.message?.includes("not found")) notFound();
    return <Alert variant="danger">{docResult.message}</Alert>;
  } // فقط draft قابل ویرایش
  if (docResult.data.status !== "draft") {
    redirect(`/tenants/${tenantId}/inventory/documents/${documentId}`);
  }
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs
        tenantId={tenantId}
        labels={{ [documentId]: `سند #${toFa(docResult.data.document_number)}` }}
      />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        {" "}
        ویرایش سند{" "}
      </h1>{" "}
      <DocumentForm
        tenantId={tenantId}
        mode="edit"
        document={docResult.data}
        fiscalYears={fyResult.status === "success" ? fyResult.data : []}
        warehouses={whResult.status === "success" ? whResult.data : []}
        accounts={
          accountsResult.status === "success" ? accountsResult.data : []
        }
        settings={
          settingsResult.status === "success" ? settingsResult.data : null
        }
        existingProducts={
          productsResult.status === "success" ? productsResult.data : []
        }
      />{" "}
    </TenantModulePageContainer>
  );
}
