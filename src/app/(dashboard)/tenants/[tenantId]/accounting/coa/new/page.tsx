import { RouteBreadcrumbs } from "@/components/layout";
import { Alert } from "@/components/ui";
import { listAccountsAction } from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { CreateAccountForm } from "./CreateAccountForm";

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: "افزودن سرفصل" };

export default async function NewAccountPage({ params }: Props) {
  const { tenantId } = await params;

  const result = await listAccountsAction(tenantId, {
    postable: false,
    active: true,
  });

  return (
    <AccountingPageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        افزودن سرفصل جدید
      </h1>

      {result.status === "error" ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : (
        <CreateAccountForm tenantId={tenantId} parentOptions={result.data} />
      )}
    </AccountingPageContainer>
  );
}
