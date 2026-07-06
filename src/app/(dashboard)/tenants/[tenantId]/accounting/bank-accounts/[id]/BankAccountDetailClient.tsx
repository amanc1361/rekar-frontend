'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, FileText, ArrowRight, CheckCircle2, Eye, Trash2, CreditCard } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { deleteBankStatementAction } from '@/features/accounting/actions';
import type {
  BankAccount, BankStatement, BankReconciliation,
} from '@/features/accounting/api';

type Props = {
  tenantId: string;
  account: BankAccount;
  statements: BankStatement[];
  reconciliations: BankReconciliation[];
};

export function BankAccountDetailClient({
  tenantId, account, statements, reconciliations,
}: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDeleteStatement = async (id: string, label: string) => {
    if (!await confirmAction(`صورتحساب ${label} حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteBankStatementAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      router.refresh();
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            {account.bank_name}
            {account.branch_name && (
              <span className="text-sm font-normal text-[var(--text-secondary)]">
                — شعبه {account.branch_name}
              </span>
            )}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1 font-mono tabular-nums">
            شماره حساب: {toFa(account.account_number)}
            {account.is_active ? null : <Badge variant="default" className="mr-2">غیرفعال</Badge>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/accounting/bank-accounts`}>
            <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
          </Link>
          {account.is_active && (
            <Link href={`/tenants/${tenantId}/accounting/bank-statements/new?bank_account=${account.id}`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>
                صورتحساب جدید
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* خلاصه */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--bg-secondary)]">
                <CreditCard size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs text-[var(--text-tertiary)]">مانده دفتر</div>
                <div className="text-base font-bold tabular-nums mt-0.5">
                  {formatNumber(account.current_balance)}
                  {account.currency_code !== 'IRR' && (
                    <span className="text-xs font-normal text-[var(--text-tertiary)] mr-1">
                      {account.currency_code}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--bg-secondary)]">
                <FileText size={18} />
              </div>
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">صورتحساب‌ها</div>
                <div className="text-base font-bold tabular-nums mt-0.5">
                  {toFa(statements.length)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">مغایرت‌گیری انجام‌شده</div>
                <div className="text-base font-bold tabular-nums mt-0.5">
                  {toFa(reconciliations.length)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {/* اطلاعات حساب */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-3">اطلاعات حساب</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-[var(--text-tertiary)] text-xs">سرفصل: </span>
              <span className="font-mono ml-1">{account.ledger_account_code}</span>
              <span>{account.ledger_account_name}</span>
            </div>
            <div>
              <span className="text-[var(--text-tertiary)] text-xs">ارز: </span>
              <span className="font-mono">{account.currency_code}</span>
            </div>
            {account.iban && (
              <div className="md:col-span-2">
                <span className="text-[var(--text-tertiary)] text-xs">شبا: </span>
                <span className="font-mono text-xs" dir="ltr">{account.iban}</span>
              </div>
            )}
            {account.card_number && (
              <div>
                <span className="text-[var(--text-tertiary)] text-xs">شماره کارت: </span>
                <span className="font-mono text-xs" dir="ltr">{account.card_number}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* لیست صورتحساب‌ها */}
      <Card>
        <CardContent className="p-0">
          <div className="px-5 py-3 border-b border-[var(--border-primary)]">
            <h3 className="font-semibold flex items-center gap-2">
              <FileText size={16} />
              صورتحساب‌های ثبت‌شده
              <Badge variant="default">{toFa(statements.length)}</Badge>
            </h3>
          </div>
          {statements.length === 0 ? (
            <div className="p-12 text-center">
              <FileText size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
              <h3 className="font-semibold text-[var(--text-primary)] mb-1">صورتحسابی ثبت نشده</h3>
              <p className="text-sm text-[var(--text-secondary)] mb-4">
                اولین صورتحساب ماهانه را بارگذاری کنید
              </p>
              {account.is_active && (
                <Link href={`/tenants/${tenantId}/accounting/bank-statements/new?bank_account=${account.id}`}>
                  <Button variant="primary" iconStart={<Plus size={14} />}>صورتحساب جدید</Button>
                </Link>
              )}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-2 text-start">دوره</th>
                  <th className="px-4 py-2 text-end">مانده افتتاحیه</th>
                  <th className="px-4 py-2 text-end">مانده اختتامیه</th>
                  <th className="px-4 py-2 text-center">تراکنش‌ها</th>
                  <th className="px-4 py-2 text-start w-28">وضعیت</th>
                  <th className="px-4 py-2 text-end w-32"></th>
                </tr>
              </thead>
              <tbody>
                {statements.map((s) => (
                  <StatementRow
                    key={s.id}
                    tenantId={tenantId}
                    stmt={s}
                    onDelete={() => handleDeleteStatement(s.id, `${formatIsoJalali(s.period_start)} تا ${formatIsoJalali(s.period_end)}`)}
                    pending={pending}
                  />
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* تاریخچه مغایرت‌گیری */}
      {reconciliations.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <div className="px-5 py-3 border-b border-[var(--border-primary)]">
              <h3 className="font-semibold flex items-center gap-2">
                <CheckCircle2 size={16} />
                تاریخچه مغایرت‌گیری
              </h3>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-2 text-start">تاریخ</th>
                  <th className="px-4 py-2 text-end">مانده بانک</th>
                  <th className="px-4 py-2 text-end">مانده دفتر</th>
                  <th className="px-4 py-2 text-end">اختلاف</th>
                </tr>
              </thead>
              <tbody>
                {reconciliations.map((r) => {
                  const diff = parseFloat(r.difference) || 0;
                  return (
                    <tr key={r.id} className="border-t border-[var(--border-primary)]">
                      <td className="px-4 py-2.5 text-xs tabular-nums" dir="ltr">
                        {formatIsoJalali(r.reconciliation_date)}
                      </td>
                      <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(r.bank_closing_balance)}</td>
                      <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(r.ledger_closing_balance)}</td>
                      <td className={`px-4 py-2.5 text-end tabular-nums font-semibold ${
                        Math.abs(diff) < 1 ? 'text-[var(--success)]' : 'text-[var(--warning)]'
                      }`}>
                        {Math.abs(diff) < 1 ? '✓ متعادل' : formatNumber(r.difference)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ── Statement Row ───────────────────────────────────────────

function StatementRow({
  tenantId, stmt, onDelete, pending,
}: {
  tenantId: string;
  stmt: BankStatement;
  onDelete: () => void;
  pending: boolean;
}) {
  const statusMeta = {
    open:       { label: 'باز',        variant: 'warning' as const },
    reconciled: { label: 'تطبیق‌شده',  variant: 'success' as const },
    cancelled:  { label: 'لغو شده',    variant: 'danger'  as const },
  }[stmt.status] || { label: stmt.status, variant: 'default' as const };

  const allMatched = stmt.transaction_count > 0 && stmt.unmatched_count === 0;

  return (
    <tr className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
      <td className="px-4 py-2.5">
        <div className="text-xs tabular-nums" dir="ltr">
          {formatIsoJalali(stmt.period_start)} — {formatIsoJalali(stmt.period_end)}
        </div>
        {stmt.source !== 'manual' && (
          <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
            {stmt.source === 'csv_import' ? 'بارگذاری CSV' : 'API بانک'}
          </div>
        )}
      </td>
      <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(stmt.opening_balance)}</td>
      <td className="px-4 py-2.5 text-end tabular-nums font-semibold">{formatNumber(stmt.closing_balance)}</td>
      <td className="px-4 py-2.5 text-center">
        <div className="text-xs">
          <span className="font-semibold">{toFa(stmt.transaction_count)}</span>
          <span className="text-[var(--text-tertiary)]"> تراکنش</span>
        </div>
        {stmt.transaction_count > 0 && (
          <div className="flex items-center justify-center gap-2 mt-1">
            {stmt.matched_count > 0 && (
              <span className="text-xs text-[var(--success)]">
                ✓ {toFa(stmt.matched_count)}
              </span>
            )}
            {stmt.unmatched_count > 0 && (
              <span className="text-xs text-[var(--warning)]">
                ⚠ {toFa(stmt.unmatched_count)}
              </span>
            )}
          </div>
        )}
      </td>
      <td className="px-4 py-2.5">
        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
        {allMatched && stmt.status === 'open' && (
          <div className="text-xs text-[var(--success)] mt-1">آماده مغایرت‌گیری</div>
        )}
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center justify-end gap-1">
          <Link href={`/tenants/${tenantId}/accounting/bank-statements/${stmt.id}`}>
            <Button variant="ghost" size="sm" iconStart={<Eye size={11} />}>
              تطبیق
            </Button>
          </Link>
          {stmt.status !== 'reconciled' && (
            <button
              type="button" title="حذف"
              onClick={onDelete}
              disabled={pending}
              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
            >
              <Trash2 size={11} />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
