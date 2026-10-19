import { RouteBreadcrumbs } from "@/components/layout";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { listTafsiliTypesAction } from "@/features/accounting/actions/tafsili";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { FloatingTrialBalanceClient } from "./FloatingTrialBalanceClient";

type Props = { params: Promise<{ tenantId: string }> };
export const metadata = { title: "تراز تفصیلی" };

export default async function FloatingTrialBalancePage({ params }: Props) {
  const { tenantId } = await params;
  const [fyResult, dtResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    listTafsiliTypesAction(tenantId),
  ]);
  return (
    <AccountingPageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">تراز تفصیلی</h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        مانده‌ی هر مشتری، پروژه یا مرکز هزینه — اختیاراً محدود به یک سرفصل معین
      </p>
      {fyResult.status === "error" ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        <FloatingTrialBalanceClient
          tenantId={tenantId}
          fiscalYears={fyResult.data}
          tafsiliTypes={dtResult.status === "success" ? dtResult.data : []}
        />
      )}
    </AccountingPageContainer>
  );
}
