import { RouteBreadcrumbs } from "@/components/layout";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { listTafsiliTypesAction } from "@/features/accounting/actions/tafsili";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { AgingClient } from "./AgingClient";

type Props = { params: Promise<{ tenantId: string }>; searchParams: Promise<{ direction?: string }> };
export const metadata = { title: "سن مطالبات و بدهی‌ها" };

export default async function AgingPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const direction = (await searchParams).direction === 'payable' ? 'payable' : 'receivable';
  const [fyResult, dtResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    listTafsiliTypesAction(tenantId),
  ]);
  return (
    <AccountingPageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">سن مطالبات و بدهی‌ها</h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        مانده‌ی باز هر مشتری/تأمین‌کننده به تفکیک بازه‌های سنی — روی سرفصل حسابداری
      </p>
      {fyResult.status === "error" ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        <AgingClient
          key={direction}
          initialDirection={direction}
          tenantId={tenantId}
          fiscalYears={fyResult.data}
          tafsiliTypes={dtResult.status === "success" ? dtResult.data : []}
        />
      )}
    </AccountingPageContainer>
  );
}
