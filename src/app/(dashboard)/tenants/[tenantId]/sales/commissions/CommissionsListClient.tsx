'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useMemo, useTransition, useEffect } from 'react';
import Link from 'next/link';
import { CheckCircle, XCircle, Wallet, ExternalLink, X, CheckCircle2 } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent, FormField } from '@/components/ui';
import {
  listCommissionsAction, approveCommissionAction, cancelCommissionAction,
  markCommissionPaidAction,
} from '@/features/agents/actions';
import { listAccountsAction } from '@/features/accounting/actions';
import {
  COMMISSION_STATUS_LABELS, COMMISSION_STATUS_BADGES,
  COMMISSION_BASE_LABELS,
  AGENT_TYPE_LABELS, AGENT_TYPE_BADGES,
} from '@/features/agents/helpers';
import { formatNumber, toFa, cn } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { Commission, CommissionStatus, CommissionBase, AgentType, LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  initialList: Commission[];
};

export function CommissionsListClient({ tenantId, initialList }: Props) {
  const [list, setList] = useState(initialList);
  const [statusFilter, setStatusFilter] = useState<CommissionStatus | 'all'>('all');
  const [baseFilter, setBaseFilter] = useState<CommissionBase | 'all'>('all');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Pay dialog state
  const [payTarget, setPayTarget] = useState<Commission | null>(null);
  const [cashAccountId, setCashAccountId] = useState('');
  const [accounts, setAccounts] = useState<LedgerAccount[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);

  // Load cash/bank accounts when dialog opens
  useEffect(() => {
    if (!payTarget) return;
    let cancelled = false;
    setAccountsLoading(true);
    (async () => {
      // postable accounts فیلتر برای انتخاب
      const r = await listAccountsAction(tenantId, { postable: true, active: true });
      if (cancelled) return;
      if (r.status === 'success') setAccounts(r.data);
      setAccountsLoading(false);
    })();
    return () => { cancelled = true; };
  }, [tenantId, payTarget]);

  const filtered = useMemo(() => {
    let arr = list;
    if (statusFilter !== 'all') arr = arr.filter((c) => c.status === statusFilter);
    if (baseFilter !== 'all') arr = arr.filter((c) => c.base === baseFilter);
    return arr;
  }, [list, statusFilter, baseFilter]);

  const totals = useMemo(() => {
    const t = { pending: 0, approved: 0, paid: 0, cancelled: 0 };
    for (const c of list) {
      const amt = Number(c.calculated_amount) || 0;
      t[c.status] += amt;
    }
    return t;
  }, [list]);

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, paid: 0, cancelled: 0 };
    for (const x of list) c[x.status]++;
    return c;
  }, [list]);

  const refresh = () => {
    startTransition(async () => {
      const r = await listCommissionsAction(tenantId);
      if (r.status === 'success') setList(r.data);
    });
  };

  const handleApprove = async (c: Commission) => {
    if (!await confirmAction(`کمیسیون "${c.agent_name_snapshot}" را تأیید (مارک به‌عنوان قابل پرداخت) کنید؟`)) return;
    startTransition(async () => {
      const r = await approveCommissionAction(tenantId, c.id);
      if (r.status === 'success') {
        setList((cur) => cur.map((x) => (x.id === c.id ? r.data : x)));
      } else { setError(r.message); }
    });
  };

  const handleCancel = async (c: Commission) => {
    if (!await confirmAction('این کمیسیون لغو شود؟ کمیسیون پرداخت‌شده قابل لغو نیست.')) return;
    startTransition(async () => {
      const r = await cancelCommissionAction(tenantId, c.id);
      if (r.status === 'success') {
        setList((cur) => cur.map((x) => (x.id === c.id ? r.data : x)));
      } else { setError(r.message); }
    });
  };

  const handleMarkPaid = (c: Commission) => {
    setPayTarget(c);
    setCashAccountId('');
    setError(null);
  };

  const confirmMarkPaid = () => {
    if (!payTarget) return;
    setError(null);
    const target = payTarget;
    const cashId = cashAccountId || undefined;
    startTransition(async () => {
      const r = await markCommissionPaidAction(tenantId, target.id, cashId);
      if (r.status === 'success') {
        setList((cur) => cur.map((x) => (x.id === target.id ? r.data : x)));
        setPayTarget(null);
        setCashAccountId('');
      } else { setError(r.message); }
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold">
            کمیسیون‌ها
          </h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-0.5">
            مجموعاً {toFa(filtered.length)} از {toFa(list.length)} رکورد
          </p>
        </div>
      </div>

      {/* Status totals */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {(['pending', 'approved', 'paid', 'cancelled'] as CommissionStatus[]).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(statusFilter === s ? 'all' : s)}
            className={cn(
              'relative p-3 pe-9 rounded-md border-2 text-start transition-all',
              statusFilter === s
                ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] shadow-sm'
                : 'border-[var(--border-primary)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
            )}
          >
            {statusFilter === s && <CheckCircle2 size={16} className="absolute end-2.5 top-3 text-[var(--color-brand-500)]" aria-hidden="true" />}
            <div className="text-xs text-[var(--text-tertiary)]">
              {COMMISSION_STATUS_LABELS[s]}
            </div>
            <div className="text-lg font-bold tabular-nums mt-0.5">
              {toFa(counts[s])}
            </div>
            <div className="text-xs tabular-nums text-[var(--text-secondary)] mt-0.5">
              {formatNumber(totals[s])} ریال
            </div>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 text-xs flex-wrap">
        <span className="text-[var(--text-tertiary)]">فیلتر status:</span>
        <button
          onClick={() => setStatusFilter('all')}
          className={cn(
            'rounded-md border-2 px-2 py-1 text-xs transition-all',
            statusFilter === 'all'
              ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm'
              : 'border-transparent hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
          )}
        >
          همه ({toFa(list.length)})
        </button>
      </div>

      {/* Phase 3.2: filter by base */}
      <div className="flex items-center gap-2 text-xs flex-wrap">
        <span className="text-[var(--text-tertiary)]">فیلتر پایه:</span>
        {(['all', 'gross', 'net', 'collected'] as const).map((b) => {
          const active = baseFilter === b;
          const lbl = b === 'all' ? 'همه' : COMMISSION_BASE_LABELS[b];
          return (
            <button
              key={b}
              onClick={() => setBaseFilter(b)}
              className={cn(
                'rounded-md border-2 px-2 py-1 text-xs transition-all',
                active
                  ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm'
                  : 'border-transparent hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
              )}
            >
              {lbl}
            </button>
          );
        })}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
              {list.length === 0
                ? 'هنوز هیچ کمیسیونی محاسبه نشده است.'
                : 'با این فیلتر، کمیسیونی یافت نشد.'}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="p-3 text-start">agent</th>
                  <th className="p-3 text-start">فاکتور</th>
                  <th className="p-3 text-start">نوع پایه</th>
                  <th className="p-3 text-end">مبلغ پایه</th>
                  <th className="p-3 text-end">سهم</th>
                  <th className="p-3 text-end">مبلغ کمیسیون</th>
                  <th className="p-3 text-start">وضعیت</th>
                  <th className="p-3 text-start">تاریخ</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
                    <td className="p-3">
                      <div className="font-medium text-sm">{c.agent_name_snapshot}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">
                          {c.agent_code_snapshot}
                        </span>
                        <Badge variant={AGENT_TYPE_BADGES[c.agent_type_snapshot as AgentType] ?? 'default'} size="sm">
                          {AGENT_TYPE_LABELS[c.agent_type_snapshot as AgentType] ?? c.agent_type_snapshot}
                        </Badge>
                      </div>
                    </td>
                    <td className="p-3">
                      <Link
                        href={`/tenants/${tenantId}/sales/documents/${c.sales_document_id}`}
                        className="text-xs text-[var(--text-primary)] hover:underline flex items-center gap-1"
                      >
                        مشاهده فاکتور
                        <ExternalLink size={10} />
                      </Link>
                    </td>
                    <td className="p-3 text-xs">
                      <Badge
                        variant={c.base === 'collected' ? 'warning' : c.base === 'gross' ? 'info' : 'default'}
                        size="sm"
                      >
                        {COMMISSION_BASE_LABELS[c.base] ?? c.base}
                      </Badge>
                    </td>
                    <td className="p-3 text-end tabular-nums text-xs">
                      {formatNumber(c.base_amount)}
                    </td>
                    <td className="p-3 text-end tabular-nums text-xs">
                      {toFa(c.share_percent)}%
                    </td>
                    <td className="p-3 text-end tabular-nums font-bold">
                      {formatNumber(c.calculated_amount)}
                    </td>
                    <td className="p-3">
                      <Badge variant={COMMISSION_STATUS_BADGES[c.status]} size="sm">
                        {COMMISSION_STATUS_LABELS[c.status]}
                      </Badge>
                    </td>
                    <td className="p-3 text-xs text-[var(--text-tertiary)]">
                      {formatIsoJalali(c.created_at.slice(0, 10))}
                    </td>
                    <td className="p-3 text-end">
                      <div className="flex items-center justify-end gap-1">
                        {c.status === 'pending' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            iconStart={<CheckCircle size={11} />}
                            onClick={() => handleApprove(c)}
                            disabled={pending}
                          >
                            تأیید
                          </Button>
                        )}
                        {c.status === 'approved' && (
                          <Button
                            variant="primary"
                            size="sm"
                            iconStart={<Wallet size={11} />}
                            onClick={() => handleMarkPaid(c)}
                            disabled={pending}
                          >
                            پرداخت
                          </Button>
                        )}
                        {(c.status === 'pending' || c.status === 'approved') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            iconStart={<XCircle size={11} />}
                            onClick={() => handleCancel(c)}
                            disabled={pending}
                          >
                            لغو
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Pay Dialog (Phase 3.1): انتخاب حساب نقد/بانک قبل از پرداخت */}
      {payTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => !pending && setPayTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-[var(--bg-primary)] shadow-xl border border-[var(--border-primary)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-[var(--border-primary)]">
              <h3 className="font-semibold flex items-center gap-2">
                <Wallet size={14} />
                پرداخت کمیسیون
              </h3>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                disabled={pending}
                className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                <X size={14} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="text-sm space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-tertiary)]">agent:</span>
                  <span className="font-medium">{payTarget.agent_name_snapshot}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-tertiary)]">مبلغ:</span>
                  <span className="font-bold tabular-nums">
                    {formatNumber(payTarget.calculated_amount)} ریال
                  </span>
                </div>
              </div>

              <FormField
                label="حساب پرداخت (نقد / بانک)"
                hint="انتخاب اختیاری: اگر انتخاب نشود، فقط status به paid تغییر می‌کند بدون ثبت سند حسابداری"
              >
                <select
                  value={cashAccountId}
                  onChange={(e) => setCashAccountId(e.target.value)}
                  disabled={accountsLoading || pending}
                  className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm disabled:opacity-50"
                >
                  <option value="">— بدون ثبت سند حسابداری —</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} — {a.name}
                    </option>
                  ))}
                </select>
              </FormField>

              {error && <Alert variant="danger">{error}</Alert>}

              <div className="text-xs text-[var(--text-tertiary)] p-2 rounded-md bg-[var(--bg-secondary)]/40">
                <strong>ⓘ نکته:</strong> اگر حساب انتخاب کنید، سیستم سند حسابداری
                Dr «کمیسیون قابل پرداخت» / Cr «حساب انتخابی» می‌سازد.
                برای این کار، حساب‌های کمیسیون باید در تنظیمات فروش تعریف شده باشند.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 p-4 border-t border-[var(--border-primary)]">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPayTarget(null)}
                disabled={pending}
              >
                انصراف
              </Button>
              <Button
                type="button"
                variant="primary"
                iconStart={<Wallet size={12} />}
                onClick={confirmMarkPaid}
                loading={pending}
              >
                تأیید پرداخت
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
