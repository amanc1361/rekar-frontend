import { unpaidRenewalsAction } from '@/features/platform-admin/actions';
import { UnpaidRenewalsTable } from '@/features/platform-admin/components/UnpaidRenewalsTable';

export const metadata = { title: 'تمدیدهای وصول‌نشده' };

export default async function UnpaidRenewalsPage() {
  const result = await unpaidRenewalsAction();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">تمدیدهای وصول‌نشده</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          اشتراک‌هایی که خودکار تمدید شده‌اند تا سرویس مشتری قطع نشود، ولی هنوز
          پرداختی برایشان ثبت نشده. اینجا مشخص است از چه کسی باید پیگیری کنید.
        </p>
      </div>

      {result.status === 'error' ? (
        <div className="rounded-lg bg-[var(--danger)]/10 p-4 text-sm text-[var(--danger)]">
          {result.message}
        </div>
      ) : (
        <UnpaidRenewalsTable
          items={result.data.items}
          total={result.data.total}
        />
      )}
    </div>
  );
}
