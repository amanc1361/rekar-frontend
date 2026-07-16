'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Hash, AlertTriangle, CheckCircle2, RefreshCw, ChevronDown,
  Sparkles, ArrowRight, Layers, FileText,
} from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  getNumberingGapsAction, compactNumberingAction,
} from '@/features/accounting/actions';
import type { FiscalYearAccounting } from '@/types/api';
import type { GapReport, CompactResult } from '@/features/accounting/api';

type Props = {
  tenantId: string;
  allYears: FiscalYearAccounting[];
  selectedFyId: string;
  initialReport: GapReport | null;
};

export function NumberingClient({ tenantId, allYears, selectedFyId, initialReport }: Props) {
  const router = useRouter();
  const [report, setReport] = useState<GapReport | null>(initialReport);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [compactResult, setCompactResult] = useState<CompactResult | null>(null);

  const selectedFy = allYears.find((y) => y.id === selectedFyId);
  const isClosed = selectedFy?.status === 'closed' || selectedFy?.status === 'archived';

  const handleFyChange = (fyId: string) => {
    router.push(`/tenants/${tenantId}/accounting/numbering?fy=${fyId}`);
  };

  const refresh = () => {
    if (!selectedFyId) return;
    setError(null);
    setCompactResult(null);
    startTransition(async () => {
      const r = await getNumberingGapsAction(tenantId, selectedFyId);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setReport(r.data);
    });
  };

  const handleCompact = async () => {
    if (!selectedFyId || !report) return;
    const msg =
      `فشرده‌سازی شماره‌گذاری برای سال ${selectedFy?.name}؟\n\n` +
      `• فقط سندهای پیش‌نویس (draft) renumber می‌شوند\n` +
      `• سندهای دائم و موقت شماره‌شان ثابت می‌ماند\n` +
      `• این کار قابل بازگشت نیست\n\n` +
      `مطمئن هستید؟`;
    if (!await confirmAction(msg)) return;

    setError(null);
    setCompactResult(null);
    startTransition(async () => {
      const r = await compactNumberingAction(tenantId, selectedFyId);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setCompactResult(r.data);
      // refresh report
      const gr = await getNumberingGapsAction(tenantId, selectedFyId);
      if (gr.status === 'success') setReport(gr.data);
      router.refresh();
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            مدیریت شماره‌گذاری اسناد
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            بررسی شکاف‌های شماره‌گذاری و فشرده‌سازی
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/accounting/journal`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>
            بازگشت
          </Button>
        </Link>
      </div>

      {/* اطلاعات / راهنما */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-[var(--info-bg,#dbeafe)] shrink-0">
              <Sparkles size={18} className="text-[var(--info,#1e40af)]" />
            </div>
            <div className="text-sm text-[var(--text-secondary)] leading-relaxed">
              <p className="font-semibold text-[var(--text-primary)] mb-1">درباره شماره‌گذاری اسناد</p>
              <p>
                در روش استاندارد، شماره سندها پس از حذف یا ابطال <span className="font-semibold">ثابت</span>{' '}
                می‌ماند و گپ ایجاد می‌شود. این رفتار با استانداردهای حسابرسی هم‌خوان نیست.
              </p>
              <p className="mt-1">
                در صورت تمایل، می‌توانید با استفاده از دکمه «فشرده‌سازی» شماره سندهای{' '}
                <strong>پیش‌نویس</strong> را به‌صورت پیوسته شماره‌گذاری کنید. سندهای دائم و موقت تغییر نمی‌کنند.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* انتخاب دوره مالی */}
      <Card>
        <CardContent className="p-4">
          <label className="block text-xs text-[var(--text-tertiary)] mb-1.5">دوره مالی</label>
          <div className="relative max-w-md">
            <select
              value={selectedFyId}
              onChange={(e) => handleFyChange(e.target.value)}
              className="w-full h-10 px-3 pr-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm appearance-none focus:outline-none focus:border-[var(--text-primary)]"
            >
              {allYears.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name} ({formatIsoJalali(y.start_date)} → {formatIsoJalali(y.end_date)})
                  {y.status === 'closed' ? ' — بسته' : ''}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none"
            />
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      {compactResult && (
        <Alert variant="success">
          <div className="space-y-1">
            <p className="font-semibold flex items-center gap-2">
              <CheckCircle2 size={16} />
              فشرده‌سازی با موفقیت انجام شد
            </p>
            <ul className="text-xs space-y-0.5 mt-2">
              <li>تعداد سند renumber شده: <span className="font-semibold tabular-nums">{toFa(compactResult.renumbered)}</span></li>
              <li>تعداد سند skip شده (قفل‌شده): <span className="font-semibold tabular-nums">{toFa(compactResult.skipped_locked)}</span></li>
              <li>تعداد گپ‌های برطرف‌شده: <span className="font-semibold tabular-nums">{toFa(compactResult.gaps_removed)}</span></li>
              <li>شماره بعدی sequence: <span className="font-semibold tabular-nums">#{toFa(compactResult.new_seq_value)}</span></li>
            </ul>
          </div>
        </Alert>
      )}

      {/* گزارش گپ‌ها */}
      {report && (
        <>
          {/* خلاصه */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <SummaryCard
              icon={<FileText size={18} />}
              label="کل اسناد فعال"
              value={toFa(report.total_entries)}
              color="default"
            />
            <SummaryCard
              icon={<Hash size={18} />}
              label="بالاترین شماره"
              value={`#${toFa(report.highest_number)}`}
              color="default"
            />
            <SummaryCard
              icon={<AlertTriangle size={18} />}
              label="تعداد گپ‌ها"
              value={toFa(report.total_gaps)}
              color={report.total_gaps > 0 ? 'warning' : 'success'}
            />
            <SummaryCard
              icon={<Layers size={18} />}
              label="شماره‌های گم‌شده"
              value={toFa(report.total_missing_numbers)}
              color={report.total_missing_numbers > 0 ? 'warning' : 'success'}
            />
          </div>

          {/* لیست گپ‌ها */}
          <Card>
            <CardContent className="p-0">
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border-primary)]">
                <h3 className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <AlertTriangle size={16} />
                  گپ‌های شماره‌گذاری
                </h3>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    iconStart={<RefreshCw size={13} className={pending ? 'animate-spin' : ''} />}
                    onClick={refresh}
                    disabled={pending}
                  >
                    بازخوانی
                  </Button>
                  {report.total_gaps > 0 && !isClosed && (
                    <Button
                      variant="primary"
                      size="sm"
                      iconStart={<Sparkles size={13} />}
                      onClick={handleCompact}
                      loading={pending}
                    >
                      فشرده‌سازی
                    </Button>
                  )}
                </div>
              </div>

              {report.gaps.length === 0 ? (
                <div className="p-12 text-center">
                  <CheckCircle2 size={36} className="mx-auto text-[var(--success)] mb-3" />
                  <h3 className="font-semibold text-[var(--text-primary)] mb-1">شماره‌گذاری بدون گپ</h3>
                  <p className="text-sm text-[var(--text-secondary)]">
                    همه شماره سندها از ۱ تا {toFa(report.highest_number)} پیوسته هستند
                  </p>
                </div>
              ) : (
                <div>
                  {isClosed && (
                    <div className="p-3 m-4 mb-0 rounded-md bg-[var(--warning-bg,#fef3c7)] text-xs">
                      ⚠️ این دوره مالی بسته است. فشرده‌سازی مجاز نیست.
                    </div>
                  )}
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                      <tr>
                        <th className="px-4 py-2 text-start w-12">#</th>
                        <th className="px-4 py-2 text-start">محل گپ</th>
                        <th className="px-4 py-2 text-start">شماره‌های گم‌شده</th>
                        <th className="px-4 py-2 text-end w-24">تعداد</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.gaps.map((gap, i) => (
                        <tr key={i} className="border-t border-[var(--border-primary)]">
                          <td className="px-4 py-2.5 tabular-nums text-[var(--text-tertiary)]">
                            {toFa(i + 1)}
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="font-medium">{gap.label}</div>
                            <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
                              بین #{toFa(gap.start_after)} و #{toFa(gap.end_before)}
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex flex-wrap gap-1 max-w-md">
                              {gap.missing.slice(0, 10).map((n) => (
                                <Badge key={n} variant="warning">#{toFa(n)}</Badge>
                              ))}
                              {gap.missing.length > 10 && (
                                <Badge variant="default">+{toFa(gap.missing.length - 10)}</Badge>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums font-semibold">
                            {toFa(gap.count)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function SummaryCard({
  icon, label, value, color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: 'default' | 'warning' | 'success' | 'danger';
}) {
  const colorMap: Record<string, string> = {
    default: 'bg-[var(--bg-secondary)] text-[var(--text-primary)]',
    warning: 'bg-[var(--warning-bg,#fef3c7)] text-[var(--warning,#92400e)]',
    success: 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]',
    danger:  'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]',
  };
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg shrink-0 ${colorMap[color]}`}>
            {icon}
          </div>
          <div className="min-w-0">
            <div className="text-xs text-[var(--text-tertiary)] truncate">{label}</div>
            <div className="text-xl font-bold tabular-nums mt-0.5">{value}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
