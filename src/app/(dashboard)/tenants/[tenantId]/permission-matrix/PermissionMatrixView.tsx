'use client';

// ماتریس دسترسی: اعضا × ماژول‌ها — پوشش هر عضو در هر ماژول؛ اعمال گروهی روی یک ماژول (همه مجاز/همه ممنوع/پیش‌فرض نقش)

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { Alert, Badge, Card, CardContent, Input } from '@/components/ui';
import { cn, formatPhone, toFa } from '@/lib/utils';
import { setMemberPermissionsAction } from '@/features/rbac/actions';
import { getRoleDisplayName } from '@/features/rbac/helpers';
import type { Role } from '@/types/api';
import { applyModuleBulk, moduleKey, moduleLabel, moduleOrder } from '@/features/rbac/lib/modules';
import type { PermissionMatrixRow } from '@/features/rbac/api';
import type { Permission } from '@/types/api';

type Props = { tenantId: string; matrix: PermissionMatrixRow[]; permissions: Permission[]; canManage: boolean; meId: string | null };

export function PermissionMatrixView({ tenantId, matrix, permissions, canManage, meId }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const modules = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const p of permissions) {
      const k = moduleKey(p.module_code);
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(p.code);
    }
    return [...m.entries()].sort((a, b) => moduleOrder(a[0]) - moduleOrder(b[0]));
  }, [permissions]);

  const rows = useMemo(() => {
    const q = search.trim();
    return matrix.filter((r) => !q || r.user_name.includes(q) || r.user_phone.includes(q) || r.roles.some((x) => x.name.includes(q)));
  }, [matrix, search]);

  const apply = (row: PermissionMatrixRow, codes: string[], mode: 'all' | 'none' | 'reset') => {
    setOpen(null);
    setError(null);
    const next = applyModuleBulk(row.direct_grants, row.direct_denies, codes, mode);
    start(async () => {
      const r = await setMemberPermissionsAction(tenantId, row.tenant_member_id, next.grants, next.denies);
      if (r.status === 'error') return setError(`${row.user_name}: ${r.message ?? 'خطا'}`);
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جست‌وجوی نام، تلفن یا نقش…" className="ps-9" aria-label="جست‌وجو" />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
          <Legend className="bg-[var(--success-bg)] text-[var(--success)]" label="کامل" />
          <Legend className="bg-[var(--warning-bg)] text-[var(--warning)]" label="بخشی" />
          <Legend className="bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]" label="بدون دسترسی" />
          <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[var(--color-brand-500)]" /> تغییر مستقیم روی عضو</span>
        </div>
      </div>
      {canManage && <p className="text-xs text-[var(--text-tertiary)]">روی هر خانه کلیک کنید تا همه‌ی دسترسی‌های آن ماژول را یک‌جا بدهید، بگیرید یا به پیش‌فرض نقش برگردانید.</p>}
      {error && <Alert variant="danger">{error}</Alert>}

      <Card><CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className={cn('w-full text-sm', pending && 'opacity-60')}>
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr>
                <th className="sticky start-0 z-10 bg-[var(--bg-secondary)] px-4 py-3 text-right font-medium">عضو</th>
                {modules.map(([m, codes]) => (
                  <th key={m} className="px-2 py-3 text-center font-medium whitespace-nowrap">{moduleLabel(m)}<span className="block text-[10px] font-normal">{toFa(codes.length)}</span></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const eff = new Set(row.effective_permissions);
                const direct = new Set([...row.direct_grants, ...row.direct_denies]);
                const locked = !canManage || row.is_owner || row.user_id === meId;
                return (
                  <tr key={row.tenant_member_id} className="border-t border-[var(--border-secondary)]">
                    <td className="sticky start-0 z-10 bg-[var(--bg-primary)] px-4 py-2.5">
                      <Link href={`/tenants/${tenantId}/members/${row.tenant_member_id}`} className="font-medium hover:underline">{row.user_name}</Link>
                      {row.is_owner && <Badge variant="brand" size="sm" className="ms-1">مالک</Badge>}
                      <p className="text-[11px] text-[var(--text-tertiary)]" dir="ltr">{formatPhone(row.user_phone)}</p>
                      {!row.is_owner && row.roles.length > 0 && <p className="text-[11px] text-[var(--text-secondary)]">{row.roles.map((r) => getRoleDisplayName(r as unknown as Role)).join('، ')}</p>}
                    </td>
                    {modules.map(([m, codes]) => {
                      const n = row.is_owner ? codes.length : codes.filter((c) => eff.has(c)).length;
                      const hasDirect = codes.some((c) => direct.has(c));
                      const key = `${row.tenant_member_id}:${m}`;
                      const tone = n === codes.length ? 'bg-[var(--success-bg)] text-[var(--success)]' : n > 0 ? 'bg-[var(--warning-bg)] text-[var(--warning)]' : 'bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]';
                      return (
                        <td key={m} className="relative px-1.5 py-2 text-center">
                          <button type="button" disabled={locked || pending} onClick={() => setOpen(open === key ? null : key)}
                            aria-label={`${moduleLabel(m)} — ${row.user_name}: ${n} از ${codes.length}`}
                            className={cn('relative inline-flex min-w-[3.5rem] justify-center rounded-md px-2 py-1 text-xs font-medium tabular-nums', tone, !locked && 'hover:ring-2 hover:ring-[var(--border-focus)]', locked && 'cursor-default')}>
                            {n === codes.length ? 'کامل' : n === 0 ? '—' : `${toFa(n)}/${toFa(codes.length)}`}
                            {hasDirect && <span className="absolute -top-1 -end-1 h-2 w-2 rounded-full bg-[var(--color-brand-500)]" />}
                          </button>
                          {open === key && (
                            <div className="absolute top-full start-1/2 z-20 mt-1 w-40 -translate-x-1/2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] py-1 text-start text-xs shadow-lg" role="menu">
                              <MenuItem onClick={() => apply(row, codes, 'all')}>همه مجاز</MenuItem>
                              <MenuItem onClick={() => apply(row, codes, 'none')}>همه ممنوع</MenuItem>
                              <MenuItem onClick={() => apply(row, codes, 'reset')} disabled={!hasDirect}>پیش‌فرض نقش</MenuItem>
                              <Link href={`/tenants/${tenantId}/members/${row.tenant_member_id}`} className="block px-3 py-1.5 hover:bg-[var(--interactive-hover)]">جزئیات…</Link>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="p-10 text-center text-sm text-[var(--text-tertiary)]">کاربری پیدا نشد</p>}
      </CardContent></Card>
    </div>
  );
}

function MenuItem({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="menuitem" disabled={disabled} onClick={onClick}
      className="block w-full px-3 py-1.5 text-start hover:bg-[var(--interactive-hover)] disabled:opacity-40">{children}</button>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return <span className="inline-flex items-center gap-1"><span className={cn('h-3 w-5 rounded', className)} />{label}</span>;
}
