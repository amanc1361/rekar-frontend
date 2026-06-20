'use client';

import { useState, useEffect } from 'react';
import { Loader2, TrendingUp, TrendingDown, CheckCircle2 } from 'lucide-react';
import { accountBalanceAction } from '@/features/accounting/actions/reports';
import { formatNumber } from '@/lib/utils';

type Props = {
  tenantId: string;
  accountId: string | null;
  fiscalYearId: string;
};

/**
 * CounterpartyBalance — مانده‌ی حساب طرف مقابل را نشان می‌دهد
 * مثلاً وقتی از یک مشتری دریافت می‌کنید، می‌بینید چقدر بدهکار است
 */
export function CounterpartyBalance({ tenantId, accountId, fiscalYearId }: Props) {
  const [loading, setLoading] = useState(false);
  const [balance, setBalance] = useState<{ net: number; nature: string } | null>(null);

  useEffect(() => {
    if (!accountId || !fiscalYearId) { setBalance(null); return; }
    let cancelled = false;
    setLoading(true);
    accountBalanceAction(tenantId, accountId, fiscalYearId).then((r) => {
      if (cancelled) return;
      if (r.status === 'success') {
        setBalance({ net: Math.abs(Number(r.data.net_balance)), nature: r.data.nature });
      } else {
        setBalance(null);
      }
      setLoading(false);
    }).catch(() => { if (!cancelled) { setBalance(null); setLoading(false); } });
    return () => { cancelled = true; };
  }, [tenantId, accountId, fiscalYearId]);

  if (!accountId) return null;

  if (loading) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-[var(--text-tertiary)] mt-1.5">
        <Loader2 size={12} className="animate-spin" /> در حال محاسبه‌ی مانده…
      </div>
    );
  }

  if (!balance) return null;

  if (balance.nature === 'zero' || balance.net === 0) {
    return (
      <div className="flex items-center gap-1.5 text-xs mt-1.5 text-[var(--success)]">
        <CheckCircle2 size={13} /> این حساب تسویه است (مانده صفر)
      </div>
    );
  }

  // بدهکار = طلب ما از این طرف (مثلاً مشتری به ما بدهکار است)
  // بستانکار = بدهی ما به این طرف (مثلاً ما به تأمین‌کننده بدهکاریم)
  const isDebit = balance.nature === 'debit';
  return (
    <div
      className="flex items-center gap-1.5 text-xs mt-1.5"
      style={{ color: isDebit ? 'var(--success)' : 'var(--danger)' }}
    >
      {isDebit ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
      <span>
        مانده: <span className="font-semibold tabular-nums">{formatNumber(balance.net)}</span> ریال{' '}
        {isDebit ? '(بدهکار — این طرف به شما بدهکار است)' : '(بستانکار — شما به این طرف بدهکارید)'}
      </span>
    </div>
  );
}
