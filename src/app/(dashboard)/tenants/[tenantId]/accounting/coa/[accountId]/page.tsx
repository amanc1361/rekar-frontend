import { RouteBreadcrumbs } from "@/components/layout";
import { notFound } from "next/navigation";
import {
  getAccountAction,
  listAccountsAction,
} from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { EditAccountForm } from "./EditAccountForm";
type Props = {
  params: Promise<{
    tenantId: string;
    accountId: string;
  }>;
};
export const metadata = { title: "ویرایش سرفصل" };
export default async function EditAccountPage({ params }: Props) {
  const { tenantId, accountId } = await params;
  const [accountResult, parentsResult] = await Promise.all([
    getAccountAction(tenantId, accountId),
    listAccountsAction(tenantId, { postable: false, active: true }),
  ]);
  if (accountResult.status === "error") {
    if (accountResult.message?.includes("not found")) notFound();
    return <Alert variant="danger">{accountResult.message}</Alert>;
  }
  return (
    <AccountingPageContainer>
      {" "}
      <RouteBreadcrumbs
        tenantId={tenantId}
        labels={{ [accountId]: accountResult.data.name }}
      />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        {" "}
        ویرایش سرفصل{" "}
      </h1>{" "}
      <EditAccountForm
        tenantId={tenantId}
        account={accountResult.data}
        parentOptions={
          parentsResult.status === "success" ? parentsResult.data : []
        }
      />{" "}
    </AccountingPageContainer>
  );
}
