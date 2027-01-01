import type { Metadata } from 'next';
import Link from 'next/link';
import { HardDrive, MessageSquare } from 'lucide-react';
import { getTenantAction } from '@/features/tenant/actions';
import { RouteBreadcrumbs, TenantManagementPageContainer } from '@/components/layout';
import { Card, CardContent, Alert, Button } from '@/components/ui';
import { SettingsClient } from './SettingsClient';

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

  const { tenant, settings, is_owner } = result.data;

  return (
    <TenantManagementPageContainer>
      <div className="max-w-3xl space-y-6">
        <RouteBreadcrumbs tenantId={tenantId} />

        <div>
          <h1 className="text-2xl font-bold">تنظیمات شرکت</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            اطلاعات شرکت، لوگو و پیکربندی‌های حسابداری
          </p>
        </div>

        <SettingsClient
          tenantId={tenantId}
          tenant={tenant}
          settings={settings}
          isOwner={is_owner}
        />

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <MessageSquare size={20} className="text-[var(--text-muted)] mt-0.5" />
                <div>
                  <h3 className="font-semibold">پیامک و ایمیل</h3>
                  <p className="text-sm text-[var(--text-muted)] mt-1">
                    سرویس پیامک و ایمیل شرکت برای ارسال به طرف حساب‌ها
                  </p>
                </div>
              </div>
              <Link href={`/tenants/${tenantId}/settings/messaging`}>
                <Button variant="outline">تنظیمات ارسال</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <HardDrive size={20} className="text-[var(--text-muted)] mt-0.5" />
                <div>
                  <h3 className="font-semibold">پشتیبان‌گیری و بازیابی</h3>
                  <p className="text-sm text-[var(--text-muted)] mt-1">
                    نسخه‌های پشتیبان داخل برنامه فعلاً ناقص و غیرقابل اتکا
                    هستند؛ پیش از استفاده، هشدار صفحه‌ی مدیریت پشتیبان‌ها را
                    بخوانید.
                  </p>
                </div>
              </div>
              <Link href={`/tenants/${tenantId}/settings/backup`}>
                <Button variant="outline">مدیریت پشتیبان‌ها</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </TenantManagementPageContainer>
  );
}
