'use client';

import { useRouter } from 'next/navigation';
import { toFa } from '@/lib/utils';

type Props = { tenantId: string; year: number };

export function YearSwitcher({ year }: Props) {
  const router = useRouter();
  const currentYear = 1404;
  const years = [currentYear - 1, currentYear, currentYear + 1];

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm text-[var(--text-tertiary)]">سال:</label>
      <select
        value={year}
        onChange={(e) => router.push(`?year=${e.target.value}`)}
        className="h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm tabular-nums"
      >
        {years.map((y) => (
          <option key={y} value={y}>{toFa(y)}</option>
        ))}
      </select>
    </div>
  );
}
