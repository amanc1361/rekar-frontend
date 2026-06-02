import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { listAccountsAction } from "@/features/accounting/actions";
import { CustomerForm } from "../CustomerForm";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "مشتری جدید" };
export default async function NewCustomerPage({ params }: Props) {
  const { tenantId } = await params;
  const accountsResult = await listAccountsAction(tenantId, {
    postable: true,
    active: true,
  });
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        مشتری جدید
      </h1>{" "}
      <CustomerForm
        tenantId={tenantId}
        mode="create"
        accounts={
          accountsResult.status === "success" ? accountsResult.data : []
        }
      />{" "}
    </TenantModulePageContainer>
  );
}
