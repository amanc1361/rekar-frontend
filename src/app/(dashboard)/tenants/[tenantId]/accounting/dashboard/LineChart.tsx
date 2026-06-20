'use client';

import { useMemo } from 'react';
import { formatNumber, toFa } from '@/lib/utils';

type Series = {
  label: string;
  color: string;
  values: number[];
};

type Props = {
  labels: string[];
  series: Series[];
  height?: number;
  formatY?: (n: number) => string;
};

// چارت خطی SVG — برای روند ماهانه
export function LineChart({ labels, series, height = 200, formatY }: Props) {
  const { paths, points, gridLines, yMax, yMin, xCount } = useMemo(() => {
    const all = series.flatMap((s) => s.values);
    const max = Math.max(...all, 0);
    const min = Math.min(...all, 0);
    const range = max - min || 1;

    // padding بالا برای نمایش بهتر
    const yMaxPadded = max + range * 0.1;
    const yMinPadded = min < 0 ? min - range * 0.1 : 0;
    const yRange = yMaxPadded - yMinPadded || 1;

    const xCount = labels.length;
    const xStep = xCount > 1 ? 100 / (xCount - 1) : 0;

    const paths: { d: string; color: string; label: string }[] = [];
    const points: { x: number; y: number; color: string; value: number; label: string }[] = [];

    series.forEach((s) => {
      const coords = s.values.map((v, i) => {
        const x = i * xStep;
        const y = 100 - ((v - yMinPadded) / yRange) * 100;
        return { x, y };
      });
      const d = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
      paths.push({ d, color: s.color, label: s.label });
      coords.forEach((c, i) => {
        points.push({ x: c.x, y: c.y, color: s.color, value: s.values[i], label: labels[i] });
      });
    });

    // ۴ خط افقی شبکه
    const gridLines = [0, 25, 50, 75, 100];

    return { paths, points, gridLines, yMax: yMaxPadded, yMin: yMinPadded, xCount };
  }, [labels, series]);

  const fmt = formatY || ((n: number) => formatNumber(n));

  return (
    <div className="w-full" style={{ height }}>
      {/* Legend */}
      <div className="flex items-center gap-4 mb-2 flex-wrap">
        {series.map((s) => (
          <div key={s.label} className="flex items-center gap-1.5 text-xs">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: s.color }} />
            <span className="text-[var(--text-secondary)]">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="flex" style={{ height: height - 30 }}>
        {/* Y-axis labels */}
        <div className="flex flex-col justify-between text-xs text-[var(--text-tertiary)] pl-2 tabular-nums" style={{ minWidth: 60 }}>
          <span>{fmt(yMax)}</span>
          <span>{fmt(yMax - (yMax - yMin) * 0.25)}</span>
          <span>{fmt(yMax - (yMax - yMin) * 0.5)}</span>
          <span>{fmt(yMax - (yMax - yMin) * 0.75)}</span>
          <span>{fmt(yMin)}</span>
        </div>

        {/* SVG chart */}
        <div className="flex-1 relative">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
            {/* Grid lines */}
            {gridLines.map((y) => (
              <line
                key={y} x1="0" y1={y} x2="100" y2={y}
                stroke="currentColor" strokeWidth="0.15" className="text-[var(--border-primary)]"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {/* Zero line if applicable */}
            {yMin < 0 && yMax > 0 && (
              <line
                x1="0" y1={100 - ((-yMin) / (yMax - yMin)) * 100} x2="100" y2={100 - ((-yMin) / (yMax - yMin)) * 100}
                stroke="currentColor" strokeWidth="0.3" className="text-[var(--text-tertiary)]"
                vectorEffect="non-scaling-stroke"
              />
            )}
            {/* Paths */}
            {paths.map((p, i) => (
              <path
                key={i} d={p.d} fill="none" stroke={p.color} strokeWidth="0.4"
                vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"
              />
            ))}
            {/* Points */}
            {points.map((p, i) => (
              <circle
                key={i} cx={p.x} cy={p.y} r="0.6" fill={p.color}
                vectorEffect="non-scaling-stroke"
              >
                <title>{p.label}: {fmt(p.value)}</title>
              </circle>
            ))}
          </svg>
        </div>
      </div>

      {/* X-axis labels */}
      <div className="flex justify-between text-xs text-[var(--text-tertiary)] mt-1" style={{ paddingRight: 4, paddingLeft: 60 }}>
        {labels.map((l, i) => (
          <span key={i} style={{ width: 100 / xCount + '%' }} className="text-center">
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}
