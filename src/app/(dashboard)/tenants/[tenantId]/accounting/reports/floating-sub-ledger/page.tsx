import { RouteBreadcrumbs } from "@/components/layout";
import {
  listFiscalYearsAction,
} from "@/features/accounting/actions";
import { listTafsiliTypesAction } from "@/features/accounting/actions/tafsili";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { getTenantAction } from "@/features/tenant/actions";
import { requireUser } from "@/lib/auth/session";
import { FloatingSubLedgerClient } from "./FloatingSubLedgerClient";

type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};

export const metadata = { title: "کارت حساب تفصیل" };

export default async function FloatingSubLedgerPage({ params }: Props) {
  const { tenantId } = await params;
  const [fyResult, dtResult, tenantResult, user] = await Promise.all([
    listFiscalYearsAction(tenantId),
    listTafsiliTypesAction(tenantId),
    getTenantAction(tenantId),
    requireUser(),
  ]);
  return (
    <AccountingPageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        کارت حساب تفصیل
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        ریز گردش یک تفصیل شناور (طرف‌حساب) با مانده در حال گردش
      </p>
      {fyResult.status === "error" ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        <FloatingSubLedgerClient
          tenantId={tenantId}
          fiscalYears={fyResult.data}
          tafsiliTypes={dtResult.status === "success" ? dtResult.data : []}
          tenant={tenantResult.status === "success" ? tenantResult.data.tenant : null}
        />
      )}
    </AccountingPageContainer>
  );
}
