import Link from "next/link";
import {
  RouteBreadcrumbs,
  TenantModulePageContainer,
} from "@/components/layout";
import { Alert } from "@/components/ui";
import { getStorefrontSettingsAction } from "@/features/storefront/actions";
import { getTenantAction } from "@/features/tenant/actions";
import { StorefrontSettingsForm } from "@/features/storefront/components/StorefrontSettingsForm";
import { CommerceSettings } from "@/features/shop/CommerceSettings";
import { DomainSettings } from "@/features/shop/DomainSettings";
import { ConnectorSettings } from "@/features/shop/ConnectorSettings";
import { WebhookSettings } from "@/features/shop/WebhookSettings";
import { TemplateManager } from "@/features/shop/TemplateManager";
import { ModuleManager } from "@/features/shop/ModuleManager";
import { PageManager } from "@/features/shop/PageManager";
import { BundleManager } from "@/features/shop/BundleManager";
import {
  connectorKeysAction,
  shopDomainRoutingAction,
  shopDomainsAction,
  shopSettingsAction,
  storefrontModulesAction,
  storefrontMediaAction,
  storefrontPagesAction,
  storefrontTemplatesAction,
  webhookEndpointsAction,
} from "@/features/shop/actions";
import { listWarehousesAction } from "@/features/inventory/actions/warehouses";
import { listPriceListsAction } from "@/features/inventory/catalog/actions";
import { listAccountsAction } from "@/features/treasury/core/actions";

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: "فروشگاه آنلاین" };

export default async function StorefrontSettingsPage({ params }: Props) {
  const { tenantId } = await params;

  const [
    settingsResult,
    tenantResult,
    shop,
    domains,
    routing,
    connectorKeys,
    webhooks,
    templates,
    modules,
    pages,
    media,
    wh,
    pls,
    acc,
  ] = await Promise.all([
    getStorefrontSettingsAction(tenantId),
    getTenantAction(tenantId),
    shopSettingsAction(tenantId),
    shopDomainsAction(tenantId),
    shopDomainRoutingAction(tenantId),
    connectorKeysAction(tenantId),
    webhookEndpointsAction(tenantId),
    storefrontTemplatesAction(tenantId),
    storefrontModulesAction(tenantId),
    storefrontPagesAction(tenantId),
    storefrontMediaAction(tenantId),
    listWarehousesAction(tenantId),
    listPriceListsAction(tenantId),
    listAccountsAction(tenantId, undefined, true),
  ]);
  const accounts =
    acc.status === "success" ? acc.data.filter((a) => a.is_active) : [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} /><Link href={`/tenants/${tenantId}/storefront/growth`} className="inline-flex rounded-lg border px-4 py-2 my-3">آمار، تخفیف‌ها و ارتباط با مشتریان</Link>
      <Link href={`/tenants/${tenantId}/storefront/design`} className="inline-flex rounded-lg border px-4 py-2 my-3 ms-2">طراحی اختصاصی و پیش‌نمایش واقعی</Link>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        فروشگاه آنلاین
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        تنظیمات نمایش، تماس، روش‌های پرداخت و SEO فروشگاه آنلاین شما.
      </p>

      {settingsResult.status === "error" ? (
        <Alert variant="danger">{settingsResult.message}</Alert>
      ) : (
        <StorefrontSettingsForm
          tenantId={tenantId}
          subdomain={
            tenantResult.status === "success"
              ? (tenantResult.data.tenant.subdomain ?? null)
              : null
          }
          initial={settingsResult.data}
          storefrontBaseDomain={
            routing.status === "success"
              ? routing.data.storefront_base_domain
              : undefined
          }
        />
      )}
      {settingsResult.status === "success" &&
        templates.status === "success" && (
          <div className="mt-6">
            <TemplateManager
              tenantId={tenantId}
              activeKey={settingsResult.data.template_key}
              initial={templates.data}
              initialMedia={media.status === "success" ? media.data : []}
            />
          </div>
        )}
      {modules.status === "success" && (
        <div className="mt-6">
          <ModuleManager tenantId={tenantId} initial={modules.data} />
        </div>
      )}
      {pages.status === "success" && (
        <div className="mt-6">
          <PageManager
            tenantId={tenantId}
            initial={pages.data}
            initialMedia={media.status === "success" ? media.data : []}
          />
        </div>
      )}
      <div className="mt-6">
        <BundleManager tenantId={tenantId} />
      </div>
      {shop.status === "success" && (
        <div className="mt-6">
          <CommerceSettings
            tenantId={tenantId}
            initial={shop.data}
            warehouses={
              wh.status === "success"
                ? wh.data.map((w) => ({ id: w.id, title: w.name }))
                : []
            }
            priceLists={
              pls.status === "success"
                ? pls.data
                    .filter((p) => p.is_active)
                    .map((p) => ({ id: p.id, title: p.title }))
                : []
            }
            bankAccounts={accounts
              .filter((a) => a.kind === "bank")
              .map((a) => ({ id: a.id, title: a.title }))}
            cashAccounts={accounts.map((a) => ({ id: a.id, title: a.title }))}
          />
        </div>
      )}
      {domains.status === "success" && routing.status === "success" && (
        <div className="mt-6">
          <DomainSettings
            tenantId={tenantId}
            initial={domains.data}
            routing={routing.data}
          />
        </div>
      )}
      {connectorKeys.status === "success" && (
        <div className="mt-6">
          <ConnectorSettings tenantId={tenantId} initial={connectorKeys.data} />
        </div>
      )}
      {webhooks.status === "success" && (
        <div className="mt-6">
          <WebhookSettings tenantId={tenantId} initial={webhooks.data} />
        </div>
      )}
    </TenantModulePageContainer>
  );
}
