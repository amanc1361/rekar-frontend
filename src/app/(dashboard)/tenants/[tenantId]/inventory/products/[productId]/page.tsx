import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getProductAction,
  listCategoriesAction,
  listWarehousesAction,
} from "@/features/inventory/actions";
import { listProductUnitsAction } from "@/features/inventory/actions/product_list";
import { Alert } from "@/components/ui";
import { ProductForm } from "../ProductForm";
import { ProductImageUpload } from "@/features/inventory/components/ProductImageUpload";
import { ProductTrackingPanel } from "@/features/inventory/components/ProductTrackingPanel";
import { ProductStockPanel } from "@/features/inventory/components/ProductStockPanel";
import { ProductUnitsPanel } from "@/features/inventory/components/ProductUnitsPanel";
import { ProductPricingPanel } from "@/features/inventory/components/ProductPricingPanel";
import { ProductVariantsPanel } from "@/features/inventory/components/ProductVariantsPanel";
import { ProductGalleryPanel } from "@/features/inventory/components/ProductGalleryPanel";
type Props = {
  params: Promise<{
    tenantId: string;
    productId: string;
  }>;
};
export const metadata = { title: "ویرایش کالا" };
export default async function EditProductPage({ params }: Props) {
  const { tenantId, productId } = await params;
  const [productResult, categoriesResult, warehousesResult, units] = await Promise.all([
    getProductAction(tenantId, productId),
    listCategoriesAction(tenantId),
    listWarehousesAction(tenantId),
    listProductUnitsAction(tenantId),
  ]);
  if (productResult.status === "error") {
    if (productResult.message?.includes("not found")) notFound();
    return <Alert variant="danger">{productResult.message}</Alert>;
  }
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs
        tenantId={tenantId}
        labels={{ [productId]: productResult.data.name }}
      />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        ویرایش کالا
      </h1>

      {/* Phase 4.2: Image upload */}
      <div className="mb-6 p-5 bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)]">
        <ProductImageUpload
          tenantId={tenantId}
          productId={productId}
          initialImageUrl={productResult.data.image_url || null}
        />
      </div>

      <ProductForm
        tenantId={tenantId}
        mode="edit"
        product={productResult.data}
        categories={
          categoriesResult.status === "success" ? categoriesResult.data : []
        }
        unitSuggestions={units}
      />

      <ProductStockPanel
        tenantId={tenantId}
        product={productResult.data}
        warehouses={warehousesResult.status === "success" ? warehousesResult.data : []}
      />

      {productResult.data.product_type !== "service" && (
        <ProductUnitsPanel tenantId={tenantId} product={productResult.data} />
      )}

      <ProductGalleryPanel tenantId={tenantId} productId={productResult.data.id} />

      <ProductPricingPanel tenantId={tenantId} product={productResult.data} />

      {!productResult.data.parent_product_id && productResult.data.product_type !== "service" && (
        <ProductVariantsPanel tenantId={tenantId} product={productResult.data} />
      )}

      <ProductTrackingPanel
        tenantId={tenantId}
        product={productResult.data}
        warehouses={warehousesResult.status === "success" ? warehousesResult.data : []}
      />
    </TenantModulePageContainer>
  );
}
