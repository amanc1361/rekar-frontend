import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { Alert } from "@/components/ui";
import { GeneralLedgerClient } from "./GeneralLedgerClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
  searchParams: Promise<{
    account?: string;
    fy?: string;
  }>;
};
export const metadata = { title: "دفتر کل" };
export default async function GeneralLedgerPage({
  params,
  searchParams,
}: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const fyResult = await listFiscalYearsAction(tenantId);
  return (
    <div className="max-w-7xl mx-auto py-6 px-4">
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        {" "}
        دفتر کل{" "}
      </h1>{" "}
      {fyResult.status === "error" ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        <GeneralLedgerClient
          tenantId={tenantId}
          fiscalYears={fyResult.data}
          initialAccountId={sp.account ?? null}
          initialFyId={sp.fy ?? null}
        />
      )}{" "}
    </div>
  );
}
