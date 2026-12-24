import { Skeleton } from '@/components/ui';

export default function LoadingTenants() {
  return (
    <div className="space-y-6" role="status" aria-label="در حال دریافت شرکت‌ها">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">مدیریت شرکت‌ها</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">در حال دریافت فهرست شرکت‌ها…</p>
      </div>
      <Skeleton className="h-10 w-full" />
      <div className="flex gap-3"><Skeleton className="h-10 w-36" /><Skeleton className="h-10 w-36" /></div>
      <div className="space-y-3">{[1, 2, 3, 4].map((row) => <Skeleton key={row} className="h-24 w-full" />)}</div>
    </div>
  );
}
