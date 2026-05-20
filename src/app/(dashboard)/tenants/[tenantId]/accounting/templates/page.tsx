import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import { Plus, Sparkles } from "lucide-react";
import {
  listTemplatesAction,
  listFiscalYearsAction,
} from "@/features/accounting/actions";
import { Alert, Button } from "@/components/ui";
import { TemplatesListClient } from "./TemplatesListClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "قالب‌های سند" };
export default async function TemplatesPage({ params }: Props) {
  const { tenantId } = await params;
  const [tmplResult, fyResult] = await Promise.all([
    listTemplatesAction(tenantId, false),
    listFiscalYearsAction(tenantId),
  ]);
  return (
    <div className="max-w-5xl mx-auto py-6 px-4">
      {" "}
      <div className="flex items-center justify-between mb-6">
        {" "}
        <div>
          {" "}
          <RouteBreadcrumbs tenantId={tenantId} />{" "}
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
            قالب‌های سند
          </h1>{" "}
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {" "}
            قالب آماده برای ثبت سریع اسناد تکراری{" "}
          </p>{" "}
        </div>{" "}
        <Link href={`/tenants/${tenantId}/accounting/templates/new`}>
          {" "}
          <Button variant="primary" iconStart={<Plus size={14} />}>
            {" "}
            قالب جدید{" "}
          </Button>{" "}
        </Link>{" "}
      </div>{" "}
      {tmplResult.status === "error" ? (
        <Alert variant="danger">{tmplResult.message}</Alert>
      ) : (
        <TemplatesListClient
          tenantId={tenantId}
          initialTemplates={tmplResult.data}
          fiscalYears={fyResult.status === "success" ? fyResult.data : []}
        />
      )}{" "}
    </div>
  );
}
