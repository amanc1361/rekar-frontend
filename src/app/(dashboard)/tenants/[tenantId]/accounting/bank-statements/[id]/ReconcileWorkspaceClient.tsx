'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Link2, Unlink, EyeOff, CheckCircle2, TrendingUp, TrendingDown, AlertCircle, Sparkles, Search, Banknote, X, Check, Loader2 } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  suggestMatchesAction, createMatchAction, deleteMatchAction,
  ignoreBankTransactionAction, listMatchesForTxAction,
  listUnmatchedLedgerLinesAction, reconcileAction,
} from '@/features/accounting/actions';
import type {
  BankAccount, BankStatement, BankTransaction, BankMatchStatus,
  BankMatch, MatchSuggestion, UnmatchedLedgerLine,
} from '@/features/accounting/api';

type Props = {
  tenantId: string;
  statement: BankStatement;
  bankAccount: BankAccount | null;
  initialTransactions: BankTransaction[];
};

export function ReconcileWorkspaceClient({
  tenantId, statement, bankAccount, initialTransactions,
}: Props) {
  const router = useRouter();
  const [transactions, setTransactions] = useState(initialTransactions);
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'unmatched' | 'matched' | 'ignored'>('all');
  const [error, setError] = useState<string | null>(null);
  const [reconciling, startReconcile] = useTransition();
  const [reconcileSuccess, setReconcileSuccess] = useState<{ difference: string } | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return transactions;
    return transactions.filter((t) => {
      if (filter === 'unmatched') return t.match_status === 'unmatched' || t.match_status === 'partial';
      if (filter === 'matched') return t.match_status === 'matched';
      return t.match_status === 'ignored';
    });
  }, [transactions, filter]);

  const counts = useMemo(() => {
    const c = { total: transactions.length, unmatched: 0, matched: 0, ignored: 0, partial: 0 };
    transactions.forEach((t) => {
      if (t.match_status === 'matched') c.matched++;
      else if (t.match_status === 'unmatched') c.unmatched++;
      else if (t.match_status === 'ignored') c.ignored++;
      else if (t.match_status === 'partial') c.partial++;
    });
    return c;
  }, [transactions]);

  const allDone = counts.unmatched === 0 && counts.partial === 0;
  const isReconciled = statement.status === 'reconciled';

  // به‌روزرسانی state تراکنش
  const updateTx = (id: string, patch: Partial<BankTransaction>) => {
    setTransactions((cur) => cur.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleReconcile = async () => {
    if (!await confirmAction('با اجرای مغایرت‌گیری، این صورتحساب قفل می‌شود.\n\nادامه می‌دهید؟')) return;
    setError(null);
    startReconcile(async () => {
      const r = await reconcileAction(tenantId, { statement_id: statement.id });
      if (r.status === 'error') { setError(r.message); return; }
      setReconcileSuccess({ difference: r.data.difference });
      router.refresh();
    });
  };

  // صفحه موفقیت
  if (reconcileSuccess) {
    const diff = parseFloat(reconcileSuccess.difference) || 0;
    return (
      <div className="space-y-4 mt-1 max-w-2xl mx-auto">
        <Card>
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-[var(--success-bg,#dcfce7)] flex items-center justify-center">
              <CheckCircle2 size={28} className="text-[var(--success,#15803d)]" />
            </div>
            <h2 className="text-xl font-bold mb-2">مغایرت‌گیری انجام شد</h2>
            <p className="text-sm text-[var(--text-secondary)] mb-2">
              صورتحساب با موفقیت reconciled شد
            </p>
            <p className={`text-base font-semibold mb-6 tabular-nums ${
              Math.abs(diff) < 1 ? 'text-[var(--success)]' : 'text-[var(--warning)]'
            }`}>
              {Math.abs(diff) < 1 ? '✓ مانده‌ها کاملاً متعادل هستند' : `اختلاف: ${formatNumber(reconcileSuccess.difference)}`}
            </p>
            <div className="flex items-center justify-center gap-2">
              <Link href={`/tenants/${tenantId}/accounting/bank-accounts/${statement.bank_account_id}`}>
                <Button variant="primary">بازگشت به حساب</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 mt-1">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            تطبیق صورتحساب
            {isReconciled && <Badge variant="success">قفل شده</Badge>}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {bankAccount && (
              <>
                {bankAccount.bank_name} — <span className="font-mono">{toFa(bankAccount.account_number)}</span>
                {' • '}
              </>
            )}
            <span dir="ltr">{formatIsoJalali(statement.period_start)} تا {formatIsoJalali(statement.period_end)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/accounting/bank-accounts/${statement.bank_account_id}`}>
            <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
          </Link>
          {!isReconciled && (
            <Button
              variant="primary" iconStart={<CheckCircle2 size={14} />}
              onClick={handleReconcile} loading={reconciling}
            >
              اجرای مغایرت‌گیری
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        <StatCard label="کل" value={counts.total} variant="default" />
        <StatCard label="بدون تطبیق" value={counts.unmatched} variant="warning" />
        <StatCard label="جزئی" value={counts.partial} variant="warning" />
        <StatCard label="تطبیق‌شده" value={counts.matched} variant="success" />
        <StatCard label="نادیده" value={counts.ignored} variant="default" />
      </div>

      {!isReconciled && allDone && counts.total > 0 && (
        <Alert variant="success">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} />
            همه تراکنش‌ها تطبیق داده شده‌اند. می‌توانید مغایرت‌گیری را اجرا کنید.
          </div>
        </Alert>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {/* Filter */}
      <div className="flex items-center gap-2 flex-wrap">
        <FilterBtn active={filter === 'all'} onClick={() => setFilter('all')}>
          همه ({toFa(counts.total)})
        </FilterBtn>
        <FilterBtn active={filter === 'unmatched'} onClick={() => setFilter('unmatched')}>
          بدون تطبیق ({toFa(counts.unmatched + counts.partial)})
        </FilterBtn>
        <FilterBtn active={filter === 'matched'} onClick={() => setFilter('matched')}>
          تطبیق‌شده ({toFa(counts.matched)})
        </FilterBtn>
        <FilterBtn active={filter === 'ignored'} onClick={() => setFilter('ignored')}>
          نادیده ({toFa(counts.ignored)})
        </FilterBtn>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Bank transactions */}
        <Card>
          <CardContent className="p-0">
            <div className="px-4 py-3 border-b border-[var(--border-primary)]">
              <h3 className="font-semibold flex items-center gap-2">
                <Banknote size={16} />
                تراکنش‌های بانک
                <Badge variant="default">{toFa(filtered.length)}</Badge>
              </h3>
            </div>
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
                تراکنشی وجود ندارد
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-primary)] max-h-[700px] overflow-y-auto">
                {filtered.map((tx) => (
                  <BankTxRow
                    key={tx.id}
                    tx={tx}
                    isSelected={selectedTxId === tx.id}
                    isReconciled={isReconciled}
                    onClick={() => setSelectedTxId(tx.id === selectedTxId ? null : tx.id)}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right panel - suggestions/details */}
        <div className="space-y-3">
          {selectedTxId ? (
            <MatchingPanel
              key={selectedTxId}
              tenantId={tenantId}
              tx={transactions.find((t) => t.id === selectedTxId)!}
              bankAccountId={statement.bank_account_id}
              periodStart={statement.period_start}
              periodEnd={statement.period_end}
              isReconciled={isReconciled}
              onTxUpdated={(patch) => updateTx(selectedTxId, patch)}
            />
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Sparkles size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
                <h3 className="font-semibold mb-1">یک تراکنش انتخاب کنید</h3>
                <p className="text-sm text-[var(--text-secondary)]">
                  پیشنهادات تطبیق و امکانات دستی برای تراکنش انتخابی نمایش داده می‌شود
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Stat Card ───────────────────────────────────────────────

function StatCard({
  label, value, variant,
}: { label: string; value: number; variant: 'default' | 'success' | 'warning' }) {
  const colors = {
    default: 'bg-[var(--bg-secondary)] text-[var(--text-primary)]',
    success: 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]',
    warning: 'bg-[var(--danger-bg,#fef3c7)] text-[var(--warning,#a16207)]',
  };
  return (
    <Card>
      <CardContent className="p-3">
        <div className={`text-xs px-2 py-0.5 rounded inline-block mb-1 ${colors[variant]}`}>
          {label}
        </div>
        <div className="text-xl font-bold tabular-nums">{toFa(value)}</div>
      </CardContent>
    </Card>
  );
}

function FilterBtn({
  active, onClick, children,
}: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button" onClick={onClick}
      className={`rounded-md border-2 px-3 py-1.5 text-sm transition-all ${
        active
          ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm'
          : 'border-[var(--border-primary)] bg-[var(--bg-secondary)] hover:border-[var(--color-brand-300)] hover:bg-[var(--interactive-hover)]'
      }`}
    >
      {children}
    </button>
  );
}

// ── Bank Transaction Row ────────────────────────────────────

function BankTxRow({
  tx, isSelected, isReconciled, onClick,
}: {
  tx: BankTransaction;
  isSelected: boolean;
  isReconciled: boolean;
  onClick: () => void;
}) {
  const debit = parseFloat(tx.debit_amount) || 0;
  const credit = parseFloat(tx.credit_amount) || 0;
  const isCredit = credit > 0;

  const statusMeta = {
    unmatched: { color: 'border-[var(--warning)]', icon: AlertCircle },
    partial:   { color: 'border-[var(--warning)]', icon: AlertCircle },
    matched:   { color: 'border-[var(--success)]', icon: CheckCircle2 },
    ignored:   { color: 'border-[var(--text-tertiary)] opacity-60', icon: EyeOff },
  }[tx.match_status] || { color: 'border-[var(--border-primary)]', icon: AlertCircle };

  const StatusIcon = statusMeta.icon;

  return (
    <button
      type="button" onClick={onClick} disabled={isReconciled}
      className={`w-full text-start p-3 transition-colors border-r-2 ${statusMeta.color} ${
        isSelected ? 'bg-[var(--bg-secondary)]' : 'hover:bg-[var(--bg-secondary)]/50'
      } disabled:cursor-not-allowed`}
    >
      <div className="flex items-start gap-3">
        <div className={`p-1.5 rounded shrink-0 ${
          isCredit ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]' : 'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]'
        }`}>
          {isCredit ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">
              {formatIsoJalali(tx.transaction_date)}
            </div>
            <div className={`font-bold tabular-nums text-sm ${isCredit ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
              {isCredit ? '+' : '-'}{formatNumber(isCredit ? credit : debit)}
            </div>
          </div>
          {tx.description && (
            <div className="text-sm mt-0.5 line-clamp-1">{tx.description}</div>
          )}
          {tx.reference_number && (
            <div className="text-xs text-[var(--text-tertiary)] mt-0.5 font-mono">
              {toFa(tx.reference_number)}
            </div>
          )}
        </div>
        <StatusIcon size={14} className="shrink-0 text-[var(--text-tertiary)]" />
      </div>
    </button>
  );
}

// ── Matching Panel ──────────────────────────────────────────

function MatchingPanel({
  tenantId, tx, bankAccountId, periodStart, periodEnd, isReconciled, onTxUpdated,
}: {
  tenantId: string;
  tx: BankTransaction;
  bankAccountId: string;
  periodStart: string;
  periodEnd: string;
  isReconciled: boolean;
  onTxUpdated: (patch: Partial<BankTransaction>) => void;
}) {
  const [suggestions, setSuggestions] = useState<MatchSuggestion[]>([]);
  const [matches, setMatches] = useState<BankMatch[]>([]);
  const [showManual, setShowManual] = useState(false);
  const [unmatchedLines, setUnmatchedLines] = useState<UnmatchedLedgerLine[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, startTransition] = useTransition();

  // بارگذاری suggestions و matches
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      suggestMatchesAction(tenantId, tx.id),
      listMatchesForTxAction(tenantId, tx.id),
    ]).then(([sR, mR]) => {
      if (cancelled) return;
      if (sR.status === 'success') setSuggestions(sR.data);
      if (mR.status === 'success') setMatches(mR.data);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [tenantId, tx.id]);

  const txAmount = (parseFloat(tx.debit_amount) || 0) + (parseFloat(tx.credit_amount) || 0);
  const totalMatched = matches.reduce((s, m) => s + (parseFloat(m.matched_amount) || 0), 0);
  const remaining = txAmount - totalMatched;

  const handleMatch = (lineId: string, amount: number) => {
    setError(null);
    startTransition(async () => {
      const r = await createMatchAction(tenantId, {
        bank_transaction_id: tx.id,
        journal_line_id: lineId,
        matched_amount: amount.toString(),
        match_type: 'suggested',
      });
      if (r.status === 'error') { setError(r.message); return; }
      setMatches((cur) => [...cur, r.data]);
      // به‌روزرسانی status
      const newTotal = totalMatched + amount;
      const newStatus: BankMatchStatus = newTotal >= txAmount ? 'matched' : 'partial';
      onTxUpdated({ match_status: newStatus });
      // remove از suggestions
      setSuggestions((cur) => cur.filter((s) => s.journal_line_id !== lineId));
    });
  };

  const handleUnmatch = (matchId: string, amount: number) => {
    setError(null);
    startTransition(async () => {
      const r = await deleteMatchAction(tenantId, matchId);
      if (r.status === 'error') { setError(r.message); return; }
      setMatches((cur) => cur.filter((m) => m.id !== matchId));
      const newTotal = totalMatched - amount;
      const newStatus: BankMatchStatus = newTotal <= 0 ? 'unmatched' : 'partial';
      onTxUpdated({ match_status: newStatus });
      // refresh suggestions
      suggestMatchesAction(tenantId, tx.id).then((r) => {
        if (r.status === 'success') setSuggestions(r.data);
      });
    });
  };

  const handleIgnore = async () => {
    if (!await confirmAction('این تراکنش به عنوان «نادیده» علامت‌گذاری شود؟')) return;
    setError(null);
    startTransition(async () => {
      const r = await ignoreBankTransactionAction(tenantId, tx.id);
      if (r.status === 'error') { setError(r.message); return; }
      onTxUpdated({ match_status: 'ignored' });
    });
  };

  const loadUnmatchedLines = () => {
    setShowManual(true);
    listUnmatchedLedgerLinesAction(tenantId, bankAccountId, periodStart, periodEnd)
      .then((r) => {
        if (r.status === 'success') setUnmatchedLines(r.data);
      });
  };

  const filteredLines = useMemo(() => {
    if (!searchQuery.trim()) return unmatchedLines;
    const q = searchQuery.toLowerCase();
    return unmatchedLines.filter((l) =>
      l.description.toLowerCase().includes(q) ||
      String(l.document_number).includes(q)
    );
  }, [unmatchedLines, searchQuery]);

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        {/* Transaction header */}
        <div className="pb-3 border-b border-[var(--border-primary)]">
          <h3 className="font-semibold mb-1 flex items-center gap-2">
            <Banknote size={16} />
            تراکنش انتخاب‌شده
          </h3>
          <div className="text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-tertiary)] text-xs">مبلغ:</span>
              <span className={`font-bold tabular-nums ${
                parseFloat(tx.credit_amount) > 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
              }`}>
                {parseFloat(tx.credit_amount) > 0 ? '+' : '-'}
                {formatNumber(parseFloat(tx.credit_amount) > 0 ? tx.credit_amount : tx.debit_amount)}
              </span>
            </div>
            {tx.description && (
              <div className="text-xs text-[var(--text-secondary)] mt-1">{tx.description}</div>
            )}
            {tx.reference_number && (
              <div className="text-xs text-[var(--text-tertiary)] mt-1 font-mono">
                مرجع: {toFa(tx.reference_number)}
              </div>
            )}
          </div>
          {totalMatched > 0 && totalMatched < txAmount && (
            <div className="mt-2 px-2 py-1 rounded bg-[var(--bg-secondary)] text-xs">
              تطبیق‌شده: <span className="font-semibold tabular-nums">{formatNumber(totalMatched)}</span>
              {' • '}
              باقیمانده: <span className="font-semibold tabular-nums">{formatNumber(remaining)}</span>
            </div>
          )}
        </div>

        {error && <Alert variant="danger">{error}</Alert>}

        {/* Existing matches */}
        {matches.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-[var(--text-tertiary)] mb-2 flex items-center gap-2">
              <CheckCircle2 size={12} />
              تطبیق‌های موجود
            </h4>
            <div className="space-y-2">
              {matches.map((m) => (
                <div key={m.id} className="flex items-start gap-2 p-2 rounded-md bg-[var(--success-bg,#dcfce7)]/30 border border-[var(--success,#15803d)]/20 text-sm">
                  <Check size={14} className="mt-0.5 text-[var(--success)] shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs">سند #{toFa(m.document_number)}</span>
                      <span className="font-semibold tabular-nums text-sm">{formatNumber(m.matched_amount)}</span>
                    </div>
                    {m.line_description && (
                      <div className="text-xs text-[var(--text-secondary)] mt-0.5 line-clamp-1">
                        {m.line_description}
                      </div>
                    )}
                  </div>
                  {!isReconciled && (
                    <button
                      type="button" title="حذف تطبیق"
                      onClick={() => handleUnmatch(m.id, parseFloat(m.matched_amount) || 0)}
                      disabled={pending}
                      className="w-6 h-6 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                    >
                      <Unlink size={11} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Suggestions */}
        {!isReconciled && remaining > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-[var(--text-tertiary)] mb-2 flex items-center gap-2">
              <Sparkles size={12} />
              پیشنهادات تطبیق
            </h4>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 size={20} className="animate-spin text-[var(--text-tertiary)]" />
              </div>
            ) : suggestions.length === 0 ? (
              <p className="text-xs text-[var(--text-tertiary)] py-2">
                هیچ تطبیق خودکار یافت نشد. می‌توانید دستی جستجو کنید.
              </p>
            ) : (
              <div className="space-y-2">
                {suggestions.map((s) => {
                  const ledgerAmount = parseFloat(s.line_debit) > 0
                    ? parseFloat(s.line_debit)
                    : parseFloat(s.line_credit);
                  return (
                    <div key={s.journal_line_id} className="p-2 rounded-md border border-[var(--border-primary)] text-sm hover:bg-[var(--bg-secondary)]/30">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2">
                          <Badge variant={s.confidence >= 90 ? 'success' : s.confidence >= 70 ? 'warning' : 'default'}>
                            {toFa(s.confidence)}%
                          </Badge>
                          <span className="font-mono text-xs">سند #{toFa(s.document_number)}</span>
                          <span className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">
                            {formatIsoJalali(s.entry_date)}
                          </span>
                        </div>
                      </div>
                      {s.line_description && (
                        <div className="text-xs text-[var(--text-secondary)] mb-1 line-clamp-1">
                          {s.line_description}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1 mb-2">
                        {s.reasons.map((r, i) => (
                          <span key={i} className="text-xs px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
                            {r}
                          </span>
                        ))}
                      </div>
                      <Button
                        variant="primary" size="sm"
                        iconStart={<Link2 size={11} />}
                        onClick={() => handleMatch(s.journal_line_id, ledgerAmount)}
                        disabled={pending}
                        className="w-full"
                      >
                        تطبیق با {formatNumber(ledgerAmount)}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Manual match */}
        {!isReconciled && remaining > 0 && !showManual && (
          <Button
            variant="outline" iconStart={<Search size={12} />}
            onClick={loadUnmatchedLines}
            className="w-full"
          >
            جستجوی دستی در دفاتر
          </Button>
        )}

        {showManual && (
          <div>
            <h4 className="text-xs font-semibold text-[var(--text-tertiary)] mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Search size={12} />
                جستجوی دستی
              </span>
              <button
                type="button" onClick={() => setShowManual(false)}
                className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                <X size={12} />
              </button>
            </h4>
            <input
              type="text" value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در توضیحات یا شماره سند..."
              className="w-full h-8 px-2 mb-2 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] text-xs"
            />
            <div className="max-h-64 overflow-y-auto space-y-1">
              {filteredLines.length === 0 ? (
                <p className="text-xs text-[var(--text-tertiary)] text-center py-4">
                  خط ledger بدون تطبیق یافت نشد
                </p>
              ) : filteredLines.map((l) => {
                const amount = parseFloat(l.debit) > 0 ? parseFloat(l.debit) : parseFloat(l.credit);
                return (
                  <button
                    key={l.journal_line_id} type="button"
                    onClick={() => handleMatch(l.journal_line_id, amount)}
                    disabled={pending}
                    className="w-full text-start p-2 rounded text-xs border border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono">سند #{toFa(l.document_number)}</span>
                      <span className="font-semibold tabular-nums">{formatNumber(amount)}</span>
                    </div>
                    <div className="text-[var(--text-tertiary)] line-clamp-1" dir="ltr">
                      {formatIsoJalali(l.entry_date)} — {l.description || '(بدون شرح)'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Ignore button */}
        {!isReconciled && tx.match_status !== 'matched' && tx.match_status !== 'ignored' && (
          <Button
            variant="ghost" iconStart={<EyeOff size={12} />}
            onClick={handleIgnore} disabled={pending}
            className="w-full"
          >
            علامت‌گذاری به عنوان نادیده
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
