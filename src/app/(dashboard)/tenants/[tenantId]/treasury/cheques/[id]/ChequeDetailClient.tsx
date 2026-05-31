'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, XCircle, Send, RotateCcw, FileCheck, Trash2, Printer } from 'lucide-react';
import { Card, CardContent, Button, Badge, Alert } from '@/components/ui';
import { ChequeStatusBadge } from '@/features/treasury/components/ChequeStatusBadge';
import { BankAccountPicker } from '@/features/treasury/components/BankAccountPicker';
import {
  deleteChequeAction, depositChequeAction, clearChequeAction, bounceChequeAction,
  returnChequeToPayerAction, issueChequeAction, payChequeAction,
  bounceIssuedChequeAction, cancelChequeAction,
} from '@/features/treasury/actions';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { getChequeActions, chequeDirectionLabel, type ChequeActionDef } from '@/features/treasury/helpers';
import type { ButtonVariant } from '@/components/ui/Button';
import { Permitted } from '@/features/rbac/components/Permitted';

function mapVariant(v: ChequeActionDef['variant']): ButtonVariant {
  switch (v) {
    case 'success': return 'primary';
    case 'warning': return 'outline';
    case 'danger': return 'danger';
    case 'ghost': return 'ghost';
    default: return 'primary';
  }
}
import { formatNumber } from '@/lib/utils';
import type { Cheque, BankAccount } from '@/types/api';

type Props = { tenantId: string; initial: Cheque };

export function ChequeDetailClient({ tenantId, initial }: Props) {
  const router = useRouter();
  const [cheque, setCheque] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [depositBank, setDepositBank] = useState<BankAccount | null>(null);
  const [customerAccountId, setCustomerAccountId] = useState('');
  const [reason, setReason] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  const [actionDate, setActionDate] = useState(today);

  const actions = getChequeActions(cheque.direction, cheque.status);

  const runAction = (key: string) => {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      let result;
      const fyR = await getActiveFiscalYearAction(tenantId);
      const fyId = fyR.status === 'success' && fyR.data ? fyR.data.id : '';

      switch (key) {
        case 'deposit':
          if (!depositBank) { setError('بانک مقصد را انتخاب کنید'); return; }
          if (!fyId) { setError('سال مالی فعال یافت نشد'); return; }
          result = await depositChequeAction(tenantId, cheque.id, {
            bank_account_id: depositBank.id, fiscal_year_id: fyId, deposit_date: actionDate,
          });
          break;
        case 'clear':
          result = await clearChequeAction(tenantId, cheque.id, actionDate);
          break;
        case 'bounce':
          if (!customerAccountId) { setError('شناسه حساب طرف الزامی است'); return; }
          if (!fyId) { setError('سال مالی فعال یافت نشد'); return; }
          result = await bounceChequeAction(tenantId, cheque.id, {
            customer_account_id: customerAccountId, fiscal_year_id: fyId,
            bounced_date: actionDate, reason: reason || 'برگشت چک',
          });
          break;
        case 'return-to-payer':
          result = await returnChequeToPayerAction(tenantId, cheque.id, reason || 'بازگردانده شد');
          break;
        case 'issue':
          result = await issueChequeAction(tenantId, cheque.id);
          break;
        case 'pay':
          result = await payChequeAction(tenantId, cheque.id, actionDate);
          break;
        case 'bounce-issued':
          result = await bounceIssuedChequeAction(tenantId, cheque.id, {
            bounced_date: actionDate, reason: reason || 'برگشت چک',
          });
          break;
        case 'cancel':
          result = await cancelChequeAction(tenantId, cheque.id, reason || 'باطل شد');
          break;
        default: return;
      }
      if (result.status === 'success') {
        setCheque(result.data);
        setSuccess('عملیات با موفقیت انجام شد');
        setActiveAction(null);
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  };

  const handleDelete = () => {
    if (!confirm('چک حذف شود؟ این عملیات غیرقابل بازگشت است.')) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteChequeAction(tenantId, cheque.id);
      if (r.status === 'success') {
        router.push(`/tenants/${tenantId}/treasury/cheques`);
        router.refresh();
      } else {
        setError(r.message);
      }
    });
  };

  const canDelete = cheque.status === 'in_hand' || cheque.status === 'drafted';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">چک #{cheque.cheque_number}</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">{chequeDirectionLabel(cheque.direction)}</p>
        </div>
        {canDelete && (
          <div className="flex items-center gap-2">
            <Link href={`/tenants/${tenantId}/treasury/cheques/${cheque.id}/print`} target="_blank">
              <Button variant="outline" iconStart={<Printer size={14} />}>چاپ</Button>
            </Link>
            <Permitted permission="treasury:cheque:delete">
              <Button variant="ghost" iconStart={<Trash2 size={14} />} onClick={handleDelete} loading={pending}>حذف</Button>
            </Permitted>
          </div>
        )}
        {!canDelete && (
          <Link href={`/tenants/${tenantId}/treasury/cheques/${cheque.id}/print`} target="_blank">
            <Button variant="outline" iconStart={<Printer size={14} />}>چاپ</Button>
          </Link>
        )}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">اطلاعات چک</h2>
            <ChequeStatusBadge status={cheque.status} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-xs text-[var(--text-tertiary)]">مبلغ</div>
              <div className="text-lg font-semibold tabular-nums">{formatNumber(cheque.amount)} <span className="text-xs">{cheque.currency_code}</span></div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-tertiary)]">تاریخ صدور</div>
              <div>{cheque.issue_date}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-tertiary)]">تاریخ سررسید</div>
              <div>{cheque.due_date}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-tertiary)]">بانک</div>
              <div>{cheque.bank_name}</div>
            </div>
            {cheque.branch_name && (
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">شعبه</div>
                <div>{cheque.branch_name}</div>
              </div>
            )}
            <div>
              <div className="text-xs text-[var(--text-tertiary)]">صاحب چک</div>
              <div>{cheque.payer_name}</div>
            </div>
            {cheque.payer_id_no && (
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">کد ملی</div>
                <div className="font-mono" dir="ltr">{cheque.payer_id_no}</div>
              </div>
            )}
            {cheque.payee_name && (
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">در وجه</div>
                <div>{cheque.payee_name}</div>
              </div>
            )}
            {cheque.serial_number && (
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">شماره سری</div>
                <div className="font-mono" dir="ltr">{cheque.serial_number}</div>
              </div>
            )}
            {cheque.description && (
              <div className="md:col-span-3">
                <div className="text-xs text-[var(--text-tertiary)]">توضیحات</div>
                <div>{cheque.description}</div>
              </div>
            )}
            {cheque.cleared_date && (
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">تاریخ وصول/پرداخت</div>
                <div>{cheque.cleared_date}</div>
              </div>
            )}
            {cheque.bounce_reason && (
              <div className="md:col-span-3">
                <div className="text-xs text-[var(--text-tertiary)]">دلیل برگشت</div>
                <div className="text-[var(--danger)]">{cheque.bounce_reason}</div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {actions.length > 0 && (
        <Permitted permission="treasury:cheque:update">
          <Card>
            <CardContent className="p-5 space-y-4">
              <h2 className="font-semibold">عملیات</h2>
              <div className="flex flex-wrap gap-2">
                {actions.map((a: ChequeActionDef) => (
                  <Button key={a.key} variant={mapVariant(a.variant)}
                    iconStart={
                      a.key === 'deposit' ? <Send size={14} /> :
                      a.key === 'clear' || a.key === 'pay' ? <CheckCircle2 size={14} /> :
                      a.key.includes('bounce') ? <XCircle size={14} /> :
                      a.key === 'return-to-payer' ? <RotateCcw size={14} /> :
                      a.key === 'issue' ? <FileCheck size={14} /> :
                      <XCircle size={14} />
                    }
                    onClick={() => setActiveAction(a.key === activeAction ? null : a.key)}>
                    {a.label}
                  </Button>
                ))}
              </div>

            {activeAction && (
              <div className="p-4 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] space-y-3">
                <h3 className="font-semibold text-sm">{actions.find((a: ChequeActionDef) => a.key === activeAction)?.label}</h3>

                {activeAction === 'deposit' && (
                  <>
                    <div>
                      <label className="text-xs mb-1 block">بانک مقصد سپرده‌گذاری</label>
                      <BankAccountPicker tenantId={tenantId} value={depositBank} onChange={setDepositBank} />
                    </div>
                    <div>
                      <label className="text-xs mb-1 block">تاریخ سپرده‌گذاری</label>
                      <input type="date" value={actionDate} onChange={(e) => setActionDate(e.target.value)}
                        className="h-10 w-full rounded-md border border-[var(--border-primary)] px-3 text-sm" />
                    </div>
                  </>
                )}

                {(activeAction === 'clear' || activeAction === 'pay') && (
                  <div>
                    <label className="text-xs mb-1 block">تاریخ وصول/پرداخت</label>
                    <input type="date" value={actionDate} onChange={(e) => setActionDate(e.target.value)}
                      className="h-10 w-full rounded-md border border-[var(--border-primary)] px-3 text-sm" />
                  </div>
                )}

                {activeAction === 'bounce' && (
                  <>
                    <div>
                      <label className="text-xs mb-1 block">شناسه حساب طرف (UUID)</label>
                      <input value={customerAccountId} onChange={(e) => setCustomerAccountId(e.target.value)}
                        className="h-10 w-full rounded-md border border-[var(--border-primary)] px-3 text-sm" dir="ltr" />
                    </div>
                    <div>
                      <label className="text-xs mb-1 block">تاریخ برگشت</label>
                      <input type="date" value={actionDate} onChange={(e) => setActionDate(e.target.value)}
                        className="h-10 w-full rounded-md border border-[var(--border-primary)] px-3 text-sm" />
                    </div>
                    <div>
                      <label className="text-xs mb-1 block">دلیل برگشت</label>
                      <input value={reason} onChange={(e) => setReason(e.target.value)}
                        className="h-10 w-full rounded-md border border-[var(--border-primary)] px-3 text-sm" placeholder="کسر موجودی، ..." />
                    </div>
                  </>
                )}

                {activeAction === 'bounce-issued' && (
                  <>
                    <div>
                      <label className="text-xs mb-1 block">تاریخ برگشت</label>
                      <input type="date" value={actionDate} onChange={(e) => setActionDate(e.target.value)}
                        className="h-10 w-full rounded-md border border-[var(--border-primary)] px-3 text-sm" />
                    </div>
                    <div>
                      <label className="text-xs mb-1 block">دلیل برگشت</label>
                      <input value={reason} onChange={(e) => setReason(e.target.value)}
                        className="h-10 w-full rounded-md border border-[var(--border-primary)] px-3 text-sm" />
                    </div>
                  </>
                )}

                {(activeAction === 'return-to-payer' || activeAction === 'cancel') && (
                  <div>
                    <label className="text-xs mb-1 block">دلیل</label>
                    <input value={reason} onChange={(e) => setReason(e.target.value)}
                      className="h-10 w-full rounded-md border border-[var(--border-primary)] px-3 text-sm" />
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setActiveAction(null)}>انصراف</Button>
                  <Button variant="primary" size="sm" loading={pending} onClick={() => runAction(activeAction)}>تأیید</Button>
                </div>
              </div>
            )}
            </CardContent>
          </Card>
        </Permitted>
      )}
    </div>
  );
}
