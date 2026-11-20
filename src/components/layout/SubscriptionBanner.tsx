import Link from 'next/link';
import { AlertTriangle, Clock } from 'lucide-react';
import { moduleStatusAction } from '@/features/subscription/actions';
import { toFa } from '@/lib/utils';
import { loadPermissions } from '@/features/rbac/server/guard';
import { canBuySubscription } from '@/features/rbac/lib/modulePerms';

/**
 * SubscriptionBanner — هشدار نزدیک‌شدن انقضای اشتراک.
 *
 * بدون این، کاربر یک روز صبح با سیستم قفل روبه‌رو می‌شود بدون اینکه
 * هشداری گرفته باشد. نوار فقط در ۱۴ روز آخر ظاهر می‌شود تا در حالت
 * عادی فضای صفحه را نگیرد.
 */
export async function SubscriptionBanner({ tenantId }: { tenantId: string }) {
  const [result, perms] = await Promise.all([moduleStatusAction(tenantId), loadPermissions(tenantId)]);
  // خرید/تمدید فقط برای مالک و مدیرِ دارای مجوز خرید؛ بقیه فقط اطلاع می‌گیرند
  const canBuy = canBuySubscription({ permissions: perms.permissions, isOwner: perms.isOwner });
  if (result.status !== 'success') return null;

  const { active_modules: activeModules, days_left: daysLeft, is_trial: isTrial, expires_at: nearest, subscription_ends_at: end } = result.data;
  const inactive = activeModules === 0;
  let message = 'شرکت در حال حاضر اشتراک فعالی ندارد.';
  if (!inactive) {
    if (daysLeft == null || daysLeft > 14) return null;
    const subject = nearest === end ? (isTrial ? 'دوره‌ی آزمایشی شرکت' : 'اشتراک شرکت') : 'اعتبار برخی ماژول‌های شرکت';
    message = daysLeft <= 0
      ? `${subject} تا کمتر از یک روز دیگر به پایان می‌رسد.`
      : `${toFa(daysLeft)} روز تا پایان ${subject} باقی مانده است.`;
  }
  const urgent = inactive || (daysLeft != null && daysLeft <= 3);

  return (
    <div
      className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm"
      style={{
        background: urgent ? 'var(--danger-bg, #fef2f2)' : 'var(--warning-bg, #fff7ed)',
        borderBottom: '1px solid var(--border-primary)',
      }}
    >
      {urgent ? (
        <AlertTriangle size={16} className="shrink-0 text-[var(--danger)]" />
      ) : (
        <Clock size={16} className="shrink-0 text-[var(--warning)]" />
      )}

      <span
        className="min-w-0 flex-1"
        style={{ color: urgent ? 'var(--danger)' : 'var(--warning)' }}
      >
        {message}
      </span>

      {canBuy ? (
      <Link
        href={`/tenants/${tenantId}/subscription/modules`}
        className="shrink-0 rounded-lg px-3 py-1 text-xs font-medium text-white"
        style={{ background: urgent ? 'var(--danger)' : 'var(--warning)' }}
      >
        {inactive || isTrial ? 'خرید اشتراک' : 'تمدید'}
      </Link>
      ) : (
        <span className="shrink-0 text-xs text-[var(--text-secondary)]">تمدید با مالک یا مدیر شرکت است</span>
      )}
    </div>
  );
}
