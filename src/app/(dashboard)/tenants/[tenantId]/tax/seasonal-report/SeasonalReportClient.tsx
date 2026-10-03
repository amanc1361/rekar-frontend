'use client';

import { useState, useTransition } from 'react';
import { Card, CardContent, Button, Badge } from '@/components/ui';
import { Download, RefreshCw, FileSpreadsheet, TrendingUp, TrendingDown } from 'lucide-react';
import { getSeasonalReportAction, getVATReturnAction } from '@/features/moadian/actions';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatIsoJalali, getJalaliMonthLength, jalaliToIso, toPersianDigits } from '@/lib/utils/jalali';
import type { MoadianSeasonalReport, MoadianSeasonalRow, MoadianVATReturn } from '@/types/api';

const QUARTERS = [
  { value: 1, label: 'بهار (فروردین تا خرداد)' },
  { value: 2, label: 'تابستان (تیر تا شهریور)' },
  { value: 3, label: 'پاییز (مهر تا آذر)' },
  { value: 4, label: 'زمستان (دی تا اسفند)' },
];

function fmt(n: string | number): string {
  const num = typeof n === 'string' ? Number(n) : n;
  if (!Number.isFinite(num)) return '۰';
  return toPersianDigits(num.toLocaleString('en-US'));
}

type Props = {
  tenantId: string;
  currentYear: number;
  currentQuarter: number;
};

/** مرزهای یک فصل شمسی (ISO میلادی، هر دو روز شامل) */
function quarterRange(year: number, quarter: number) {
  const last = quarter * 3;
  return {
    from: jalaliToIso({ year, month: last - 2, day: 1 }),
    to: jalaliToIso({ year, month: last, day: getJalaliMonthLength(year, last) }),
  };
}

export function SeasonalReportClient({ tenantId, currentYear, currentQuarter }: Props) {
  const [year, setYear] = useState(currentYear);
  const [quarter, setQuarter] = useState(currentQuarter);
  // گزارش بر اساس بازه‌ی تاریخ؛ انتخاب سال و فصل فقط بازه را پر می‌کند
  const [range, setRange] = useState(() => quarterRange(currentYear, currentQuarter));
  const pickQuarter = (y: number, q: number) => { setYear(y); setQuarter(q); setRange(quarterRange(y, q)); };
  const [report, setReport] = useState<MoadianSeasonalReport | null>(null);
  const [vat, setVat] = useState<MoadianVATReturn | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - i);

  function generate() {
    if (!range.from || !range.to) { setError('تاریخ شروع و پایان را وارد کنید'); return; }
    if (range.to < range.from) { setError('تاریخ پایان نمی‌تواند پیش از تاریخ شروع باشد'); return; }
    setError(null);
    startTransition(async () => {
      const [r, v] = await Promise.all([
        getSeasonalReportAction(tenantId, range),
        getVATReturnAction(tenantId, range),
      ]);
      if (r.status === 'error') {
        setError(r.message);
        setReport(null);
        setVat(null);
        return;
      }
      setReport(r.data);
      setVat(v.status === 'success' ? v.data : null);
    });
  }

  function exportCSV() {
    if (!report) return;
    const lines: string[] = [];

    const section = (title: string, rows: MoadianSeasonalRow[] | null) => {
      lines.push(title);
      lines.push('ردیف,نام طرف معامله,نوع,شناسه ملی/کد اقتصادی,تعداد فاکتور,مبلغ کل,مالیات,جمع نهایی');
      (rows ?? []).forEach((row, i) => {
        const id = row.tax_id || row.national_id || row.economic_code || '-';
        lines.push([
          i + 1,
          `"${row.name}"`,
          row.is_legal ? 'حقوقی' : 'حقیقی',
          id,
          row.invoice_count,
          row.total_amount,
          row.tax_amount,
          row.grand_total,
        ].join(','));
      });
      lines.push('');
    };

    lines.push(`گزارش خرید و فروش - از ${formatIsoJalali(report.from_date)} تا ${formatIsoJalali(report.to_date)}`);
    lines.push('');

    if (vat) {
      lines.push('اظهارنامه مالیات بر ارزش افزوده');
      lines.push('شرح,مبلغ');
      lines.push(`مالیات و عوارض فروش (خروجی),${vat.output_vat}`);
      lines.push(`مالیات و عوارض خرید (ورودی),${vat.input_vat}`);
      lines.push(`${vat.is_refund ? 'مالیات قابل استرداد' : 'مالیات قابل پرداخت'},${Math.abs(Number(vat.payable))}`);
      lines.push('');
    }

    section('فروش', report.sales);
    section('خرید', report.purchases);

    // BOM برای نمایش صحیح فارسی در Excel
    const csv = '\uFEFF' + lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seasonal-report-${report.from_date}-${report.to_date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* انتخابگر دوره */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[120px]">
              <label className="text-xs mb-1 block text-[var(--text-muted)]">دوره مالی</label>
              <select
                value={year}
                onChange={(e) => pickQuarter(Number(e.target.value), quarter)}
                className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>{toPersianDigits(y)}</option>
                ))}
              </select>
            </div>
            <div className="min-w-[220px] flex-1">
              <label className="text-xs mb-1 block text-[var(--text-muted)]">فصل (پر کردن بازه)</label>
              <select
                value={quarter}
                onChange={(e) => pickQuarter(year, Number(e.target.value))}
                className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                {QUARTERS.map((q) => (
                  <option key={q.value} value={q.value}>{q.label}</option>
                ))}
              </select>
            </div>
            <div className="w-40">
              <label htmlFor="sr_from" className="text-xs mb-1 block text-[var(--text-muted)]">از تاریخ</label>
              <JalaliDateInput id="sr_from" value={range.from} onChange={(v) => setRange((r) => ({ ...r, from: v }))} />
            </div>
            <div className="w-40">
              <label htmlFor="sr_to" className="text-xs mb-1 block text-[var(--text-muted)]">تا تاریخ</label>
              <JalaliDateInput id="sr_to" value={range.to} onChange={(v) => setRange((r) => ({ ...r, to: v }))} min={range.from} error={!!range.to && range.to < range.from} />
            </div>
            <Button variant="primary" onClick={generate} loading={pending} iconStart={<RefreshCw size={14} />}>
              تهیه گزارش
            </Button>
            {report && (
              <Button variant="outline" onClick={exportCSV} iconStart={<FileSpreadsheet size={14} />}>
                خروجی Excel
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {error && (
        <Card>
          <CardContent className="p-4 text-sm text-[var(--danger)]">{error}</CardContent>
        </Card>
      )}

      {report && (
        <>
          <div className="text-xs text-[var(--text-muted)]">
            بازه‌ی گزارش: {formatIsoJalali(report.from_date)} تا {formatIsoJalali(report.to_date)}
          </div>

          {vat && <VATSummary vat={vat} />}

          <ReportTable
            title="فروش"
            icon={<TrendingUp size={16} className="text-[var(--success)]" />}
            rows={report.sales}
            totals={report.sales_total}
          />
          <ReportTable
            title="خرید"
            icon={<TrendingDown size={16} className="text-[var(--brand-primary)]" />}
            rows={report.purchases}
            totals={report.purchases_total}
          />
        </>
      )}

      {!report && !pending && (
        <Card>
          <CardContent className="p-8 text-center text-sm text-[var(--text-muted)]">
            <Download size={28} className="mx-auto mb-2 opacity-40" />
            سال و فصل را انتخاب کرده و «تهیه گزارش» را بزنید.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ReportTable({
  title, icon, rows, totals,
}: {
  title: string;
  icon: React.ReactNode;
  rows: MoadianSeasonalRow[] | null;
  totals: { invoice_count: number; total_amount: string; tax_amount: string; grand_total: string };
}) {
  const data = rows ?? [];
  return (
    <Card>
      <CardContent className="p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-primary)]">
          <h3 className="font-semibold text-sm flex items-center gap-2">{icon} {title}</h3>
          <Badge variant="default" size="sm">{toPersianDigits(data.length)} طرف معامله</Badge>
        </div>
        {data.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">
            معامله‌ای در این دوره ثبت نشده است
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-3 py-2 text-center w-10">#</th>
                  <th className="px-3 py-2 text-start">نام طرف معامله</th>
                  <th className="px-3 py-2 text-center w-20">نوع</th>
                  <th className="px-3 py-2 text-start">شناسه ملی/کد اقتصادی</th>
                  <th className="px-3 py-2 text-center w-20">تعداد</th>
                  <th className="px-3 py-2 text-end">مبلغ کل</th>
                  <th className="px-3 py-2 text-end">مالیات</th>
                  <th className="px-3 py-2 text-end">جمع نهایی</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, i) => {
                  const id = row.tax_id || row.national_id || row.economic_code || '—';
                  return (
                    <tr key={i} className="border-t border-[var(--border-primary)]">
                      <td className="px-3 py-2 text-center text-xs text-[var(--text-muted)]">{toPersianDigits(i + 1)}</td>
                      <td className="px-3 py-2">{row.name}</td>
                      <td className="px-3 py-2 text-center">
                        <Badge variant={row.is_legal ? 'info' : 'default'} size="sm">
                          {row.is_legal ? 'حقوقی' : 'حقیقی'}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 font-mono text-xs" dir="ltr">{id === '—' ? id : toPersianDigits(id)}</td>
                      <td className="px-3 py-2 text-center tabular-nums">{toPersianDigits(row.invoice_count)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{fmt(row.total_amount)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{fmt(row.tax_amount)}</td>
                      <td className="px-3 py-2 text-end tabular-nums font-medium">{fmt(row.grand_total)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-[var(--bg-secondary)] font-medium">
                <tr className="border-t-2 border-[var(--border-primary)]">
                  <td colSpan={4} className="px-3 py-2 text-end text-xs text-[var(--text-muted)]">جمع کل</td>
                  <td className="px-3 py-2 text-center tabular-nums">{toPersianDigits(totals.invoice_count)}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{fmt(totals.total_amount)}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{fmt(totals.tax_amount)}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{fmt(totals.grand_total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function VATSummary({ vat }: { vat: MoadianVATReturn }) {
  const payable = Number(vat.payable);
  return (
    <Card>
      <CardContent className="p-0">
        <div className="px-4 py-3 border-b border-[var(--border-primary)]">
          <h3 className="font-semibold text-sm">اظهارنامه مالیات بر ارزش افزوده</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-primary)]">
          <div className="p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">مالیات و عوارض فروش (خروجی)</p>
            <p className="text-lg font-semibold tabular-nums text-[var(--success)]">{fmt(vat.output_vat)}</p>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              مأخذ مشمول: {fmt(vat.sales.taxable_base)}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[var(--text-muted)] mb-1">مالیات و عوارض خرید (ورودی)</p>
            <p className="text-lg font-semibold tabular-nums text-[var(--brand-primary)]">{fmt(vat.input_vat)}</p>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              اعتبار مالیاتی قابل کسر
            </p>
          </div>
          <div className="p-4 bg-[var(--bg-secondary)]">
            <p className="text-xs text-[var(--text-muted)] mb-1">
              {vat.is_refund ? 'مالیات قابل استرداد' : 'مالیات قابل پرداخت'}
            </p>
            <p className={`text-lg font-bold tabular-nums ${vat.is_refund ? 'text-[var(--brand-primary)]' : 'text-[var(--danger)]'}`}>
              {fmt(Math.abs(payable))}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              خروجی − ورودی
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
