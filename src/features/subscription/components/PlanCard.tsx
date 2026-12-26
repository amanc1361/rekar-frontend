'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Crown, Zap, Building2, ArrowLeft } from 'lucide-react';
import { Card, CardContent, Button, Badge, Alert } from '@/components/ui';
import { initiatePaymentAction } from '@/features/subscription/actions';
import { formatPriceTomanFromIRR } from '@/features/subscription/helpers';
import type { Plan } from '@/types/api';
import { TERMS_VERSION } from '@/constants/terms';
import { PurchaseAgreement } from './PurchaseAgreement';

type Props = {
  plan: Plan;
  tenantId: string;
  isCurrent: boolean;
};

const ICONS: Record<string, React.ReactNode> = {
  basic: <Zap size={20} className="text-blue-500" />,
  pro: <Crown size={20} className="text-purple-500" />,
  enterprise: <Building2 size={20} className="text-amber-500" />,
};

const FEATURE_LABELS: Record<string, string> = {
  treasury: 'ماژول خزانه‌داری',
  moadiyan: 'سامانه مؤدیان مالیاتی',
  advanced_reports: 'گزارش‌های پیشرفته',
  priority_support: 'پشتیبانی اختصاصی',
};

export function PlanCard({ plan, tenantId, isCurrent }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  function onBuy() {
    setError(null);
    startTransition(async () => {
      const r = await initiatePaymentAction(tenantId, { plan_id: plan.id }, acceptedTerms ? TERMS_VERSION : '');
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      // ریدایرکت به درگاه زرین‌پال
      window.location.href = r.data.redirect_url;
    });
  }

  // ساخت لیست ویژگی‌ها از limits
  const features: string[] = [];
  const max = plan.limits.max_users;
  if (typeof max === 'number') {
    features.push(max === -1 ? 'کاربر بدون محدودیت' : `حداکثر ${max} کاربر`);
  }
  const maxInv = plan.limits.max_invoices_per_month;
  if (typeof maxInv === 'number') {
    features.push(maxInv === -1 ? 'فاکتور بدون محدودیت' : `حداکثر ${maxInv} فاکتور در ماه`);
  }
  for (const [k, v] of Object.entries(plan.limits)) {
    if (k === 'max_users' || k === 'max_invoices_per_month') continue;
    if (v === true && FEATURE_LABELS[k]) features.push(FEATURE_LABELS[k]);
  }

  const isPopular = plan.code === 'pro';

  return (
    <Card className={`relative ${isPopular ? 'ring-2 ring-[var(--color-brand-500)]' : ''}`}>
      {isPopular && (
        <div className="absolute -top-3 right-4">
          <Badge variant="info" size="sm">پیشنهادی</Badge>
        </div>
      )}
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          {ICONS[plan.code] || <Crown size={20} />}
          <h3 className="text-lg font-bold">{plan.name}</h3>
        </div>

        {plan.description && (
          <p className="text-sm text-[var(--text-secondary)] min-h-[40px]">{plan.description}</p>
        )}

        <div className="pb-3 border-b border-[var(--border-secondary)]">
          <p className="text-2xl font-bold">{formatPriceTomanFromIRR(plan.price_irr)}</p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">
            برای {plan.duration_days} روز
          </p>
        </div>

        <ul className="space-y-2 text-sm">
          {features.map((f, i) => (
            <li key={i} className="flex items-center gap-2">
              <Check size={14} className="text-[var(--success)] flex-shrink-0" />
              <span>{f}</span>
            </li>
          ))}
        </ul>

        {error && <Alert variant="danger">{error}</Alert>}

        {!isCurrent && <PurchaseAgreement accepted={acceptedTerms} onChange={setAcceptedTerms} />}
        {isCurrent ? (
          <Button variant="outline" disabled className="w-full">
            پلن فعلی شما
          </Button>
        ) : (
          <Button
            variant={isPopular ? 'primary' : 'outline'}
            onClick={onBuy}
            disabled={!acceptedTerms}
            loading={pending}
            className="w-full"
            iconEnd={<ArrowLeft size={14} />}
          >
            خرید این پلن
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
