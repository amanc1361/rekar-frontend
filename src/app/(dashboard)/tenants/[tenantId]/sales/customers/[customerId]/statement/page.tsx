import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { notFound } from "next/navigation";
import { customerStatementAction } from "@/features/sales/actions";
import { getTenantAction } from "@/features/tenant/actions";
import { Alert } from "@/components/ui";
import { StatementClient } from "./StatementClient";
type Props = {
  params: Promise<{
    tenantId: string;
    customerId: string;
  }>;
  searchParams: Promise<{
    from?: string;
    to?: string;
  }>;
};
export const metadata = { title: "صورتحساب مشتری" };
export default async function CustomerStatementPage({
  params,
  searchParams,
}: Props) {
  const { tenantId, customerId } = await params;
  const sp = await searchParams;
  const [result, tenantR] = await Promise.all([
    customerStatementAction(tenantId, customerId, sp.from, sp.to),
    getTenantAction(tenantId),
  ]);
  if (result.status === "error") {
    if (result.message?.includes("not found")) notFound();
    return <Alert variant="danger">{result.message}</Alert>;
  }
  const tenant = tenantR.status === 'success' ? tenantR.data.tenant : null;
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs
        tenantId={tenantId}
        labels={{ [customerId]: result.data.customer_name }}
      />{" "}
      <StatementClient
        tenantId={tenantId}
        customerId={customerId}
        statement={result.data}
        tenant={tenant}
      />{" "}
    </TenantModulePageContainer>
  );
}
