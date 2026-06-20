import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import {
  listActivityLogsAction,
  listActivityUsersAction,
} from '@/features/activity/actions';
import { ActivityLogClient } from '@/features/activity/components/ActivityLogClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'گزارش فعالیت کاربران' };

export default async function ActivityLogPage({ params }: Props) {
  const { tenantId } = await params;

  const [logsR, usersR] = await Promise.all([
    listActivityLogsAction(tenantId, {}),
    listActivityUsersAction(tenantId),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        گزارش فعالیت کاربران
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        مشاهده‌ی همه‌ی کارهایی که کاربران روی اسناد و بخش‌های مختلف سیستم انجام داده‌اند —
        ایجاد، ویرایش، حذف، تأیید و ابطال. این گزارش فقط برای مالک شرکت در دسترس است.
      </p>

      {logsR.status === 'error' ? (
        <Alert variant="danger">{logsR.message}</Alert>
      ) : (
        <ActivityLogClient
          tenantId={tenantId}
          initial={logsR.data}
          users={usersR.status === 'success' ? usersR.data : []}
        />
      )}
    </TenantModulePageContainer>
  );
}
