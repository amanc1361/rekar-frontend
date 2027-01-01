import { Card, CardContent, Alert } from '@/components/ui';
import { RouteBreadcrumbs, TenantManagementPageContainer } from '@/components/layout';
import { listBackupsAction, getScheduleAction } from '@/features/backup/actions';
import { BackupListClient } from './BackupListClient';
import { ScheduleForm } from './ScheduleForm';
import { CreateBackupButton } from './CreateBackupButton';

type P = { params: Promise<{ tenantId: string }> };

export default async function BackupPage({ params }: P) {
  const { tenantId } = await params;
  const [listResult, scheduleResult] = await Promise.all([
    listBackupsAction(tenantId, 1, 20),
    getScheduleAction(tenantId),
  ]);

  return (
    <TenantManagementPageContainer>
      <div className="max-w-5xl mx-auto space-y-6">
        <RouteBreadcrumbs tenantId={tenantId} />

        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold">پشتیبان‌گیری و بازیابی</h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              نسخه‌های پشتیبان داخل برنامه و بازیابی آن‌ها به یک شرکت جدید
            </p>
          </div>
          <CreateBackupButton tenantId={tenantId} />
        </div>

        <Alert variant="warning" title="این پشتیبان‌گیری فعلاً کامل و قابل اتکا نیست">
          نسخه‌ای که اینجا ساخته می‌شود همه‌ی داده‌های شرکت را ندارد؛ بخشی از
          اطلاعات — از جمله ردیف‌های اسناد حسابداری و داده‌ی بسیاری از
          ماژول‌ها — در آن نیست و بازیابی‌اش هم ممکن است ناقص باشد.
          زمان‌بندی خودکار پایین صفحه هم فعلاً اجرا نمی‌شود. برای بازیابی
          اطلاعات در روز حادثه به این نسخه‌ها تکیه نکنید و تا اطلاع بعدی،
          این قابلیت را نسخه‌ی پشتیبان واقعی شرکت حساب نکنید.
        </Alert>

        {listResult.status === 'error' ? (
          <Alert variant="danger">{listResult.message}</Alert>
        ) : (
          <BackupListClient tenantId={tenantId} initialData={listResult.data} />
        )}

        <Card>
          <CardContent className="p-6">
            <h2 className="font-semibold mb-4">زمان‌بندی خودکار (فعلاً اجرا نمی‌شود)</h2>
            <ScheduleForm
              tenantId={tenantId}
              initial={scheduleResult.status === 'success' ? scheduleResult.data : null}
            />
          </CardContent>
        </Card>
      </div>
    </TenantManagementPageContainer>
  );
}
