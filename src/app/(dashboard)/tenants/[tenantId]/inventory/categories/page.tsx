import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { listCategoriesAction } from "@/features/inventory/actions";
import { Alert } from "@/components/ui";
import { CategoriesClient } from "./CategoriesClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "دسته‌بندی کالاها" };
export default async function CategoriesPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listCategoriesAction(tenantId);
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        {" "}
        دسته‌بندی کالاها{" "}
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        دسته‌بندی‌های درختی برای سازماندهی کالاها{" "}
      </p>{" "}
      {result.status === "error" ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : (
        <CategoriesClient tenantId={tenantId} initialList={result.data} />
      )}{" "}
    </TenantModulePageContainer>
  );
}
