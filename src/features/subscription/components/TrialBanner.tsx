import Link from 'next/link';
import { AlertCircle, Crown } from 'lucide-react';
import type { Subscription } from '@/types/api';

type Props = {
  tenantId: string;
  subscription: Subscription;
};

export function TrialBanner({ tenantId, subscription }: Props) {
  // اگر active است و بیش از ۷ روز مونده، چیزی نشون نده
  if (subscription.is_active && subscription.days_remaining > 7) return null;
  if (subscription.is_active && subscription.status === 'active' && subscription.days_remaining > 3) return null;

  const isExpired = !subscription.is_active;
  const isTrial = subscription.status === 'trial';

  return (
    <div className={`px-4 py-2.5 text-sm flex items-center justify-between gap-3 ${
      isExpired
        ? 'bg-[var(--danger)] text-white'
        : isTrial
          ? 'bg-amber-500 text-white'
          : 'bg-blue-500 text-white'
    }`}>
      <div className="flex items-center gap-2">
        {isExpired ? <AlertCircle size={16} /> : <Crown size={16} />}
        <span>
          {isExpired
            ? 'اشتراک شما منقضی شده است. برای ادامه استفاده، اشتراک جدید خریداری کنید.'
            : isTrial
              ? `${subscription.days_remaining} روز از دوره آزمایشی ۱۴ روزه باقی مانده است.`
              : `${subscription.days_remaining} روز تا پایان اشتراک باقی مانده — به‌موقع تمدید کنید.`
          }
        </span>
      </div>
      <Link
        href={`/tenants/${tenantId}/subscription`}
        className="bg-white text-[var(--text-primary)] px-3 py-1 rounded text-xs font-semibold hover:opacity-90 flex-shrink-0"
      >
        مشاهده پلن‌ها
      </Link>
    </div>
  );
}
