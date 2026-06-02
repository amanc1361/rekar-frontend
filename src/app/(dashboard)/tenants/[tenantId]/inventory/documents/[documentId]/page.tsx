import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getDocumentAction,
  listWarehousesAction,
  listProductsAction,
} from "@/features/inventory/actions";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { getTenantAction } from "@/features/tenant/actions";
import { Alert } from "@/components/ui";
import { DocumentDetail } from "./DocumentDetail";
import { toFa } from "@/lib/utils";
type Props = {
  params: Promise<{
    tenantId: string;
    documentId: string;
  }>;
};
export const metadata = { title: "جزئیات سند" };
export default async function DocumentDetailPage({ params }: Props) {
  const { tenantId, documentId } = await params;
  const [docResult, fyResult, whResult, productsResult, tenantR] = await Promise.all([
    getDocumentAction(tenantId, documentId),
    listFiscalYearsAction(tenantId),
    listWarehousesAction(tenantId),
    listProductsAction(tenantId, {}),
    getTenantAction(tenantId),
  ]);
  if (docResult.status === "error") {
    if (docResult.message?.includes("not found")) notFound();
    return <Alert variant="danger">{docResult.message}</Alert>;
  }
  const tenant = tenantR.status === 'success' ? tenantR.data.tenant : null;
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs
        tenantId={tenantId}
        labels={{ [documentId]: `سند #${toFa(docResult.data.document_number)}` }}
      />{" "}
      <DocumentDetail
        tenantId={tenantId}
        document={docResult.data}
        fiscalYears={fyResult.status === "success" ? fyResult.data : []}
        warehouses={whResult.status === "success" ? whResult.data : []}
        products={
          productsResult.status === "success" ? productsResult.data : []
        }
        tenant={tenant}
      />{" "}
    </TenantModulePageContainer>
  );
}
