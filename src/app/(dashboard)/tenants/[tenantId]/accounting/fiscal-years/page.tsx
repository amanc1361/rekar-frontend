import { RouteBreadcrumbs } from "@/components/layout";
import { listFiscalYearsAction, getActiveFiscalYearAction } from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { FiscalYearsClient } from "./FiscalYearsClient";
import { Alert } from "@/components/ui";

type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};

export const metadata = { title: "دوره های مالی" };

export default async function FiscalYearsPage({ params }: Props) {
  const { tenantId } = await params;
  const [result, activeResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getActiveFiscalYearAction(tenantId),
  ]);
  const selectedFiscalYearId =
    activeResult.status === "success" && activeResult.data ? activeResult.data.id : null;

  return (
    <AccountingPageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        دوره های مالی
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        مدیریت دوره های مالی شرکت
      </p>
      {result.status === "error" ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : (
        <FiscalYearsClient
          tenantId={tenantId}
          initialList={result.data}
          selectedFiscalYearId={selectedFiscalYearId}
        />
      )}
    </AccountingPageContainer>
  );
}
