'use client';

import { useMemo } from 'react';
import { formatNumber, toFa } from '@/lib/utils';

type Item = {
  label: string;
  value: number;
  color: string;
};

type Props = {
  items: Item[];
  size?: number;
};

// چارت دایره‌ای SVG — برای توزیع
export function DonutChart({ items, size = 180 }: Props) {
  const { segments, total } = useMemo(() => {
    const total = items.reduce((s, i) => s + i.value, 0) || 1;
    let startAngle = -Math.PI / 2; // شروع از بالا
    const segments = items.map((item) => {
      const fraction = item.value / total;
      const endAngle = startAngle + fraction * 2 * Math.PI;
      const largeArc = fraction > 0.5 ? 1 : 0;
      const x1 = 50 + 40 * Math.cos(startAngle);
      const y1 = 50 + 40 * Math.sin(startAngle);
      const x2 = 50 + 40 * Math.cos(endAngle);
      const y2 = 50 + 40 * Math.sin(endAngle);
      // inner radius برای donut
      const x3 = 50 + 24 * Math.cos(endAngle);
      const y3 = 50 + 24 * Math.sin(endAngle);
      const x4 = 50 + 24 * Math.cos(startAngle);
      const y4 = 50 + 24 * Math.sin(startAngle);

      const d = [
        `M ${x1} ${y1}`,
        `A 40 40 0 ${largeArc} 1 ${x2} ${y2}`,
        `L ${x3} ${y3}`,
        `A 24 24 0 ${largeArc} 0 ${x4} ${y4}`,
        'Z',
      ].join(' ');

      const seg = {
        d, color: item.color,
        label: item.label, value: item.value,
        percent: fraction * 100,
      };
      startAngle = endAngle;
      return seg;
    });
    return { segments, total };
  }, [items]);

  if (items.length === 0 || total === 0) {
    return (
      <div className="flex items-center justify-center text-sm text-[var(--text-tertiary)] py-8">
        داده‌ای نیست
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4 flex-wrap">
      <svg viewBox="0 0 100 100" style={{ width: size, height: size }} className="shrink-0">
        {segments.map((s, i) => (
          <path key={i} d={s.d} fill={s.color}>
            <title>{s.label}: {formatNumber(s.value)} ({toFa(s.percent.toFixed(1))}%)</title>
          </path>
        ))}
      </svg>

      <div className="space-y-1 flex-1 min-w-0">
        {items.map((item, i) => {
          const pct = (item.value / total) * 100;
          return (
            <div key={i} className="flex items-center gap-2 text-xs">
              <div className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
              <span className="flex-1 truncate text-[var(--text-secondary)]">{item.label}</span>
              <span className="tabular-nums font-semibold whitespace-nowrap">
                {toFa(pct.toFixed(1))}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
