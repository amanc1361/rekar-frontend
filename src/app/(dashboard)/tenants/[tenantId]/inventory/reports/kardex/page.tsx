import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import {
  listWarehousesAction,
  getProductAction,
} from "@/features/inventory/actions";
import { Alert } from "@/components/ui";
import { KardexClient } from "./KardexClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
  searchParams: Promise<{
    product?: string;
    warehouse?: string;
    from?: string;
    to?: string;
  }>;
};
export const metadata = { title: "کاردکس" };
export default async function KardexPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const whResult = await listWarehousesAction(tenantId);
  let initialProduct = null;
  if (sp.product) {
    const result = await getProductAction(tenantId, sp.product);
    if (result.status === "success") initialProduct = result.data;
  }
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-2">
        کاردکس کالا
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        گردش کامل یک کالا — همه ورودی‌ها، خروجی‌ها و مانده‌ی موجودی{" "}
      </p>{" "}
      {whResult.status === "error" ? (
        <Alert variant="danger">{whResult.message}</Alert>
      ) : (
        <KardexClient
          tenantId={tenantId}
          warehouses={whResult.data}
          initialProduct={initialProduct}
          initialWarehouseId={sp.warehouse ?? ""}
          initialFromDate={sp.from ?? ""}
          initialToDate={sp.to ?? ""}
        />
      )}{" "}
    </TenantModulePageContainer>
  );
}
