import { RouteBreadcrumbs } from "@/components/layout";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { TemplateBuilder } from "@/features/accounting/components/TemplateBuilder";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "قالب جدید" };
export default async function NewTemplatePage({ params }: Props) {
  const { tenantId } = await params;
  return (
    <AccountingPageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        {" "}
        قالب سند جدید{" "}
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        ساخت قالب با متغیرها — هنگام استفاده، مقادیر را پر می‌کنید{" "}
      </p>{" "}
      <TemplateBuilder tenantId={tenantId} />{" "}
    </AccountingPageContainer>
  );
}
