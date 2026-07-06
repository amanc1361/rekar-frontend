'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Calculator, ArrowRight, Play, Eye, TrendingUp, TrendingDown, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  previewFxRevaluationAction, createFxRevaluationAction,
} from '@/features/accounting/actions';
import type {
  CurrencyBalance, Currency, FxRevaluation,
} from '@/features/accounting/api';

type Props = {
  tenantId: string;
  fiscalYearId: string;
  fiscalYearName: string;
  balances: CurrencyBalance[];
  currencies: Currency[];
};

export function NewRevaluationClient({
  tenantId, fiscalYearId, fiscalYearName, balances, currencies,
}: Props) {
  const router = useRouter();

  // استخراج ارزهای موجود در balances
  const activeCurrencies = useMemo(() => {
    const set = new Set(balances.map((b) => b.currency_code));
    return Array.from(set);
  }, [balances]);

  // محاسبه نرخ متوسط فعلی برای هر ارز (از balances)
  const currentRates = useMemo(() => {
    const map: Record<string, number> = {};
    const fcTotal: Record<string, number> = {};
    const irrTotal: Record<string, number> = {};
    balances.forEach((b) => {
      const fc = parseFloat(b.fc_balance) || 0;
      const irr = parseFloat(b.irr_balance) || 0;
      fcTotal[b.currency_code] = (fcTotal[b.currency_code] || 0) + fc;
      irrTotal[b.currency_code] = (irrTotal[b.currency_code] || 0) + irr;
    });
    Object.keys(fcTotal).forEach((c) => {
      if (fcTotal[c] !== 0) {
        map[c] = irrTotal[c] / fcTotal[c];
      }
    });
    return map;
  }, [balances]);

  const [revaluationDate, setRevaluationDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  // نرخ‌های جدید برای هر ارز
  const [newRates, setNewRates] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    activeCurrencies.forEach((c) => {
      init[c] = currentRates[c] ? currentRates[c].toFixed(2) : '';
    });
    return init;
  });

  const [preview, setPreview] = useState<FxRevaluation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [executed, setExecuted] = useState<{ documentNumber: number; journalId: string } | null>(null);

  const handlePreview = () => {
    setError(null);
    setPreview(null);
    // اعتبارسنجی
    const rates: Record<string, string> = {};
    for (const cur of activeCurrencies) {
      const v = newRates[cur];
      if (!v || parseFloat(v) <= 0) {
        setError(`لطفاً نرخ معتبر برای ${cur} وارد کنید`);
        return;
      }
      rates[cur] = v;
    }

    startTransition(async () => {
      const r = await previewFxRevaluationAction(tenantId, {
        fiscal_year_id: fiscalYearId,
        revaluation_date: revaluationDate,
        rates,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setPreview(r.data);
    });
  };

  const handleExecute = async () => {
    if (!preview || preview.lines?.length === 0) return;
    if (!await confirmAction('با اجرای این عملیات، یک سند دائم برای تعدیلات ارزی صادر می‌شود.\n\nادامه می‌دهید؟')) return;

    setError(null);
    const rates: Record<string, string> = {};
    for (const cur of activeCurrencies) {
      rates[cur] = newRates[cur];
    }

    startTransition(async () => {
      const r = await createFxRevaluationAction(tenantId, {
        fiscal_year_id: fiscalYearId,
        revaluation_date: revaluationDate,
        rates,
        notes,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setExecuted({
        documentNumber: r.data.document_number,
        journalId: r.data.journal_entry_id,
      });
    });
  };

  // اگر اجرا شد، صفحه موفقیت
  if (executed) {
    return (
      <div className="space-y-4 mt-1 max-w-3xl mx-auto">
        <Card>
          <CardContent className="p-8 text-center">
            <CheckCircle2 size={48} className="mx-auto text-[var(--success)] mb-3" />
            <h2 className="text-xl font-bold text-[var(--text-primary)] mb-2">
              تجدید ارزیابی با موفقیت ثبت شد
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mb-6">
              سند تعدیلات ارزی با شماره <span className="font-semibold tabular-nums">{toFa(executed.documentNumber)}</span> صادر و دائم شد
            </p>
            <div className="flex items-center justify-center gap-2">
              <Link href={`/tenants/${tenantId}/accounting/journal/${executed.journalId}`}>
                <Button variant="primary" iconStart={<Eye size={14} />}>
                  مشاهده سند
                </Button>
              </Link>
              <Link href={`/tenants/${tenantId}/accounting/fx?fy=${fiscalYearId}`}>
                <Button variant="ghost">بازگشت به FX</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            تجدید ارزیابی ارز جدید
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            دوره مالی: {fiscalYearName}
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/accounting/fx?fy=${fiscalYearId}`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
        </Link>
      </div>

      {balances.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <AlertCircle size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
            <h3 className="font-semibold text-[var(--text-primary)] mb-1">حساب ارزی یافت نشد</h3>
            <p className="text-sm text-[var(--text-secondary)]">
              هیچ حساب با مانده غیرریالی در این دوره مالی ثبت نشده است
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* تاریخ + نرخ‌های جدید */}
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="flex items-start gap-2 p-3 bg-[var(--bg-secondary)] rounded-md">
                <Info size={14} className="mt-0.5 shrink-0 text-[var(--info,#1e40af)]" />
                <p className="text-xs leading-relaxed">
                  برای هر ارز موجود، نرخ جدید روز را وارد کنید. سپس روی «پیش‌نمایش» کلیک کنید
                  تا محاسبات سود/زیان تسعیر را ببینید. در نهایت با «اجرا و صدور سند»، یک سند دائم ثبت می‌شود.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                    تاریخ تجدید ارزیابی <span className="text-[var(--danger)]">*</span>
                  </label>
                  <JalaliDateInput value={revaluationDate}
                    onChange={(value) => { setRevaluationDate(value); setPreview(null); }}
                    disabled={pending}
                    className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
                  />
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <Calculator size={16} />
                  نرخ‌های جدید
                </h3>
                <div className="space-y-2">
                  {activeCurrencies.map((cur) => {
                    const oldRate = currentRates[cur] || 0;
                    const newRateNum = parseFloat(newRates[cur] || '0') || 0;
                    const diff = oldRate > 0 ? ((newRateNum - oldRate) / oldRate) * 100 : 0;
                    return (
                      <div key={cur} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end p-3 bg-[var(--bg-secondary)]/30 rounded-md">
                        <div className="md:col-span-1">
                          <div className="text-xs text-[var(--text-tertiary)]">ارز</div>
                          <div className="text-base font-mono font-semibold mt-0.5">{cur}</div>
                        </div>
                        <div>
                          <label className="block text-xs text-[var(--text-tertiary)] mb-1">نرخ متوسط فعلی</label>
                          <div className="h-9 px-3 flex items-center rounded-md bg-[var(--bg-primary)] border border-[var(--border-primary)] text-sm tabular-nums text-[var(--text-secondary)]">
                            {formatNumber(oldRate)}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                            نرخ جدید <span className="text-[var(--danger)]">*</span>
                          </label>
                          <input
                            type="text" value={newRates[cur] || ''}
                            onChange={(e) => {
                              setNewRates((cur2) => ({ ...cur2, [cur]: e.target.value }));
                              setPreview(null);
                            }}
                            disabled={pending}
                            className="w-full h-9 px-3 rounded-md border-2 border-[var(--text-primary)] bg-[var(--bg-primary)] text-sm tabular-nums font-semibold"
                            placeholder="نرخ جدید"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[var(--text-tertiary)] mb-1">تغییر</label>
                          {diff !== 0 ? (
                            <div className={`h-9 px-3 flex items-center rounded-md text-sm font-semibold tabular-nums ${
                              diff > 0
                                ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]'
                                : 'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]'
                            }`}>
                              {diff > 0 ? '+' : ''}{toFa(diff.toFixed(2))}%
                            </div>
                          ) : (
                            <div className="h-9 px-3 flex items-center rounded-md text-sm text-[var(--text-tertiary)]">
                              —
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-tertiary)] mb-1">یادداشت</label>
                <textarea
                  value={notes} onChange={(e) => setNotes(e.target.value)}
                  disabled={pending} rows={2}
                  className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm resize-none"
                  placeholder="مثلاً: تجدید ارزیابی پایان دوره طبق نرخ بانک مرکزی"
                />
              </div>

              {error && <Alert variant="danger">{error}</Alert>}

              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="outline" onClick={handlePreview}
                  loading={pending && !preview} iconStart={<Calculator size={14} />}
                >
                  پیش‌نمایش محاسبات
                </Button>
                {preview && preview.lines && preview.lines.length > 0 && (
                  <Button
                    variant="primary" onClick={handleExecute}
                    loading={pending && !!preview} iconStart={<Play size={14} />}
                  >
                    اجرا و صدور سند
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* پیش‌نمایش */}
          {preview && (
            <PreviewResults preview={preview} />
          )}
        </>
      )}
    </div>
  );
}

// ── Preview Results ─────────────────────────────────────────

function PreviewResults({ preview }: { preview: FxRevaluation }) {
  const gain = parseFloat(preview.total_gain) || 0;
  const loss = parseFloat(preview.total_loss) || 0;
  const net = parseFloat(preview.net_amount) || 0;

  if (!preview.lines || preview.lines.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Info size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
          <h3 className="font-semibold text-[var(--text-primary)] mb-1">تفاوت معناداری یافت نشد</h3>
          <p className="text-sm text-[var(--text-secondary)]">
            با نرخ‌های جدید، تفاوت قابل تسعیر وجود ندارد
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {/* خلاصه */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)] shrink-0">
                <TrendingUp size={18} />
              </div>
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">کل سود تسعیر</div>
                <div className="text-lg font-bold tabular-nums mt-0.5 text-[var(--success)]">
                  {formatNumber(preview.total_gain)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)] shrink-0">
                <TrendingDown size={18} />
              </div>
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">کل زیان تسعیر</div>
                <div className="text-lg font-bold tabular-nums mt-0.5 text-[var(--danger)]">
                  {formatNumber(preview.total_loss)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg shrink-0 ${net >= 0 ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]' : 'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]'}`}>
                <Calculator size={18} />
              </div>
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">خالص (سود − زیان)</div>
                <div className={`text-lg font-bold tabular-nums mt-0.5 ${net >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                  {formatNumber(preview.net_amount)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* جزئیات */}
      <Card>
        <CardContent className="p-0">
          <div className="px-5 py-3 border-b border-[var(--border-primary)] flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <Eye size={16} />
              پیش‌نمایش تعدیلات
              <Badge variant="default">{toFa(preview.lines.length)} حساب</Badge>
            </h3>
            <Badge variant="warning">پیش‌نمایش — هنوز ثبت نشده</Badge>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr>
                <th className="px-4 py-2 text-start">حساب</th>
                <th className="px-4 py-2 text-start w-16">ارز</th>
                <th className="px-4 py-2 text-end">مانده ارزی</th>
                <th className="px-4 py-2 text-end">ارزش فعلی</th>
                <th className="px-4 py-2 text-end">نرخ جدید</th>
                <th className="px-4 py-2 text-end">ارزش جدید</th>
                <th className="px-4 py-2 text-end">تفاوت</th>
              </tr>
            </thead>
            <tbody>
              {preview.lines.map((l) => {
                const diff = parseFloat(l.difference) || 0;
                const isGain = diff > 0;
                return (
                  <tr key={l.id || l.account_id + l.currency_code} className="border-t border-[var(--border-primary)]">
                    <td className="px-4 py-2.5">
                      <span className="font-mono text-xs text-[var(--text-tertiary)] ml-2">{l.account_code}</span>
                      <span>{l.account_name}</span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">{l.currency_code}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(l.fc_balance)}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums text-[var(--text-secondary)]">
                      {formatNumber(l.old_irr_balance)}
                    </td>
                    <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(l.new_rate)}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums font-semibold">
                      {formatNumber(l.new_irr_balance)}
                    </td>
                    <td className={`px-4 py-2.5 text-end tabular-nums font-semibold ${isGain ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                      {isGain ? '+' : ''}{formatNumber(l.difference)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-[var(--bg-secondary)] font-semibold">
              <tr>
                <td colSpan={6} className="px-4 py-2.5">جمع کل</td>
                <td className={`px-4 py-2.5 text-end tabular-nums ${net >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                  {net >= 0 ? '+' : ''}{formatNumber(preview.net_amount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </CardContent>
      </Card>
    </>
  );
}
