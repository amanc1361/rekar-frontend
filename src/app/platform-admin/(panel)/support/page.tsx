import { Alert } from '@/components/ui';
import { adminListSupportTicketsAction } from '@/features/ticketing/actions';
import { TicketsListClient } from '@/features/ticketing/components/TicketsListClient';
import { viewToQuery } from '@/features/ticketing/helpers';

type Props = {
  searchParams: Promise<{ view?: string; search?: string; priority?: string; page?: string }>;
};

export const metadata = { title: 'پشتیبانی شرکت‌ها' };

/**
 * صف تیکت‌هایی که شرکت‌ها برای پشتیبانی خودِ سامانه ثبت کرده‌اند
 * (scope=platform). تیکت‌های داخلی شرکت‌ها اینجا دیده نمی‌شوند.
 */
export default async function AdminSupportQueuePage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const r = await adminListSupportTicketsAction({
    ...viewToQuery(sp.view),
    search: sp.search || undefined,
    priority: sp.priority || undefined,
    page,
    per_page: 25,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">پشتیبانی شرکت‌ها</h1>
        <p className="mt-1 text-sm text-[var(--text-tertiary)]">
          تیکت‌هایی که شرکت‌ها برای پشتیبانی ریکار ثبت کرده‌اند. تیکت‌های داخلی شرکت‌ها اینجا نمی‌آیند.
        </p>
      </div>
      {r.status === 'error' ? (
        <Alert variant="danger">{r.message}</Alert>
      ) : (
        <TicketsListClient
          tickets={r.data.data}
          meta={r.data.meta}
          detailBase="/platform-admin/support"
          showTenant
        />
      )}
    </div>
  );
}
