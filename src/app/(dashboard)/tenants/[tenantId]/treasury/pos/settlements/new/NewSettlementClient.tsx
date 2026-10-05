'use client';

import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import type { CashAccountOption } from '@/features/treasury/actions';
import { useState, useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Save, X, AlertTriangle, Info, Landmark, Receipt, Filter, Calculator } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { createSettlementAction } from '@/features/pos/actions';
import { toFa, formatNumber } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { POSDevice, POSTransaction } from '@/features/pos/api';

type Props = {
  tenantId: string;
  pendingTransactions: POSTransaction[];
  devices: POSDevice[];
  bankAccounts: CashAccountOption[];
};

export function NewSettlementClient({
  tenantId, pendingTransactions, devices, bankAccounts,
}: Props) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);

  const [filterDeviceId, setFilterDeviceId] = useState<string>('');
  const [filterFrom, setFilterFrom] = useState<string>('');
  const [filterTo, setFilterTo] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [bankAccountId, setBankAccountId] = useState<string>('');
  const [settlementDate, setSettlementDate] = useState<string>(today);
  const [netAmount, setNetAmount] = useState<string>('');
  const [feeAmount, setFeeAmount] = useState<string>('0');
  const [notes, setNotes] = useState<string>('');

  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Filtered transactions
  const filtered = useMemo(() => {
    return pendingTransactions.filter((t) => {
      if (filterDeviceId && t.device_id !== filterDeviceId) return false;
      if (filterFrom && t.transaction_date < filterFrom) return false;
      if (filterTo && t.transaction_date > filterTo) return false;
      return true;
    });
  }, [pendingTransactions, filterDeviceId, filterFrom, filterTo]);

  // selected aggregates
  const selectedTxs = useMemo(() => {
    return filtered.filter((t) => selectedIds.has(t.id));
  }, [filtered, selectedIds]);

  const grossAmount = useMemo(() => {
    return selectedTxs.reduce((sum, t) => sum + Number(t.amount), 0);
  }, [selectedTxs]);

  // device consistency check
  const selectedDeviceIds = useMemo(() => {
    return new Set(selectedTxs.map((t) => t.device_id));
  }, [selectedTxs]);
  const deviceMismatch = selectedDeviceIds.size > 1;

  // auto-derived bank account
  const inferredBankAccountId = useMemo(() => {
    if (filterDeviceId) {
      const d = devices.find((x) => x.id === filterDeviceId);
      return d?.bank_account_id || '';
    }
    if (selectedDeviceIds.size === 1) {
      const did = Array.from(selectedDeviceIds)[0];
      const d = devices.find((x) => x.id === did);
      return d?.bank_account_id || '';
    }
    return '';
  }, [filterDeviceId, selectedDeviceIds, devices]);

  // اگر بانک از device پیشنهاد می‌شود و کاربر نگذاشته، فعلاً ست کن
  const effectiveBankAccountId = bankAccountId || inferredBankAccountId;

  // amount difference (gross - fee vs net)
  const expectedNet = grossAmount - Number(feeAmount || 0);
  const netDiff = Number(netAmount || 0) - expectedNet;
  const isMatched = Math.abs(netDiff) < 0.01;

  const toggleAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filtered.map((t) => t.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleSubmit = () => {
    if (selectedIds.size === 0) {
      setError('حداقل یک تراکنش انتخاب کنید'); return;
    }
    if (deviceMismatch) {
      setError('تراکنش‌های انتخابی از چند دستگاه متفاوت هستند — یک دستگاه انتخاب کنید'); return;
    }
    if (!effectiveBankAccountId) {
      setError('حساب بانکی مقصد را انتخاب کنید'); return;
    }
    if (!netAmount || Number(netAmount) <= 0) {
      setError('مبلغ خالص واریزی به بانک را وارد کنید'); return;
    }
    setError(null);

    const deviceId = selectedDeviceIds.size === 1
      ? Array.from(selectedDeviceIds)[0]
      : null;

    startTransition(async () => {
      const r = await createSettlementAction(tenantId, {
        settlement_date: settlementDate,
        device_id: deviceId,
        bank_account_id: effectiveBankAccountId,
        bank_transaction_id: null,
        transaction_ids: Array.from(selectedIds),
        fee_amount: feeAmount || '0',
        net_amount: netAmount,
        notes,
      });
      if (r.status === 'error') { setError(r.message); return; }
      router.push(`/tenants/${tenantId}/treasury/pos/settlements`);
    });
  };

  return (
    <div className="space-y-4 mt-1">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            تسویه POS جدید
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            تراکنش‌های POS را انتخاب و با واریزی بانک تطبیق دهید
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/treasury/pos/settlements`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
        </Link>
      </div>

      {/* Step 1: Select transactions */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <Receipt size={14} />
              ۱) انتخاب تراکنش‌های POS برای تسویه
            </h3>
            <Badge variant="default" size="sm">
              {toFa(filtered.length)} تراکنش pending
            </Badge>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-2 flex-wrap p-2 bg-[var(--bg-secondary)]/40 rounded-md">
            <Filter size={11} className="text-[var(--text-tertiary)]" />
            <select
              value={filterDeviceId}
              onChange={(e) => { setFilterDeviceId(e.target.value); setSelectedIds(new Set()); }}
              className="h-7 px-2 text-xs rounded border border-[var(--border-primary)] bg-[var(--bg-primary)]"
            >
              <option value="">همه دستگاه‌ها</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <JalaliDateInput value={filterFrom}
              onChange={(value) => setFilterFrom(value)}
              className="h-7 px-2 text-xs rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] tabular-nums"
            />
            <span className="text-xs text-[var(--text-tertiary)]">تا</span>
            <JalaliDateInput value={filterTo}
              onChange={(value) => setFilterTo(value)}
              className="h-7 px-2 text-xs rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] tabular-nums"
            />
          </div>

          {filtered.length === 0 ? (
            <p className="text-sm text-[var(--text-tertiary)] py-6 text-center">
              تراکنش pending‌ای برای تسویه وجود ندارد
            </p>
          ) : (
            <div className="overflow-x-auto max-h-96 overflow-y-auto border border-[var(--border-primary)] rounded-md">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)] sticky top-0">
                  <tr>
                    <th className="p-2 w-8">
                      <input
                        type="checkbox"
                        checked={selectedIds.size > 0 && selectedIds.size === filtered.length}
                        onChange={(e) => toggleAll(e.target.checked)}
                      />
                    </th>
                    <th className="p-2 text-start">تاریخ</th>
                    <th className="p-2 text-start">دستگاه</th>
                    <th className="p-2 text-start">شماره مرجع</th>
                    <th className="p-2 text-start">کارت</th>
                    <th className="p-2 text-end">مبلغ</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => toggleOne(t.id)}
                      className={`border-b border-[var(--border-primary)] last:border-0 cursor-pointer ${
                        selectedIds.has(t.id) ? 'bg-[var(--accent,#3b82f6)]/10' : 'hover:bg-[var(--bg-secondary)]/30'
                      }`}
                    >
                      <td className="p-2">
                        <input
                          type="checkbox" checked={selectedIds.has(t.id)}
                          onChange={() => toggleOne(t.id)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </td>
                      <td className="p-2 text-xs tabular-nums" dir="ltr">
                        {formatIsoJalali(t.transaction_date)}
                      </td>
                      <td className="p-2 text-xs">{t.device_name}</td>
                      <td className="p-2 text-xs tabular-nums" dir="ltr">{t.reference_number || '—'}</td>
                      <td className="p-2 text-xs tabular-nums" dir="ltr">{t.card_mask || '—'}</td>
                      <td className="p-2 text-end tabular-nums font-medium">{formatNumber(t.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedIds.size > 0 && (
            <div className="flex items-center justify-between p-3 bg-[var(--accent,#3b82f6)]/10 rounded-md">
              <span className="text-sm">
                <strong>{toFa(selectedIds.size)}</strong> تراکنش انتخاب شده
              </span>
              <span className="text-sm font-medium tabular-nums">
                جمع: {formatNumber(grossAmount)}
              </span>
            </div>
          )}

          {deviceMismatch && (
            <Alert variant="warning">
              <div className="flex items-start gap-2 text-xs">
                <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                <p>
                  تراکنش‌های انتخابی از چند دستگاه متفاوت هستند. لطفاً تنها از یک دستگاه انتخاب کنید
                  (یا با فیلتر دستگاه محدود کنید).
                </p>
              </div>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Bank & Settlement Details */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Landmark size={14} />
            ۲) جزئیات تسویه با بانک
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                تاریخ تسویه <span className="text-[var(--danger)]">*</span>
              </label>
              <JalaliDateInput value={settlementDate}
                onChange={(value) => setSettlementDate(value)}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                حساب بانکی مقصد <span className="text-[var(--danger)]">*</span>
              </label>
              <select
                value={effectiveBankAccountId}
                onChange={(e) => setBankAccountId(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                <option value="">— انتخاب —</option>
                {bankAccounts.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bank_name} - {b.account_number}
                  </option>
                ))}
              </select>
              {inferredBankAccountId && !bankAccountId && (
                <p className="text-xs text-[var(--success)] mt-1">
                  ✓ از دستگاه انتخابی پیشنهاد شد
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                مبلغ خالص واریزی به بانک (ریال) <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                type="number" min={0} value={netAmount} dir="ltr"
                onChange={(e) => setNetAmount(e.target.value)}
                placeholder="مبلغی که بانک واریز کرده"
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                کارمزد بانک (ریال)
              </label>
              <input
                type="number" min={0} value={feeAmount} dir="ltr"
                onChange={(e) => setFeeAmount(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">یادداشت</label>
            <textarea
              value={notes} onChange={(e) => setNotes(e.target.value)} rows={2}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm resize-none"
            />
          </div>
        </CardContent>
      </Card>

      {/* Calculation Summary */}
      {selectedIds.size > 0 && (
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
              <Calculator size={14} />
              خلاصه محاسبات
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div className="p-3 bg-[var(--bg-secondary)]/50 rounded-md">
                <p className="text-xs text-[var(--text-tertiary)]">جمع تراکنش‌ها</p>
                <p className="text-lg font-bold tabular-nums mt-1">{formatNumber(grossAmount)}</p>
              </div>
              <div className="p-3 bg-[var(--bg-secondary)]/50 rounded-md">
                <p className="text-xs text-[var(--text-tertiary)]">منهای کارمزد</p>
                <p className="text-lg font-bold tabular-nums mt-1 text-[var(--warning)]">
                  -{formatNumber(feeAmount || 0)}
                </p>
              </div>
              <div className="p-3 bg-[var(--bg-secondary)]/50 rounded-md">
                <p className="text-xs text-[var(--text-tertiary)]">مبلغ مورد انتظار</p>
                <p className="text-lg font-bold tabular-nums mt-1">{formatNumber(expectedNet)}</p>
              </div>
              <div className={`p-3 rounded-md ${
                isMatched
                  ? 'bg-[var(--success-bg,#dcfce7)]'
                  : netAmount
                    ? 'bg-[var(--danger-bg,#fee2e2)]'
                    : 'bg-[var(--bg-secondary)]/50'
              }`}>
                <p className="text-xs text-[var(--text-tertiary)]">
                  {isMatched ? '✓ تطبیق' : netAmount ? 'اختلاف' : 'مبلغ وارد شده'}
                </p>
                <p className="text-lg font-bold tabular-nums mt-1">
                  {formatNumber(netAmount || 0)}
                </p>
                {!isMatched && netAmount && (
                  <p className="text-xs text-[var(--danger)] mt-1">
                    اختلاف: {formatNumber(Math.abs(netDiff))}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      <Alert variant="info">
        <div className="flex items-start gap-2 text-xs">
          <Info size={13} className="shrink-0 mt-0.5" />
          <div>
            <p>پس از تأیید، یک سند ژورنال خودکار ساخته می‌شود:</p>
            <ul className="mt-1 space-y-0.5 ms-4 list-disc">
              <li>بدهکار: حساب بانک + کارمزد POS</li>
              <li>بستانکار: طلب از POS</li>
            </ul>
            <p className="mt-1">
              تراکنش‌های انتخابی به وضعیت «تسویه شده» تغییر می‌کنند.
            </p>
          </div>
        </div>
      </Alert>

      <div className="flex items-center justify-end gap-2">
        <Link href={`/tenants/${tenantId}/treasury/pos/settlements`}>
          <Button variant="ghost" iconStart={<X size={14} />}>انصراف</Button>
        </Link>
        <Button
          variant="primary" onClick={handleSubmit}
          loading={pending}
          disabled={selectedIds.size === 0 || deviceMismatch || !netAmount}
          iconStart={<Save size={14} />}
        >
          ثبت تسویه و سند خودکار
        </Button>
      </div>
    </div>
  );
}
