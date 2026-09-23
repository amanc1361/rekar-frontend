'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Button, Input } from '@/components/ui';

/** بازه‌ی تاریخ گزارش — در URL نگه داشته می‌شود تا قابل اشتراک باشد */
export function ReportRangeFilter({ from, to }: { from: string; to: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [f, setF] = useState(from);
  const [t, setT] = useState(to);

  const apply = () => {
    const q = new URLSearchParams();
    if (f) q.set('from', f);
    if (t) q.set('to', t);
    router.push(q.toString() ? `${pathname}?${q}` : pathname);
  };

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="text-xs text-[var(--text-tertiary)]">
        از
        <Input type="date" value={f} onChange={(e) => setF(e.target.value)} wrapperClassName="w-40" />
      </label>
      <label className="text-xs text-[var(--text-tertiary)]">
        تا
        <Input type="date" value={t} onChange={(e) => setT(e.target.value)} wrapperClassName="w-40" />
      </label>
      <Button type="button" size="sm" variant="secondary" onClick={apply}>اعمال</Button>
      {(from || to) && (
        <Button type="button" size="sm" variant="ghost" onClick={() => router.push(pathname)}>همه‌ی زمان‌ها</Button>
      )}
    </div>
  );
}
