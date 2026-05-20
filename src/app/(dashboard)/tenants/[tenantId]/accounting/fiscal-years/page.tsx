import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import { listFiscalYearsAction } from "@/features/accounting/actions";
import { FiscalYearsClient } from "./FiscalYearsClient";
import { Alert } from "@/components/ui";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "سال‌های مالی" };
export default async function FiscalYearsPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listFiscalYearsAction(tenantId);
  return (
    <div className="max-w-4xl mx-auto py-6 px-4">
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        {" "}
        سال‌های مالی{" "}
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        مدیریت سال‌های مالی شرکت{" "}
      </p>{" "}
      {result.status === "error" ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : (
        <FiscalYearsClient tenantId={tenantId} initialList={result.data} />
      )}{" "}
    </div>
  );
}
