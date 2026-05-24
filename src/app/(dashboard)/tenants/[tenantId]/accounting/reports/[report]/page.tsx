import { notFound } from "next/navigation";
import { RouteBreadcrumbs } from "@/components/layout";
import {
  listDimensionTypesAction,
  listFiscalYearsAction,
} from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Alert } from "@/components/ui";
import { AccountBrowseClient } from "../account-browse/AccountBrowseClient";
import { BalanceSheetClient } from "../balance-sheet/BalanceSheetClient";
import { GeneralLedgerClient } from "../general-ledger/GeneralLedgerClient";
import { JournalLedgerClient } from "../journal-ledger/JournalLedgerClient";
import { ProfitLossClient } from "../profit-loss/ProfitLossClient";
import { SubsidiaryLedgerClient } from "../subsidiary-ledger/SubsidiaryLedgerClient";
import { TrialBalanceClient } from "../trial-balance/TrialBalanceClient";
import type { DimensionType, FiscalYearAccounting } from "@/types/api";
import { getTenantAction } from "@/features/tenant/actions";

type Props = {
  params: Promise<{
    tenantId: string;
    report: string;
  }>;
  searchParams: Promise<{
    account?: string;
    fy?: string;
  }>;
};

const REPORT_TITLES: Record<string, string> = {
  "account-browse": "مرور حساب‌ها",
  "trial-balance": "تراز آزمایشی",
  "general-ledger": "دفتر کل",
  "subsidiary-ledger": "دفتر معین",
  "journal-ledger": "دفتر روزنامه",
  "balance-sheet": "ترازنامه",
  "profit-loss": "صورت سود و زیان",
};

export function generateMetadata({ params }: Props) {
  return params.then(({ report }) => ({
    title: REPORT_TITLES[report] ?? "گزارش مالی",
  }));
}

export default async function AccountingReportPage({
  params,
  searchParams,
}: Props) {
  const { tenantId, report } = await params;
  const sp = await searchParams;
  const title = REPORT_TITLES[report];

  if (!title) {
    notFound();
  }

  const [fyResult, dtResult, tenantResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    report === "subsidiary-ledger"
      ? listDimensionTypesAction(tenantId)
      : Promise.resolve(null),
    getTenantAction(tenantId),
  ]);
  const tenant = tenantResult.status === "success" ? tenantResult.data.tenant : null;

  return (
    <AccountingPageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        {title}
      </h1>
      {fyResult.status === "error" ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        renderReport({
          report,
          tenantId,
          fiscalYears: fyResult.data,
          dimensionTypes:
            dtResult && dtResult.status === "success" ? dtResult.data : [],
          initialAccountId: sp.account ?? null,
          initialFyId: sp.fy ?? null,
          tenantName: tenant?.name,
          tenantSubtitle: tenant?.legal_name,
        })
      )}
    </AccountingPageContainer>
  );
}

type RenderReportArgs = {
  report: string;
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  dimensionTypes: DimensionType[];
  initialAccountId: string | null;
  initialFyId: string | null;
  tenantName?: string | null;
  tenantSubtitle?: string | null;
};

function renderReport({
  report,
  tenantId,
  fiscalYears,
  dimensionTypes,
  initialAccountId,
  initialFyId,
  tenantName,
  tenantSubtitle,
}: RenderReportArgs) {
  switch (report) {
    case "account-browse":
      return (
        <AccountBrowseClient tenantId={tenantId} fiscalYears={fiscalYears} tenantName={tenantName} tenantSubtitle={tenantSubtitle} />
      );
    case "trial-balance":
      return (
        <TrialBalanceClient tenantId={tenantId} fiscalYears={fiscalYears} tenantName={tenantName} tenantSubtitle={tenantSubtitle} />
      );
    case "general-ledger":
      return (
        <GeneralLedgerClient
          tenantId={tenantId}
          fiscalYears={fiscalYears}
          initialAccountId={initialAccountId}
          initialFyId={initialFyId}
          tenantName={tenantName}
          tenantSubtitle={tenantSubtitle}
        />
      );
    case "subsidiary-ledger":
      return (
        <SubsidiaryLedgerClient
          tenantId={tenantId}
          fiscalYears={fiscalYears}
          dimensionTypes={dimensionTypes}
          tenantName={tenantName}
          tenantSubtitle={tenantSubtitle}
        />
      );
    case "journal-ledger":
      return (
        <JournalLedgerClient tenantId={tenantId} fiscalYears={fiscalYears} tenantName={tenantName} tenantSubtitle={tenantSubtitle} />
      );
    case "balance-sheet":
      return (
        <BalanceSheetClient tenantId={tenantId} fiscalYears={fiscalYears} tenantName={tenantName} tenantSubtitle={tenantSubtitle} />
      );
    case "profit-loss":
      return <ProfitLossClient tenantId={tenantId} fiscalYears={fiscalYears} tenantName={tenantName} tenantSubtitle={tenantSubtitle} />;
    default:
      notFound();
  }
}
