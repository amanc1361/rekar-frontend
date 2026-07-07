import { RouteBreadcrumbs } from "@/components/layout";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { TemplateBuilder } from "@/features/accounting/components/TemplateBuilder";
import {
  getTemplateAction,
  resolveAccountsByCodesAction,
} from "@/features/accounting/actions";
import { Alert } from "@/components/ui";

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: "ویرایش قالب" };

export default async function EditTemplatePage({ params }: Props) {
  const { tenantId, id } = await params;
  const tmplResult = await getTemplateAction(tenantId, id);

  if (tmplResult.status === "error") {
    return (
      <AccountingPageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger" className="mt-4">
          {tmplResult.message ?? "قالب یافت نشد"}
        </Alert>
      </AccountingPageContainer>
    );
  }

  const template = tmplResult.data;
  const accounts = await resolveAccountsByCodesAction(
    tenantId,
    template.template_data.map((l) => l.account_code)
  );

  return (
    <AccountingPageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        ویرایش قالب سند
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        سرفصل‌ها، متغیرها و ردیف‌های قالب «{template.name}» را ویرایش کنید
      </p>
      <TemplateBuilder
        tenantId={tenantId}
        initialTemplate={template}
        initialAccounts={accounts}
      />
    </AccountingPageContainer>
  );
}
