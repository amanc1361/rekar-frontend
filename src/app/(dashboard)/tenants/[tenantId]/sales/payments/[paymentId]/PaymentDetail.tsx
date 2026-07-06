'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  XCircle, FileText, Receipt, Calendar, Hash, User,
} from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent,
} from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { voidPaymentAction } from '@/features/sales/actions';
import { PAYMENT_METHOD_LABELS } from '@/features/sales/helpers';
import type {
  SalesPayment, Customer, SalesDocument,
} from '@/types/api';

type Props = {
  tenantId: string;
  payment: SalesPayment;
  customer: Customer | null;
  salesDoc: SalesDocument | null;
};

export function PaymentDetail({ tenantId, payment, customer, salesDoc }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const isVoided = payment.status === 'voided';

  const handleVoid = async () => {
    const reason = prompt('دلیل ابطال (اختیاری):');
    if (reason === null) return;
    if (!await confirmAction('این دریافت لغو خواهد شد.\n• سند حسابداری معکوس ساخته می‌شود.\n• مانده فاکتور به‌روزرسانی می‌شود.\nادامه می‌دهید؟')) return;
    setError(null);
    startTransition(async () => {
      const result = await voidPaymentAction(tenantId, payment.id, reason);
      if (result.status === 'success') router.refresh();
      else setError(result.message ?? 'خطا');
    });
  };

  return (
    <div className="space-y-5 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            دریافت #{toFa(payment.payment_number)}
          </h1>
          <div className="mt-1">
            {isVoided ? <Badge variant="danger">لغوشده</Badge> : <Badge variant="success">ثبت شده</Badge>}
          </div>
        </div>
        {!isVoided && (
          <Button variant="ghost" iconStart={<XCircle size={14} />} onClick={handleVoid} disabled={pending}>
            ابطال دریافت
          </Button>
        )}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {!isVoided && payment.journal_entry_id && (
        <Alert variant="info">
          <div className="flex items-center justify-between gap-3 flex-wrap text-sm">
            <p>این دریافت ثبت شده و سند حسابداری متناظر <strong>به‌صورت خودکار</strong> ساخته شده است.</p>
            <Link href={`/tenants/${tenantId}/accounting/journal/${payment.journal_entry_id}`}
              className="font-medium text-[var(--text-primary)] hover:underline">
              <FileText size={12} className="inline me-1" /> مشاهده سند حسابداری
            </Link>
          </div>
        </Alert>
      )}

      {isVoided && payment.reversal_journal_entry_id && (
        <Alert variant="warning">
          <div className="flex items-center justify-between gap-3 flex-wrap text-sm">
            <p>این دریافت لغو شده — سند معکوس به‌صورت خودکار ثبت شده است.</p>
            <Link href={`/tenants/${tenantId}/accounting/journal/${payment.reversal_journal_entry_id}`}
              className="font-medium text-[var(--text-primary)] hover:underline">
              <FileText size={12} className="inline me-1" /> مشاهده سند معکوس
            </Link>
          </div>
        </Alert>
      )}

      {/* Main info */}
      <Card>
        <CardContent className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6">
            <div className="flex items-center gap-3">
              <Calendar size={14} className="text-[var(--text-tertiary)]" />
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">تاریخ دریافت</p>
                <p className="text-sm text-[var(--text-primary)] tabular-nums" dir="ltr">{formatIsoJalali(payment.payment_date)}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Hash size={14} className="text-[var(--text-tertiary)]" />
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">روش پرداخت</p>
                <p className="text-sm text-[var(--text-primary)]">{PAYMENT_METHOD_LABELS[payment.method]}</p>
              </div>
            </div>

            <div className="md:col-span-2 flex items-center gap-3">
              <Receipt size={14} className="text-[var(--text-tertiary)]" />
              <div className="flex-1">
                <p className="text-xs text-[var(--text-tertiary)]">مبلغ</p>
                <p className="text-2xl font-bold text-[var(--text-primary)] tabular-nums mt-1">{formatNumber(payment.amount)} <span className="text-sm font-normal text-[var(--text-tertiary)]">ریال</span></p>
              </div>
            </div>
          </div>

          {(payment.reference || payment.description) && (
            <div className="mt-5 pt-5 border-t border-[var(--border-primary)] grid grid-cols-1 md:grid-cols-2 gap-4">
              {payment.reference && (
                <div>
                  <p className="text-xs text-[var(--text-tertiary)]">شماره مرجع</p>
                  <p className="mt-1 text-sm text-[var(--text-primary)] tabular-nums" dir="ltr">{payment.reference}</p>
                </div>
              )}
              {payment.description && (
                <div>
                  <p className="text-xs text-[var(--text-tertiary)]">شرح</p>
                  <p className="mt-1 text-sm text-[var(--text-primary)]">{payment.description}</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Customer + linked invoice */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <User size={14} className="text-[var(--text-tertiary)]" />
              <p className="text-xs text-[var(--text-tertiary)]">مشتری</p>
            </div>
            {customer ? (
              <>
                <Link href={`/tenants/${tenantId}/sales/customers/${customer.id}`}
                  className="text-base font-medium text-[var(--text-primary)] hover:underline">
                  {customer.name}
                </Link>
                <p className="text-xs text-[var(--text-tertiary)] mt-1 tabular-nums">کد: {toFa(customer.code)}</p>
                {customer.phone && <p className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">{customer.phone}</p>}
              </>
            ) : <p className="text-sm text-[var(--text-tertiary)]">—</p>}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <FileText size={14} className="text-[var(--text-tertiary)]" />
              <p className="text-xs text-[var(--text-tertiary)]">فاکتور مرتبط</p>
            </div>
            {salesDoc ? (
              <>
                <Link href={`/tenants/${tenantId}/sales/documents/${salesDoc.id}`}
                  className="text-base font-medium text-[var(--text-primary)] hover:underline tabular-nums">
                  فاکتور #{toFa(salesDoc.document_number)}
                </Link>
                <p className="text-xs text-[var(--text-tertiary)] mt-1 tabular-nums">
                  مبلغ کل: {formatNumber(salesDoc.total_amount)} | پرداخت‌شده: {formatNumber(salesDoc.paid_amount)}
                </p>
                <p className="text-xs text-[var(--text-tertiary)] tabular-nums">
                  مانده: {formatNumber(Number(salesDoc.total_amount) - Number(salesDoc.paid_amount))}
                </p>
              </>
            ) : (
              <p className="text-sm text-[var(--text-tertiary)]">
                دریافت عمومی (بدون لینک به فاکتور خاص)
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
