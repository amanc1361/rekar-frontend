import Link from 'next/link';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Button, Badge } from '@/components/ui';
import { Settings, ExternalLink, RefreshCw, FileSpreadsheet } from 'lucide-react';
import { listSubmissionsAction, getMoadianConfigAction } from '@/features/moadian/actions';
import { moadianStatusLabel, moadianStatusColor } from '@/features/moadian/helpers';
import { requirePermission } from '@/features/rbac/server/guard';
import { formatIsoJalali, formatIsoDateTimeJalali } from '@/lib/utils/jalali';

type Params = { tenantId: string };

export default async function MoadianHubPage({ params }: { params: Promise<Params> }) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'moadian:submit:read', `/tenants/${tenantId}/sales`);
  const [configResult, listResult] = await Promise.all([
    getMoadianConfigAction(tenantId),
    listSubmissionsAction(tenantId, { per_page: 50 }),
  ]);

  const config = configResult.status === 'success' ? configResult.data : null;
  const submissions = listResult.status === 'success' ? listResult.data.data : [];
  const total = listResult.status === 'success' ? listResult.data.total : 0;

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-2xl font-bold">سامانه مؤدیان</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            تاریخچه ارسال صورتحساب‌ها به سازمان امور مالیاتی
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/sales/moadian/settings`}>
          <Button variant="outline" iconStart={<Settings size={14} />}>تنظیمات</Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href={`/tenants/${tenantId}/sales/moadian/seasonal-report`}>
          <Button variant="outline" iconStart={<FileSpreadsheet size={14} />}>
            گزارش فصلی خرید و فروش
          </Button>
        </Link>
      </div>

      {config && !config.is_active && (
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">سرویس مؤدیان فعال نیست</p>
                <p className="text-sm text-[var(--text-muted)] mt-1">
                  برای ارسال صورتحساب‌ها به سامانه، ابتدا تنظیمات را وارد کرده و سرویس را فعال کنید.
                </p>
              </div>
              <Link href={`/tenants/${tenantId}/sales/moadian/settings`}>
                <Button>پیکربندی سرویس</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <div className="px-5 py-3 border-b border-[var(--border-primary)] flex items-center justify-between">
            <h2 className="font-semibold">آخرین ارسال‌ها ({total})</h2>
          </div>
          {submissions.length === 0 ? (
            <div className="p-12 text-center text-[var(--text-muted)]">
              <p>هیچ صورتحسابی هنوز به سامانه ارسال نشده است.</p>
              <p className="text-xs mt-2">
                از صفحه جزئیات هر صورتحساب فروش می‌توانید آن را به سامانه ارسال کنید.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-[var(--text-muted)] border-b border-[var(--border-primary)]">
                    <th className="text-right py-3 px-4">INO</th>
                    <th className="text-right py-3 px-4">صورتحساب فروش</th>
                    <th className="text-right py-3 px-4">وضعیت</th>
                    <th className="text-right py-3 px-4">شماره مرجع</th>
                    <th className="text-right py-3 px-4">IRTAXID</th>
                    <th className="text-right py-3 px-4">زمان ارسال</th>
                    <th className="py-3 px-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => (
                    <tr key={s.id} className="border-b border-[var(--border-secondary)] hover:bg-[var(--bg-secondary)]">
                      <td className="py-2 px-4 font-mono text-xs" dir="ltr">{s.ino}</td>
                      <td className="py-2 px-4">
                        <Link
                          href={`/tenants/${tenantId}/sales/documents/${s.sales_document_id}`}
                          className="text-[var(--brand-primary)] hover:underline flex items-center gap-1"
                        >
                          <ExternalLink size={12} /> مشاهده
                        </Link>
                      </td>
                      <td className="py-2 px-4">
                        <Badge variant={moadianStatusColor(s.status)} size="sm">
                          {moadianStatusLabel(s.status)}
                        </Badge>
                      </td>
                      <td className="py-2 px-4 font-mono text-xs" dir="ltr">
                        {s.reference_number || '—'}
                      </td>
                      <td className="py-2 px-4 font-mono text-xs" dir="ltr">
                        {s.irtaxid || '—'}
                      </td>
                      <td className="py-2 px-4 text-xs">
                        {s.submitted_at ? formatIsoDateTimeJalali(s.submitted_at) : '—'}
                      </td>
                      <td className="py-2 px-4">
                        <Link href={`/tenants/${tenantId}/sales/moadian/${s.id}`}>
                          <Button variant="ghost" size="sm">جزئیات</Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
    </TenantModulePageContainer>
  );
}
