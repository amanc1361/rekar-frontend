import Link from 'next/link';
import { SubscriptionWorkspace } from '@/features/platform-admin/components/SubscriptionWorkspace';
import { ArrowRight, Building2, User, Package, FileText, Users as UsersIcon } from 'lucide-react';
import { getAdminTenantDetailAction } from '@/features/platform-admin/actions';
import { Alert } from '@/components/ui';
import { toFa } from '@/lib/utils';
import { PurgeManager } from '@/features/platform-admin/components/PurgeManager';
import { TenantAdminPanel } from '@/features/platform-admin/crm/TenantAdminPanel';
import { TenantOwnershipManager } from '@/features/platform-admin/components/TenantOwnershipManager';

export const metadata = { title: 'جزئیات شرکت' };

type Props = {
  params: Promise<{ tenantId: string }>;
};

const SUB_STATUS_LABELS: Record<string, string> = {
  active: 'فعال', trial: 'آزمایشی', expired: 'منقضی', cancelled: 'لغوشده',
};

export default async function AdminTenantDetailPage({ params }: Props) {
  const { tenantId } = await params;
  const r = await getAdminTenantDetailAction(tenantId);

  if (r.status === 'error') {
    return <Alert variant="danger">{r.message}</Alert>;
  }
  const t = r.data;

  const usage = [
    { label: 'فاکتورها', value: toFa(t.invoice_count), icon: FileText },
    { label: 'محصولات', value: toFa(t.product_count), icon: Package },
    { label: 'مشتریان', value: toFa(t.customer_count), icon: UsersIcon },
    { label: 'کاربران', value: toFa(t.user_count), icon: User },
  ];

  const info: [string, string][] = [
    ['نام شرکت', t.name],
    ['نام حقوقی', t.legal_name || '—'],
    ['شناسه ملی', t.national_id || '—'],
    ['شناسه مالیاتی', t.tax_id || '—'],
    ['ساب‌دامین', t.subdomain || '—'],
    ['پلن فعلی', t.plan_name],
    ['وضعیت اشتراک', SUB_STATUS_LABELS[t.sub_status] ?? t.sub_status],
    ['مالک', t.owner_name],
    ['تلفن مالک', t.owner_phone || '—'],
    ['ایمیل مالک', t.owner_email || '—'],
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/platform-admin/tenants"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
        >
          <ArrowRight size={16} />
        </Link>
        <div className="flex items-center gap-2">
          <Building2 size={22} className="text-[var(--color-brand-500)]" />
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{t.name}</h1>
          <span className={t.is_active
            ? 'text-xs rounded-full px-2 py-0.5 bg-[color-mix(in_oklch,var(--brand-success)_14%,transparent)] text-[var(--brand-success)]'
            : 'text-xs rounded-full px-2 py-0.5 bg-[color-mix(in_oklch,var(--brand-danger)_14%,transparent)] text-[var(--brand-danger)]'}>
            {t.is_active ? 'فعال' : 'معلق'}
          </span>
        </div>
      </div>

      {/* آمار استفاده */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {usage.map((u) => {
          const Icon = u.icon;
          return (
            <div key={u.label} className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
              <Icon size={20} className="text-[var(--color-brand-500)]" />
              <div className="mt-3 text-2xl font-bold text-[var(--text-primary)] tabular-nums">{u.value}</div>
              <div className="text-xs text-[var(--text-tertiary)] mt-1">{u.label}</div>
            </div>
          );
        })}
      </div>

      {/* اطلاعات شرکت */}
      <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-4">اطلاعات شرکت</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
          {info.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between border-b border-[var(--border-primary)] pb-2">
              <dt className="text-sm text-[var(--text-tertiary)]">{k}</dt>
              <dd className="text-sm font-medium text-[var(--text-primary)]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <TenantOwnershipManager key={t.owner_id} tenantId={t.id} tenantName={t.name} ownerId={t.owner_id} ownerName={t.owner_name} />

      {/* اعطای ماژول — وقتی مشتری تماس می‌گیرد و واریز می‌کند */}
      <div id="modules" className="scroll-mt-4" />
      <SubscriptionWorkspace tenantId={t.id} />

      {/* دسترسی‌های موردی (روشن/خاموش کردن زیرمجموعه‌ها) */}
      <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-2">دسترسی‌های موردی</h2>
        <p className="text-sm text-[var(--text-tertiary)] mb-3">
          روشن یا خاموش کردن تک‌تک زیرمجموعه‌ها، خارج از اشتراک خریداری‌شده
        </p>
        <Link
          href={`/platform-admin/subscriptions/${t.id}/access`}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-brand-500)] hover:underline"
        >
          مدیریت دسترسی‌ها ←
        </Link>
      </div>

      {/* منطقه‌ی خطر — حذف دائم داده‌ها */}
      <PurgeManager tenantId={t.id} tenantName={t.name} />
      <TenantAdminPanel tenantId={tenantId} tenantName={t.name} />
    </div>
  );
}
