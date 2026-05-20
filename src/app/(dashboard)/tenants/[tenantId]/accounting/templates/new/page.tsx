import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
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
    <div className="max-w-5xl mx-auto py-6 px-4">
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
    </div>
  );
}
