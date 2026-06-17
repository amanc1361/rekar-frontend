import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCustomersAction } from "@/features/sales/actions";
import { Alert, Pagination } from "@/components/ui";
import { PrintButton } from '@/components/print';
import { F2ShortcutLinkButton } from "@/components/keyboard/F2ShortcutLinkButton";
import { CustomersClient } from "./CustomersClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
  searchParams: Promise<{ page?: string }>;
};
export const metadata = { title: "مشتریان" };
export default async function CustomersPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const currentPage = Math.max(1, Number(sp.page) || 1);
  const result = await listCustomersAction(tenantId, { page: currentPage, perPage: 25 });
  return (
    <TenantModulePageContainer>
      {" "}
      <div className="flex items-center justify-between mb-6">
        {" "}
        <div>
          {" "}
          <RouteBreadcrumbs tenantId={tenantId} />{" "}
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
            مشتریان
          </h1>{" "}
        </div>{" "}
        <div className="flex items-center gap-2">
          <PrintButton filename="customers" />
          <F2ShortcutLinkButton href={`/tenants/${tenantId}/sales/customers/new`}>
            مشتری جدید
          </F2ShortcutLinkButton>
        </div>{" "}
      </div>{" "}
      {result.status === "error" ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : (
        <>
          <CustomersClient tenantId={tenantId} initialList={result.data} />
          {result.meta && (
            <Pagination page={result.meta.page} perPage={result.meta.per_page} total={result.meta.total} />
          )}
        </>
      )}{" "}
    </TenantModulePageContainer>
  );
}
