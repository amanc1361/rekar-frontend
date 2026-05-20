import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import { getInventorySettingsAction } from "@/features/inventory/actions";
import { listAccountsAction } from "@/features/accounting/actions";
import { Alert } from "@/components/ui";
import { SettingsClient } from "./SettingsClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "تنظیمات حسابداری انبار" };
export default async function InventorySettingsPage({ params }: Props) {
  const { tenantId } = await params;
  const [settingsResult, accountsResult] = await Promise.all([
    getInventorySettingsAction(tenantId),
    listAccountsAction(tenantId, { postable: true, active: true }),
  ]);
  if (settingsResult.status === "error") {
    return (
      <div className="max-w-4xl mx-auto py-6 px-4">
        {" "}
        <Alert variant="danger">{settingsResult.message}</Alert>{" "}
      </div>
    );
  }
  return (
    <div className="max-w-3xl mx-auto py-6 px-4">
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        {" "}
        تنظیمات حسابداری انبار{" "}
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        حساب‌های پیش‌فرض برای اتصال خودکار اسناد انبار به حسابداری{" "}
      </p>{" "}
      <SettingsClient
        tenantId={tenantId}
        initialSettings={settingsResult.data}
        accounts={
          accountsResult.status === "success" ? accountsResult.data : []
        }
      />{" "}
    </div>
  );
}
