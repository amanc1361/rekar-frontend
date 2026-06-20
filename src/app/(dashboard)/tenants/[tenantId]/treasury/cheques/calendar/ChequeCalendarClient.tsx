'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Calendar, ArrowRight, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { Cheque } from '@/features/accounting/api';
import { StatusBadge } from '../ChequesListClient';

type Props = {
  tenantId: string;
  cheques: Cheque[];
  fromDate: string;
  toDate: string;
};

export function ChequeCalendarClient({ tenantId, cheques, fromDate, toDate }: Props) {
  // گروه‌بندی بر اساس تاریخ سررسید
  const groupedByDate = useMemo(() => {
    const map = new Map<string, Cheque[]>();
    cheques.forEach((c) => {
      const arr = map.get(c.due_date) || [];
      arr.push(c);
      map.set(c.due_date, arr);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [cheques]);

  // محاسبه مجموع
  const totals = useMemo(() => {
    let receivedAmount = 0;
    let issuedAmount = 0;
    cheques.forEach((c) => {
      const amt = parseFloat(c.amount) || 0;
      if (c.direction === 'received') receivedAmount += amt;
      else issuedAmount += amt;
    });
    return {
      receivedCount: cheques.filter((c) => c.direction === 'received').length,
      issuedCount: cheques.filter((c) => c.direction === 'issued').length,
      receivedAmount, issuedAmount,
      net: receivedAmount - issuedAmount,
    };
  }, [cheques]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4 mt-1">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            تقویم سررسید چک
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1" dir="ltr">
            <span className="tabular-nums">{formatIsoJalali(fromDate)}</span>
            {' — '}
            <span className="tabular-nums">{formatIsoJalali(toDate)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton filename="cheque-calendar" />
          <Link href={`/tenants/${tenantId}/treasury/cheques`}>
            <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
          </Link>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="p-1.5 rounded-md bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]">
                <ArrowDownLeft size={14} />
              </div>
              <div className="text-xs text-[var(--text-tertiary)]">دریافتی</div>
            </div>
            <div className="font-bold tabular-nums">{formatNumber(totals.receivedAmount)}</div>
            <div className="text-xs text-[var(--text-tertiary)] mt-0.5">{toFa(totals.receivedCount)} فقره</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="p-1.5 rounded-md bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]">
                <ArrowUpRight size={14} />
              </div>
              <div className="text-xs text-[var(--text-tertiary)]">پرداختی</div>
            </div>
            <div className="font-bold tabular-nums">{formatNumber(totals.issuedAmount)}</div>
            <div className="text-xs text-[var(--text-tertiary)] mt-0.5">{toFa(totals.issuedCount)} فقره</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="text-xs text-[var(--text-tertiary)] mb-1">جریان نقد خالص پیش‌بینی</div>
            <div className={`font-bold tabular-nums text-lg ${
              totals.net >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
            }`}>
              {totals.net >= 0 ? '+' : ''}{formatNumber(totals.net)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Calendar timeline */}
      {groupedByDate.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Calendar size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
            <h3 className="font-semibold mb-1">چکی در این بازه نیست</h3>
            <p className="text-sm text-[var(--text-secondary)]">
              همه چک‌های فعال در محدوده انتخابی نمایش داده می‌شوند
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {groupedByDate.map(([date, dayCheques]) => (
            <DayGroup
              key={date}
              tenantId={tenantId}
              date={date}
              cheques={dayCheques}
              isPast={date < today}
              isToday={date === today}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DayGroup({
  tenantId, date, cheques, isPast, isToday,
}: {
  tenantId: string;
  date: string;
  cheques: Cheque[];
  isPast: boolean;
  isToday: boolean;
}) {
  const dayTotal = cheques.reduce((sum, c) => {
    const amt = parseFloat(c.amount) || 0;
    return c.direction === 'received' ? sum + amt : sum - amt;
  }, 0);

  return (
    <Card>
      <CardContent className="p-0">
        <div className={`px-4 py-2.5 border-b border-[var(--border-primary)] flex items-center justify-between flex-wrap gap-2 ${
          isPast ? 'bg-[var(--danger-bg,#fee2e2)]/20' :
          isToday ? 'bg-[var(--info-bg,#dbeafe)]/30' :
          'bg-[var(--bg-secondary)]/40'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-md flex flex-col items-center justify-center shrink-0 ${
              isPast ? 'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]' :
              isToday ? 'bg-[var(--info-bg,#dbeafe)] text-[var(--info,#1e40af)]' :
              'bg-[var(--bg-primary)] text-[var(--text-primary)]'
            }`}>
              <Calendar size={14} />
            </div>
            <div>
              <div className="font-semibold text-sm tabular-nums" dir="ltr">
                {formatIsoJalali(date)}
              </div>
              <div className="text-xs text-[var(--text-tertiary)]">
                {isPast && '⚠ معوق'}
                {isToday && '🔔 امروز'}
                {!isPast && !isToday && `${toFa(cheques.length)} چک`}
              </div>
            </div>
          </div>
          <div className={`text-sm font-bold tabular-nums ${
            dayTotal >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
          }`}>
            {dayTotal >= 0 ? '+' : ''}{formatNumber(dayTotal)}
          </div>
        </div>

        <div className="divide-y divide-[var(--border-primary)]">
          {cheques.map((c) => (
            <CalendarChequeRow key={c.id} tenantId={tenantId} cheque={c} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function CalendarChequeRow({ tenantId, cheque }: { tenantId: string; cheque: Cheque }) {
  const isReceived = cheque.direction === 'received';
  return (
    <Link
      href={`/tenants/${tenantId}/treasury/cheques/${cheque.id}`}
      className="block p-3 hover:bg-[var(--bg-secondary)]/30 transition-colors"
    >
      <div className="flex items-center gap-3">
        <div className={`p-1.5 rounded-md shrink-0 ${
          isReceived
            ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]'
            : 'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]'
        }`}>
          {isReceived ? <ArrowDownLeft size={13} /> : <ArrowUpRight size={13} />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono tabular-nums text-sm">{toFa(cheque.cheque_number)}</span>
            <span className="text-xs text-[var(--text-tertiary)]">{cheque.bank_name}</span>
            <StatusBadge status={cheque.status} />
          </div>
          <div className="text-sm text-[var(--text-secondary)] mt-0.5">
            {cheque.counterparty_name}
          </div>
        </div>
        <div className="text-end shrink-0">
          <div className={`font-bold tabular-nums text-sm ${
            isReceived ? 'text-[var(--success)]' : 'text-[var(--danger)]'
          }`}>
            {isReceived ? '+' : '-'}{formatNumber(cheque.amount)}
          </div>
        </div>
      </div>
    </Link>
  );
}
