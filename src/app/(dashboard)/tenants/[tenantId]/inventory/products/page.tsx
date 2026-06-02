import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  listProductsAction,
  listCategoriesAction,
} from "@/features/inventory/actions";
import { Alert } from "@/components/ui";
import { PrintButton } from '@/components/print';
import { F2ShortcutLinkButton } from "@/components/keyboard/F2ShortcutLinkButton";
import { ProductsClient } from "./ProductsClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "کالاها" };
export default async function ProductsPage({ params }: Props) {
  const { tenantId } = await params;
  const [productsResult, categoriesResult] = await Promise.all([
    listProductsAction(tenantId, {}),
    listCategoriesAction(tenantId),
  ]);
  return (
    <TenantModulePageContainer>
      {" "}
      <div className="flex items-center justify-between mb-6">
        {" "}
        <div>
          {" "}
          <RouteBreadcrumbs tenantId={tenantId} />{" "}
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
            کالاها
          </h1>{" "}
        </div>{" "}
        <div className="flex items-center gap-2">
          <PrintButton filename="products" />
          <F2ShortcutLinkButton href={`/tenants/${tenantId}/inventory/products/new`}>
            کالای جدید
          </F2ShortcutLinkButton>
        </div>{" "}
      </div>{" "}
      {productsResult.status === "error" ? (
        <Alert variant="danger">{productsResult.message}</Alert>
      ) : (
        <ProductsClient
          tenantId={tenantId}
          initialProducts={productsResult.data}
          categories={
            categoriesResult.status === "success" ? categoriesResult.data : []
          }
        />
      )}{" "}
    </TenantModulePageContainer>
  );
}
