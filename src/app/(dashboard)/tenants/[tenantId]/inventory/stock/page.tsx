import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import {
  listStockAction,
  listWarehousesAction,
} from "@/features/inventory/actions";
import { Alert } from "@/components/ui";
import { StockClient } from "./StockClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
  searchParams: Promise<{
    warehouse_id?: string;
  }>;
};
export const metadata = { title: "موجودی فعلی" };
export default async function StockPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const [stockResult, whResult] = await Promise.all([
    listStockAction(tenantId, sp.warehouse_id),
    listWarehousesAction(tenantId),
  ]);
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        موجودی فعلی
      </h1>{" "}
      {stockResult.status === "error" ? (
        <Alert variant="danger">{stockResult.message}</Alert>
      ) : (
        <StockClient
          tenantId={tenantId}
          initialStock={stockResult.data}
          warehouses={whResult.status === "success" ? whResult.data : []}
          initialWarehouseId={sp.warehouse_id ?? ""}
        />
      )}{" "}
    </TenantModulePageContainer>
  );
}
