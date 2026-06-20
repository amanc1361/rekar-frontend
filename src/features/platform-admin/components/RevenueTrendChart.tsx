'use client';

import { toFa } from '@/lib/utils';

type Props = {
  data: { month: string; revenue: number }[];
};

// نام ماه شمسی تقریبی بر اساس ماه میلادی برچسب (فقط برای نمایش محور)
const FA_MONTH_SHORT: Record<string, string> = {
  '01': 'دی', '02': 'بهمن', '03': 'اسفند', '04': 'فرو', '05': 'ارد', '06': 'خرد',
  '07': 'تیر', '08': 'مرد', '09': 'شهر', '10': 'مهر', '11': 'آبا', '12': 'آذر',
};

function monthLabel(ym: string): string {
  const mm = ym.split('-')[1] ?? '';
  return FA_MONTH_SHORT[mm] ?? ym;
}

function toToman(irr: number): string {
  return toFa(Math.round(irr / 10).toLocaleString('en-US'));
}

export function RevenueTrendChart({ data }: Props) {
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const hasAny = data.some((d) => d.revenue > 0);

  return (
    <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">روند درآمد ۶ ماه اخیر</h2>
        <span className="text-xs text-[var(--text-tertiary)]">به تومان</span>
      </div>

      {!hasAny ? (
        <div className="h-40 flex items-center justify-center text-sm text-[var(--text-tertiary)]">
          هنوز پرداختی ثبت نشده است
        </div>
      ) : (
        <div className="flex items-end justify-between gap-2 h-40">
          {data.map((d) => {
            const heightPct = Math.max((d.revenue / max) * 100, 2);
            return (
              <div key={d.month} className="flex-1 flex flex-col items-center justify-end h-full gap-2">
                <div className="w-full flex flex-col items-center justify-end flex-1">
                  <span className="text-[10px] text-[var(--text-tertiary)] mb-1 tabular-nums">
                    {d.revenue > 0 ? toToman(d.revenue) : ''}
                  </span>
                  <div
                    className="w-full max-w-[40px] rounded-t-md transition-all"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: 'var(--color-brand-500)',
                      minHeight: '4px',
                    }}
                    title={`${monthLabel(d.month)}: ${toToman(d.revenue)} تومان`}
                  />
                </div>
                <span className="text-[10px] text-[var(--text-secondary)]">{monthLabel(d.month)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
