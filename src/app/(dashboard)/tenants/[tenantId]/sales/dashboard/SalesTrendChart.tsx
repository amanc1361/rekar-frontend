'use client';

import { useMemo } from 'react';
import type { SalesByPeriodRow } from '@/types/api';
import { formatNumber, toFa } from '@/lib/utils';

type Props = {
  rows: SalesByPeriodRow[];
};

/**
 * نمودار میله‌ای ساده با SVG محض — بدون نیاز به library.
 * هر میله نمایان‌گر مجموع فروش (subtotal - discount) در یک ماه است.
 */
export function SalesTrendChart({ rows }: Props) {
  // مرتب‌سازی بر اساس period (مثلاً '1403-01' < '1403-02')
  const sorted = useMemo(
    () => [...rows].sort((a, b) => a.period.localeCompare(b.period)),
    [rows],
  );

  // محاسبه‌ی مقادیر
  const data = useMemo(() => sorted.map((r) => {
    const subtotal = Number(r.subtotal);
    const discount = Number(r.discount);
    const tax = Number(r.tax);
    const net = subtotal - discount; // فروش خالص قبل از مالیات
    return {
      period: r.period,
      net,
      tax,
      total: net + tax,
      invoiceCount: r.invoice_count,
    };
  }), [sorted]);

  const max = useMemo(
    () => Math.max(...data.map((d) => d.total), 1),
    [data],
  );

  // اگر فقط یک point داریم، margin اضافه کن
  if (data.length === 0) {
    return <div className="text-sm text-center text-[var(--text-tertiary)] py-12">داده‌ای برای نمایش وجود ندارد</div>;
  }

  // ابعاد
  const WIDTH = 800;       // viewBox width
  const HEIGHT = 240;      // viewBox height
  const PADDING = { top: 20, right: 16, bottom: 36, left: 64 };
  const chartW = WIDTH - PADDING.left - PADDING.right;
  const chartH = HEIGHT - PADDING.top - PADDING.bottom;

  // فاصله بین میله‌ها
  const barCount = data.length;
  const barSpacing = chartW / barCount;
  const barWidth = Math.min(barSpacing * 0.6, 56);

  // ۵ خط شبکه افقی
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((p) => ({
    y: PADDING.top + chartH * (1 - p),
    value: max * p,
  }));

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-auto"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* خطوط شبکه و labels محور Y */}
        {gridLines.map((g, i) => (
          <g key={i}>
            <line
              x1={PADDING.left}
              x2={WIDTH - PADDING.right}
              y1={g.y}
              y2={g.y}
              stroke="var(--border-soft)"
              strokeDasharray={i === 0 ? '' : '2,3'}
              strokeWidth={i === 0 ? 1 : 0.5}
            />
            <text
              x={PADDING.left - 8}
              y={g.y + 4}
              textAnchor="end"
              fontSize="10"
              fill="var(--text-tertiary)"
            >
              {formatNumber(Math.round(g.value / 1_000_000))}م
            </text>
          </g>
        ))}

        {/* میله‌ها */}
        {data.map((d, i) => {
          const cx = PADDING.left + barSpacing * (i + 0.5);
          const x = cx - barWidth / 2;
          const totalH = (d.total / max) * chartH;
          const netH = (d.net / max) * chartH;
          const yTotal = PADDING.top + chartH - totalH;
          const yNet = PADDING.top + chartH - netH;

          return (
            <g key={d.period}>
              {/* میله‌ی total (شامل مالیات) — رنگ کمرنگ‌تر در پشت */}
              <rect
                x={x}
                y={yTotal}
                width={barWidth}
                height={totalH}
                fill="var(--brand-200, #bfdbfe)"
                rx={3}
              />
              {/* میله‌ی net (فروش خالص) — رنگ اصلی در جلو */}
              <rect
                x={x}
                y={yNet}
                width={barWidth}
                height={netH}
                fill="var(--brand-600, #2563eb)"
                rx={3}
              />

              {/* مقدار بالای میله */}
              {d.total > 0 && (
                <text
                  x={cx}
                  y={yTotal - 6}
                  textAnchor="middle"
                  fontSize="9"
                  fill="var(--text-secondary)"
                  fontWeight="600"
                >
                  {formatNumber(Math.round(d.total / 1_000_000))}م
                </text>
              )}

              {/* label محور X (period) */}
              <text
                x={cx}
                y={HEIGHT - PADDING.bottom + 16}
                textAnchor="middle"
                fontSize="10"
                fill="var(--text-tertiary)"
              >
                {formatPeriodLabel(d.period)}
              </text>

              {/* تعداد فاکتور (زیر period) */}
              <text
                x={cx}
                y={HEIGHT - PADDING.bottom + 28}
                textAnchor="middle"
                fontSize="9"
                fill="var(--text-tertiary)"
                opacity="0.7"
              >
                {toFa(d.invoiceCount)} فاکتور
              </text>
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="flex items-center justify-center gap-5 mt-3 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm" style={{ background: 'var(--brand-600, #2563eb)' }} />
          <span>فروش خالص (پس از تخفیف)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm" style={{ background: 'var(--brand-200, #bfdbfe)' }} />
          <span>با مالیات</span>
        </div>
      </div>
    </div>
  );
}

/**
 * period مثل '1403-01' → 'فروردین ۱۴۰۳'
 * در صورت ساختار متفاوت، fallback به نمایش خام.
 */
function formatPeriodLabel(period: string): string {
  const match = period.match(/^(\d{4})-(\d{2})$/);
  if (!match) return period;
  const year = match[1];
  const month = parseInt(match[2], 10);
  const monthNames = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
  ];
  if (month >= 1 && month <= 12) {
    return `${monthNames[month - 1]} ${toFa(year.slice(-2))}`;
  }
  return period;
}
