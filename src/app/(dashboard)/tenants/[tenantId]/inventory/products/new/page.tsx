import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { listCategoriesAction } from "@/features/inventory/actions";
import { listProductUnitsAction } from '@/features/inventory/actions/product_list';
import { Alert } from "@/components/ui";
import { ProductForm } from "../ProductForm";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "کالای جدید" };
export default async function NewProductPage({ params }: Props) {
  const { tenantId } = await params;
  const [result, units] = await Promise.all([listCategoriesAction(tenantId), listProductUnitsAction(tenantId)]);
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        کالای جدید
      </h1>{" "}
      <ProductForm
        tenantId={tenantId}
        mode="create"
        categories={result.status === "success" ? result.data : []}
        unitSuggestions={units}
      />{" "}
    </TenantModulePageContainer>
  );
}
