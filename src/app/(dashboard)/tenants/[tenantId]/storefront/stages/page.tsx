import { RouteBreadcrumbs } from "@/components/layout";
import { StagesSettingsClient } from "./StagesSettingsClient";

type Props = { params: Promise<{ tenantId: string }> };
export const metadata = { title: "مراحل کار" };

export default async function StagesPage({ params }: Props) {
  const { tenantId } = await params;
  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">مراحل کار</h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        برای چاپ، خدمات یا تولیدی: مراحل انجام هر سفارش را تعریف کنید و برای هر مرحله پیامک خودکار به مشتری بفرستید.
      </p>
      <StagesSettingsClient tenantId={tenantId} />
    </div>
  );
}
