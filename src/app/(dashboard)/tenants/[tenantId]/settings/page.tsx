import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getTenantAction } from '@/features/tenant/actions';
import { TenantManagementPageContainer } from '@/components/layout';
import { Card, CardContent, CardHeader, CardTitle, Alert } from '@/components/ui';

export const metadata: Metadata = { title: 'تنظیمات شرکت' };

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function SettingsPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await getTenantAction(tenantId);

  if (result.status === 'error') {
    return (
      <TenantManagementPageContainer>
        <Alert variant="danger">{result.message}</Alert>
      </TenantManagementPageContainer>
    );
  }

  const { tenant, settings } = result.data;

  return (
    <TenantManagementPageContainer>
      <div className="max-w-2xl space-y-6">
      <nav className="flex items-center gap-1 text-sm text-[var(--text-tertiary)]">
        <Link href="/tenants" className="hover:text-[var(--text-primary)]">شرکت‌ها</Link>
        <ChevronRight size={14} className="rotate-180" />
        <Link href={`/tenants/${tenantId}`} className="hover:text-[var(--text-primary)]">
          {tenant.name}
        </Link>
        <ChevronRight size={14} className="rotate-180" />
        <span className="text-[var(--text-primary)]">تنظیمات</span>
      </nav>

      <Card>
        <CardHeader><CardTitle>تنظیمات شرکت</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <SettingRow label="نام شرکت" value={tenant.name} />
          <SettingRow label="نام رسمی" value={tenant.legal_name ?? '—'} />
          <SettingRow label="شناسه ملی" value={tenant.national_id ?? '—'} />
          <SettingRow label="شناسه مالیاتی" value={tenant.tax_id ?? '—'} />
          <SettingRow label="ارز پایه" value={settings.base_currency_code} />
          <SettingRow label="زبان" value={settings.language === 'fa' ? 'فارسی' : 'English'} />
          <SettingRow label="تقویم" value={settings.date_format === 'jalali' ? 'شمسی' : 'میلادی'} />
        </CardContent>
      </Card>

      <Alert variant="info">
        ویرایش تنظیمات در نسخه‌ی بعدی اضافه می‌شود.
      </Alert>
      </div>
    </TenantManagementPageContainer>
  );
}

function SettingRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-[var(--border-primary)] last:border-0 pb-3 last:pb-0">
      <span className="text-sm text-[var(--text-tertiary)]">{label}</span>
      <span className="text-sm text-[var(--text-primary)] font-medium">{value}</span>
    </div>
  );
}
