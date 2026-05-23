import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  listFiscalYearsAction,
} from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { getTenantAction } from "@/features/tenant/actions";
import { Alert } from "@/components/ui";
import { JournalEntryForm } from "@/features/accounting/components/JournalEntryForm";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "سند جدید" };
export default async function NewJournalPage({ params }: Props) {
  const { tenantId } = await params;
  const [fyResult, tenantResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getTenantAction(tenantId),
  ]);
  if (fyResult.status === "error") {
    return (
      <AccountingPageContainer>
        {" "}
        <Alert variant="danger">{fyResult.message}</Alert>{" "}
      </AccountingPageContainer>
    );
  } // اگر هیچ سال مالی وجود ندارد، redirect کن
  if (fyResult.data.length === 0) {
    redirect(`/tenants/${tenantId}/accounting/fiscal-years`);
  } // اگر هیچ سال مالی باز نیست، نمی‌شود سند ثبت کرد
  const openFYs = fyResult.data.filter((f) => f.status === "open");
  if (openFYs.length === 0) {
    return (
      <AccountingPageContainer>
        {" "}
        <RouteBreadcrumbs tenantId={tenantId} />{" "}
        <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
          {" "}
          سند جدید{" "}
        </h1>{" "}
        <Alert variant="warning">
          {" "}
          <div className="space-y-2">
            {" "}
            <p className="text-sm font-medium">
              سال مالی باز برای ثبت سند وجود ندارد
            </p>{" "}
            <p className="text-xs">
              {" "}
              همه‌ی سال‌های مالی شما بسته یا بایگانی شده‌اند. برای ثبت سند جدید،
              باید یک سال مالی باز کنید یا یک سال جدید بسازید.{" "}
            </p>{" "}
            <Link
              href={`/tenants/${tenantId}/accounting/fiscal-years`}
              className="inline-block mt-2 text-sm font-medium text-[var(--text-primary)] hover:underline"
            >
              {" "}
              مدیریت سال‌های مالی →{" "}
            </Link>{" "}
          </div>{" "}
        </Alert>{" "}
      </AccountingPageContainer>
    );
  }
  return (
    <AccountingPageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        {" "}
        سند جدید{" "}
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        ابتدا به صورت پیش‌نویس ذخیره می‌شود؛ سپس می‌توانید آن را به موقت و قطعی
        ارتقا دهید{" "}
      </p>{" "}
      <JournalEntryForm
        tenantId={tenantId}
        fiscalYears={openFYs}
        tenant={tenantResult.status === "success" ? tenantResult.data.tenant : null}
        initialAccountsByID={{}}
      />{" "}
    </AccountingPageContainer>
  );
}
