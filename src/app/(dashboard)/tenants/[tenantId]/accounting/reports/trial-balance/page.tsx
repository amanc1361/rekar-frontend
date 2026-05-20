import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { Alert } from "@/components/ui";
import { TrialBalanceClient } from "./TrialBalanceClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "تراز آزمایشی" };
export default async function TrialBalancePage({ params }: Props) {
  const { tenantId } = await params;
  const fyResult = await listFiscalYearsAction(tenantId);
  return (
    <div className="max-w-7xl mx-auto py-6 px-4">
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        {" "}
        تراز آزمایشی{" "}
      </h1>{" "}
      {fyResult.status === "error" ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        <TrialBalanceClient tenantId={tenantId} fiscalYears={fyResult.data} />
      )}{" "}
    </div>
  );
}
