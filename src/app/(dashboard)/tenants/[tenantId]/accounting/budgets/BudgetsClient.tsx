'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Wallet, Plus, Save, X, Trash2, Edit2, ChevronDown,
  TrendingUp, TrendingDown, BarChart3, Info, Calculator,
} from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { upsertBudgetAction, deleteBudgetAction } from '@/features/accounting/actions';
import type { AccountBudget, BudgetType } from '@/features/accounting/api';
import type { FiscalYearAccounting, LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  selectedFyId: string;
  initialBudgets: AccountBudget[];
  accounts: LedgerAccount[];
};

const MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

export function BudgetsClient({
  tenantId, fiscalYears, selectedFyId, initialBudgets, accounts,
}: Props) {
  const router = useRouter();
  const [budgets, setBudgets] = useState(initialBudgets);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleFyChange = (fyId: string) => {
    router.push(`/tenants/${tenantId}/accounting/budgets?fy=${fyId}`);
  };

  const handleSaved = (b: AccountBudget, isNew: boolean) => {
    if (isNew) {
      // upsert: ممکن است قبلاً وجود داشته باشد (update به‌جای add)
      setBudgets((cur) => {
        const exists = cur.find((x) => x.account_id === b.account_id);
        if (exists) return cur.map((x) => (x.account_id === b.account_id ? b : x));
        return [...cur, b].sort((a, b) => a.account_code.localeCompare(b.account_code));
      });
    } else {
      setBudgets((cur) => cur.map((x) => (x.id === b.id ? b : x)));
    }
    setAdding(false);
    setEditingId(null);
    router.refresh();
  };

  const handleDelete = async (id: string, name: string) => {
    if (!await confirmAction(`بودجه «${name}» حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteBudgetAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      setBudgets((cur) => cur.filter((x) => x.id !== id));
      router.refresh();
    });
  };

  // محاسبه جمع‌ها
  const totals = useMemo(() => {
    let revenue = 0, expense = 0;
    budgets.forEach((b) => {
      const amt = parseFloat(b.annual_budget) || 0;
      if (b.account_type === 'revenue') revenue += amt;
      else if (b.account_type === 'expense') expense += amt;
    });
    return { revenue, expense, net: revenue - expense };
  }, [budgets]);

  // حساب‌های بدون بودجه
  const usedAccountIds = new Set(budgets.map((b) => b.account_id));
  const availableAccounts = accounts.filter((a) => !usedAccountIds.has(a.id));

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            بودجه‌ها
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            تعریف بودجه برای حساب‌های درآمد و هزینه — مبنای گزارش انحراف
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/accounting/reports/variance?fy=${selectedFyId}`}>
            <Button variant="ghost" iconStart={<BarChart3 size={14} />}>
              گزارش انحراف
            </Button>
          </Link>
          <Button
            variant="primary" iconStart={<Plus size={14} />}
            onClick={() => setAdding(true)}
            disabled={availableAccounts.length === 0}
          >
            تعریف بودجه
          </Button>
        </div>
      </div>

      {/* انتخاب سال + summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">دوره مالی</label>
            <div className="relative">
              <select
                value={selectedFyId} onChange={(e) => handleFyChange(e.target.value)}
                className="w-full h-9 px-3 pr-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm appearance-none"
              >
                {fiscalYears.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}{y.status === 'closed' ? ' — بسته' : ''}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none" />
            </div>
          </CardContent>
        </Card>
        <SummaryCard
          label="بودجه درآمد"
          value={formatNumber(totals.revenue)}
          icon={<TrendingUp size={18} />}
        />
        <SummaryCard
          label="بودجه هزینه"
          value={formatNumber(totals.expense)}
          icon={<TrendingDown size={18} />}
        />
        <SummaryCard
          label="سود پیش‌بینی‌شده"
          value={formatNumber(totals.net)}
          icon={<Calculator size={18} />}
        />
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {adding && (
        <Card>
          <CardContent className="p-4">
            <BudgetForm
              tenantId={tenantId}
              fiscalYearId={selectedFyId}
              availableAccounts={availableAccounts}
              onCancel={() => setAdding(false)}
              onSaved={(b) => handleSaved(b, true)}
            />
          </CardContent>
        </Card>
      )}

      {budgets.length === 0 && !adding ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Wallet size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
            <h3 className="font-semibold text-[var(--text-primary)] mb-1">بودجه‌ای تعریف نشده</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              برای کنترل هزینه‌ها و درآمدها، اولین بودجه را تعریف کنید
            </p>
            <Button variant="primary" iconStart={<Plus size={14} />} onClick={() => setAdding(true)}>
              تعریف بودجه
            </Button>
          </CardContent>
        </Card>
      ) : budgets.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-2 text-start">حساب</th>
                  <th className="px-4 py-2 text-start w-24">نوع</th>
                  <th className="px-4 py-2 text-end w-40">بودجه سالانه</th>
                  <th className="px-4 py-2 text-start w-24">حالت</th>
                  <th className="px-4 py-2 text-end w-32"></th>
                </tr>
              </thead>
              <tbody>
                {budgets.map((b) => (
                  editingId === b.id ? (
                    <tr key={b.id} className="bg-[var(--bg-secondary)]/30">
                      <td colSpan={5} className="p-3">
                        <BudgetForm
                          tenantId={tenantId}
                          fiscalYearId={selectedFyId}
                          existing={b}
                          availableAccounts={accounts}
                          onCancel={() => setEditingId(null)}
                          onSaved={(nb) => handleSaved(nb, false)}
                        />
                      </td>
                    </tr>
                  ) : (
                    <tr key={b.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
                      <td className="px-4 py-2.5">
                        <span className="font-mono text-xs text-[var(--text-tertiary)] ml-2">{b.account_code}</span>
                        <span className="font-medium">{b.account_name}</span>
                        {b.notes && (
                          <div className="text-xs text-[var(--text-tertiary)] mt-0.5 line-clamp-1">
                            {b.notes}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        {b.account_type === 'revenue' ? (
                          <Badge variant="success">درآمد</Badge>
                        ) : (
                          <Badge variant="danger">هزینه</Badge>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-end tabular-nums font-semibold">
                        {formatNumber(b.annual_budget)}
                      </td>
                      <td className="px-4 py-2.5">
                        {b.budget_type === 'hard' ? (
                          <Badge variant="warning">اجباری</Badge>
                        ) : (
                          <Badge variant="default">راهنما</Badge>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button" title="ویرایش"
                            onClick={() => setEditingId(b.id)}
                            disabled={pending}
                            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button" title="حذف"
                            onClick={() => handleDelete(b.id, b.account_name)}
                            disabled={pending}
                            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

// ── Summary Card ─────────────────────────────────────────────

function SummaryCard({
  label, value, icon,
}: {
  label: string; value: string; icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg shrink-0 bg-[var(--bg-tertiary)] text-[var(--text-primary)]">{icon}</div>
          <div className="min-w-0">
            <div className="text-xs text-[var(--text-tertiary)] truncate">{label}</div>
            <div className="text-base font-bold tabular-nums mt-0.5">{value}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Budget Form ─────────────────────────────────────────────

function BudgetForm({
  tenantId, fiscalYearId, existing, availableAccounts, onCancel, onSaved,
}: {
  tenantId: string;
  fiscalYearId: string;
  existing?: AccountBudget;
  availableAccounts: LedgerAccount[];
  onCancel: () => void;
  onSaved: (b: AccountBudget) => void;
}) {
  const isEditing = !!existing;
  const [accountId, setAccountId] = useState(existing?.account_id || availableAccounts[0]?.id || '');
  const [annualBudget, setAnnualBudget] = useState(existing?.annual_budget || '0');
  const [budgetType, setBudgetType] = useState<BudgetType>(existing?.budget_type || 'soft');
  const [notes, setNotes] = useState(existing?.notes || '');
  const [showMonthly, setShowMonthly] = useState(false);
  const [monthlyBudgets, setMonthlyBudgets] = useState<string[]>(() => {
    if (existing?.monthly_budget && existing.monthly_budget.length === 12) {
      return existing.monthly_budget;
    }
    return Array(12).fill('0');
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // وقتی annual تغییر می‌کند، اگر monthly فعال نیست، توزیع مساوی
  const handleAnnualChange = (v: string) => {
    setAnnualBudget(v);
    if (!showMonthly) {
      const annual = parseFloat(v) || 0;
      const monthly = (annual / 12).toFixed(2);
      setMonthlyBudgets(Array(12).fill(monthly));
    }
  };

  const monthlyTotal = useMemo(() => {
    return monthlyBudgets.reduce((sum, m) => sum + (parseFloat(m) || 0), 0);
  }, [monthlyBudgets]);

  const handleSubmit = () => {
    if (!accountId) { setError('انتخاب حساب الزامی است'); return; }
    if (!annualBudget || parseFloat(annualBudget) < 0) { setError('بودجه نامعتبر'); return; }

    setError(null);
    startTransition(async () => {
      const r = await upsertBudgetAction(tenantId, {
        fiscal_year_id: fiscalYearId,
        account_id: accountId,
        annual_budget: annualBudget,
        monthly_budget: showMonthly ? monthlyBudgets : undefined,
        budget_type: budgetType,
        notes,
      });
      if (r.status === 'error') { setError(r.message); return; }
      onSaved(r.data);
    });
  };

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-sm">
        {isEditing ? `ویرایش بودجه ${existing.account_name}` : 'تعریف بودجه جدید'}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2">
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            حساب <span className="text-[var(--danger)]">*</span>
          </label>
          {isEditing ? (
            <div className="h-9 px-3 flex items-center rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)] text-sm">
              <span className="font-mono text-xs text-[var(--text-tertiary)] ml-2">{existing.account_code}</span>
              <span>{existing.account_name}</span>
            </div>
          ) : (
            <select
              value={accountId} onChange={(e) => setAccountId(e.target.value)}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            >
              <option value="">— انتخاب کنید —</option>
              {availableAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} - {a.name} {a.account_type === 'revenue' ? '(درآمد)' : '(هزینه)'}
                </option>
              ))}
            </select>
          )}
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            بودجه سالانه <span className="text-[var(--danger)]">*</span>
          </label>
          <input
            type="text" value={annualBudget}
            onChange={(e) => handleAnnualChange(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
            placeholder="0"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">نوع بودجه</label>
          <select
            value={budgetType} onChange={(e) => setBudgetType(e.target.value as BudgetType)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          >
            <option value="soft">راهنما (فقط هشدار)</option>
            <option value="hard">اجباری</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">یادداشت</label>
          <input
            type="text" value={notes} onChange={(e) => setNotes(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
      </div>

      {/* توزیع ماهانه */}
      <div className="border-t border-[var(--border-primary)] pt-3">
        <label className="flex items-center gap-2 cursor-pointer mb-2">
          <input
            type="checkbox" checked={showMonthly}
            onChange={(e) => setShowMonthly(e.target.checked)}
            className="w-4 h-4"
          />
          <span className="text-sm font-medium">توزیع ماهانه دستی</span>
        </label>
        {!showMonthly && (
          <p className="text-xs text-[var(--text-tertiary)] flex items-start gap-1">
            <Info size={12} className="mt-0.5 shrink-0" />
            بدون فعال‌سازی، بودجه به صورت مساوی به ۱۲ ماه تقسیم می‌شود
          </p>
        )}
        {showMonthly && (
          <div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2 mt-2">
              {MONTH_NAMES.map((m, i) => (
                <div key={i}>
                  <label className="block text-xs text-[var(--text-tertiary)] mb-1">{m}</label>
                  <input
                    type="text" value={monthlyBudgets[i]}
                    onChange={(e) => {
                      const next = [...monthlyBudgets];
                      next[i] = e.target.value;
                      setMonthlyBudgets(next);
                    }}
                    disabled={pending}
                    className="w-full h-8 px-2 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] text-xs tabular-nums"
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-[var(--text-tertiary)]">
                جمع ماهانه: <span className="font-semibold tabular-nums">{formatNumber(monthlyTotal)}</span>
              </span>
              <span className={Math.abs(monthlyTotal - parseFloat(annualBudget || '0')) > 1 ? 'text-[var(--danger)]' : 'text-[var(--success)]'}>
                {Math.abs(monthlyTotal - parseFloat(annualBudget || '0')) > 1
                  ? `اختلاف: ${formatNumber(Math.abs(monthlyTotal - parseFloat(annualBudget || '0')))}`
                  : '✓ مطابقت دارد'}
              </span>
            </div>
          </div>
        )}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={pending} iconStart={<X size={14} />}>
          انصراف
        </Button>
        <Button variant="primary" onClick={handleSubmit} loading={pending} iconStart={<Save size={14} />}>
          {isEditing ? 'ذخیره تغییرات' : 'ثبت بودجه'}
        </Button>
      </div>
    </div>
  );
}
