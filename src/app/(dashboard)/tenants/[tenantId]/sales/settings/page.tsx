import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { getSalesSettingsAction } from "@/features/sales/actions";
import { listAccountsAction } from "@/features/accounting/actions";
import { listWarehousesAction } from "@/features/inventory/actions";
import { Alert } from "@/components/ui";
import { SettingsClient } from "./SettingsClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "تنظیمات فروش" };
export default async function SalesSettingsPage({ params }: Props) {
  const { tenantId } = await params;
  const [settingsResult, accountsResult, whResult] = await Promise.all([
    getSalesSettingsAction(tenantId),
    listAccountsAction(tenantId, { postable: true, active: true }),
    listWarehousesAction(tenantId),
  ]);
  if (settingsResult.status === "error") {
    return (
      <TenantModulePageContainer>
        {" "}
        <Alert variant="danger">{settingsResult.message}</Alert>{" "}
      </TenantModulePageContainer>
    );
  }
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        تنظیمات حسابداری فروش
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        حساب‌های پیش‌فرض برای اتصال خودکار فاکتور فروش به حسابداری و انبار{" "}
      </p>{" "}
      <SettingsClient
        tenantId={tenantId}
        initialSettings={settingsResult.data}
        accounts={
          accountsResult.status === "success" ? accountsResult.data : []
        }
        warehouses={whResult.status === "success" ? whResult.data : []}
      />{" "}
    </TenantModulePageContainer>
  );
}
