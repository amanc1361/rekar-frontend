import {
  getAdminMeAction,
  getStorefrontDomainRoutingAction,
  getZarinpalSettingsAction,
} from "@/features/platform-admin/actions";
import { Alert } from "@/components/ui";
import { AdminSettingsClient } from "./AdminSettingsClient";
import { ZarinpalSettings } from "./ZarinpalSettings";
import { StorefrontDomainRouting } from "./StorefrontDomainRouting";

export const metadata = { title: "تنظیمات پنل" };

export default async function AdminSettingsPage() {
  const [me, zp, domainRouting] = await Promise.all([
    getAdminMeAction(),
    getZarinpalSettingsAction(),
    getStorefrontDomainRoutingAction(),
  ]);
  if (me.status === "error") {
    return <Alert variant="danger">{me.message}</Alert>;
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          تنظیمات پنل
        </h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">
          حساب: {me.data.username} ({me.data.full_name})
        </p>
      </div>
      <ZarinpalSettings initial={zp.status === "success" ? zp.data : null} />
      {domainRouting.status === "success" ? (
        <StorefrontDomainRouting initial={domainRouting.data} />
      ) : (
        <Alert variant="danger">{domainRouting.message}</Alert>
      )}
      <AdminSettingsClient />
    </div>
  );
}
