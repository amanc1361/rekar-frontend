import Link from 'next/link';
import { Lock, Crown } from 'lucide-react';
import { Button, Card, CardContent } from '@/components/ui';
import type { Subscription } from '@/types/api';
import { subscriptionStatusLabel } from '@/features/subscription/helpers';

type Props = {
  tenantId: string;
  subscription: Subscription;
};

export function LockedScreen({ tenantId, subscription }: Props) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <Card className="max-w-lg w-full">
        <CardContent className="p-8 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-[var(--bg-secondary)] flex items-center justify-center">
            <Lock size={28} className="text-[var(--text-tertiary)]" />
          </div>
          <h1 className="text-xl font-bold">دسترسی محدود شده است</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            وضعیت اشتراک شما: <span className="font-semibold text-[var(--text-primary)]">
              {subscriptionStatusLabel(subscription.status)}
            </span>
          </p>
          <p className="text-sm">
            {subscription.status === 'trial'
              ? 'دوره آزمایشی ۱۴ روزه شما به پایان رسیده است.'
              : subscription.status === 'expired'
                ? 'اشتراک شما منقضی شده است.'
                : 'اشتراک شما لغو شده است.'}
            {' '}برای ادامه کار با سیستم، یکی از پلن‌های زیر را خریداری کنید.
          </p>
          <div className="pt-2">
            <Link href={`/tenants/${tenantId}/subscription`}>
              <Button iconStart={<Crown size={14} />}>مشاهده پلن‌ها و خرید</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
