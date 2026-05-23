import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSalesDocAction, getCustomerAction } from "@/features/sales/actions";
import {
  listWarehousesAction,
  listProductsAction,
} from "@/features/inventory/actions";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { Alert } from "@/components/ui";
import { DocumentDetail } from "./DocumentDetail";
import { toFa } from "@/lib/utils";
type Props = {
  params: Promise<{
    tenantId: string;
    documentId: string;
  }>;
};
export const metadata = { title: "جزئیات سند فروش" };
export default async function SalesDocDetailPage({ params }: Props) {
  const { tenantId, documentId } = await params;
  const docResult = await getSalesDocAction(tenantId, documentId);
  if (docResult.status === "error") {
    if (docResult.message?.includes("not found")) notFound();
    return <Alert variant="danger">{docResult.message}</Alert>;
  }
  const [customerResult, fyResult, whResult, productsResult] =
    await Promise.all([
      getCustomerAction(tenantId, docResult.data.customer_id),
      listFiscalYearsAction(tenantId),
      listWarehousesAction(tenantId),
      listProductsAction(tenantId, {}),
    ]);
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
        customer={
          customerResult.status === "success" ? customerResult.data : null
        }
        fiscalYears={fyResult.status === "success" ? fyResult.data : []}
        warehouses={whResult.status === "success" ? whResult.data : []}
        products={
          productsResult.status === "success" ? productsResult.data : []
        }
      />{" "}
    </TenantModulePageContainer>
  );
}
