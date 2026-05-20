import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import { Plus } from "lucide-react";
import {
  listProductsAction,
  listCategoriesAction,
} from "@/features/inventory/actions";
import { Alert, Button } from "@/components/ui";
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
    <div className="max-w-7xl mx-auto py-6 px-4">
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
        <Link href={`/tenants/${tenantId}/inventory/products/new`}>
          {" "}
          <Button variant="primary" iconStart={<Plus size={14} />}>
            کالای جدید
          </Button>{" "}
        </Link>{" "}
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
    </div>
  );
}
