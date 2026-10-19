import Link from 'next/link';
import { ChevronLeft, FileSpreadsheet, FolderTree, Warehouse } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';

export const metadata = { title: 'تعاریف اولیه‌ی انبار' };

type Props = { params: Promise<{ tenantId: string }> };

/** تعاریف اولیه‌ی انبار: انبارها، دسته‌بندی کالا، بارگذاری از اکسل */
export default async function InventorySetupPage({ params }: Props) {
  const { tenantId } = await params;
  const base = `/tenants/${tenantId}/inventory`;
  const items = [
    { href: `${base}/warehouses`, title: 'انبارها', description: 'کد، نام، انباردار، تلفن و انبار پیش‌فرض', icon: Warehouse },
    { href: `${base}/categories`, title: 'دسته‌بندی کالا', description: 'دسته‌ها و زیردسته‌های کالا', icon: FolderTree },
    { href: `${base}/import`, title: 'بارگذاری از اکسل', description: 'کالا، موجودی اول دوره، رسید و حواله', icon: FileSpreadsheet },
  ];
  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">تعاریف اولیه</h1>
      </div>
      <div className="max-w-2xl overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))] divide-y divide-[var(--border-primary)]">
        {items.map((it) => (
          <Link key={it.href} href={it.href} className="group flex items-center gap-4 px-5 py-4 hover:bg-[var(--bg-secondary)]/60">
            <it.icon size={20} className="shrink-0 text-[var(--text-tertiary)] group-hover:text-[var(--color-brand-600)]" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-[var(--text-primary)]">{it.title}</div>
              <div className="text-xs text-[var(--text-tertiary)]">{it.description}</div>
            </div>
            <ChevronLeft size={16} className="shrink-0 text-[var(--text-tertiary)]" />
          </Link>
        ))}
      </div>
    </TenantModulePageContainer>
  );
}
