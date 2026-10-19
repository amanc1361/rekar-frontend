import { RouteBreadcrumbs, TenantManagementPageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getMessagingAction } from '@/features/tenant/messaging/actions';
import { MessagingSettingsForm } from '@/features/tenant/messaging/MessagingSettingsForm';

export const metadata = { title: 'پیامک و ایمیل' };

export default async function MessagingSettingsPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const r = await getMessagingAction(tenantId);
  return (
    <TenantManagementPageContainer>
      <div className="max-w-3xl space-y-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <div>
          <h1 className="text-2xl font-bold">پیامک و ایمیل</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">ارسال به طرف حساب‌ها با سرویس پیامک و ایمیل خود شرکت.</p>
        </div>
        {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : <MessagingSettingsForm tenantId={tenantId} initial={r.data} />}
      </div>
    </TenantManagementPageContainer>
  );
}
