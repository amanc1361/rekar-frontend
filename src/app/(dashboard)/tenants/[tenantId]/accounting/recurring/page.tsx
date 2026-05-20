import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import {
  listRecurringAction,
  listTemplatesAction,
} from "@/features/accounting/actions";
import { RecurringClient } from "./RecurringClient";
import { Alert } from "@/components/ui";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "اسناد دوره‌ای" };
export default async function RecurringPage({ params }: Props) {
  const { tenantId } = await params;
  const [recResult, tmplResult] = await Promise.all([
    listRecurringAction(tenantId, false),
    listTemplatesAction(tenantId, true),
  ]);
  return (
    <div className="max-w-5xl mx-auto py-6 px-4">
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        {" "}
        اسناد دوره‌ای{" "}
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        اجرای خودکار قالب در روزهای مشخص (روزانه/هفتگی/ماهانه){" "}
      </p>{" "}
      {recResult.status === "error" ? (
        <Alert variant="danger">{recResult.message}</Alert>
      ) : (
        <RecurringClient
          tenantId={tenantId}
          initialRecurring={recResult.data}
          templates={tmplResult.status === "success" ? tmplResult.data : []}
        />
      )}{" "}
    </div>
  );
}
