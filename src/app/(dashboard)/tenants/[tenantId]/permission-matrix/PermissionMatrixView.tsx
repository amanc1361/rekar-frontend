'use client';

// ماتریس دسترسی: اعضا × ماژول‌ها — پوشش هر عضو در هر ماژول؛ اعمال گروهی روی یک ماژول (همه مجاز/همه ممنوع/پیش‌فرض نقش)

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, Info, Search } from 'lucide-react';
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
  const [menu, setMenu] = useState<{ row: PermissionMatrixRow; module: string; codes: string[]; hasDirect: boolean; x: number; y: number } | null>(null);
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
    setMenu(null);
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
          <Legend className="bg-[var(--success-bg)] text-[var(--success)]" label="همه (کامل)" />
          <Legend className="bg-[var(--warning-bg)] text-[var(--warning)]" label="بخشی (تعداد/کل)" />
          <Legend className="bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]" label="بدون دسترسی" />
          <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[var(--color-brand-500)]" /> تغییر مستقیم روی عضو</span>
        </div>
      </div>
      {canManage && (
        <div className="flex items-center gap-2 rounded-md border border-[var(--info-border,var(--border-primary))] bg-[var(--info-bg,var(--bg-secondary))] px-3 py-2 text-sm">
          <Info size={16} className="shrink-0 text-[var(--info,var(--color-brand-500))]" />
          روی هر خانه‌ی جدول کلیک کنید تا همه‌ی دسترسی‌های آن ماژول را برای آن عضو یک‌جا بدهید، بگیرید یا به پیش‌فرض نقش برگردانید.
        </div>
      )}
      {error && <Alert variant="danger">{error}</Alert>}

      <Card><CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className={cn('w-full table-fixed text-sm', pending && 'opacity-60')}>
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr>
                <th className="sticky start-0 z-10 w-44 bg-[var(--bg-secondary)] px-3 py-3 text-right font-medium">عضو</th>
                {modules.map(([m, codes]) => (
                  <th key={m} className="px-1 py-3 text-center align-bottom font-medium leading-tight">{moduleLabel(m)}<span className="block text-[10px] font-normal">{toFa(codes.length)}</span></th>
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
                    <td className="sticky start-0 z-10 overflow-hidden bg-[var(--bg-primary)] px-3 py-2.5">
                      <Link href={`/tenants/${tenantId}/members/${row.tenant_member_id}`} title={row.user_name} className="block truncate font-medium hover:underline">{row.user_name}</Link>
                      {row.is_owner && <Badge variant="brand" size="sm" className="ms-1">مالک</Badge>}
                      <p className="text-[11px] text-[var(--text-tertiary)]" dir="ltr">{formatPhone(row.user_phone)}</p>
                      {!row.is_owner && row.roles.length > 0 && <p className="truncate text-[11px] text-[var(--text-secondary)]">{row.roles.map((r) => getRoleDisplayName(r as unknown as Role)).join('، ')}</p>}
                    </td>
                    {modules.map(([m, codes]) => {
                      const n = row.is_owner ? codes.length : codes.filter((c) => eff.has(c)).length;
                      const hasDirect = codes.some((c) => direct.has(c));
                      const tone = n === codes.length ? 'bg-[var(--success-bg)] text-[var(--success)] border-[var(--success-border,transparent)]'
                        : n > 0 ? 'bg-[var(--warning-bg)] text-[var(--warning)] border-[var(--warning-border,transparent)]'
                        : 'bg-[var(--bg-tertiary)] text-[var(--text-tertiary)] border-[var(--border-primary)]';
                      const label = n === codes.length ? 'همه' : n === 0 ? '—' : `${toFa(n)}/${toFa(codes.length)}`;
                      return (
                        <td key={m} className="px-1 py-2 text-center">
                          <button type="button" disabled={locked || pending} aria-haspopup={locked ? undefined : 'menu'}
                            title={locked ? undefined : 'برای تغییر دسترسی‌های این ماژول کلیک کنید'}
                            onClick={(e) => {
                              const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                              setMenu({ row, module: m, codes, hasDirect, x: r.left + r.width / 2, y: r.bottom + 4 });
                            }}
                            aria-label={`${moduleLabel(m)} — ${row.user_name}: ${n} از ${codes.length}`}
                            className={cn('relative inline-flex w-full items-center justify-center gap-0.5 rounded-md border px-0.5 py-1.5 text-xs font-medium tabular-nums transition-shadow',
                              tone, locked ? 'cursor-default' : 'cursor-pointer hover:shadow-md hover:ring-2 hover:ring-[var(--border-focus)]')}>
                            <span className="whitespace-nowrap">{label}</span>
                            {!locked && <ChevronDown size={10} className="shrink-0 opacity-60" />}
                            {hasDirect && <span className="absolute -top-1 -end-1 h-2 w-2 rounded-full bg-[var(--color-brand-500)]" title="تغییر مستقیم روی عضو" />}
                          </button>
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
        {menu && (
          <CellMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)} title={`${moduleLabel(menu.module)} — ${menu.row.user_name}`}>
            <MenuItem onClick={() => apply(menu.row, menu.codes, 'all')}>همه مجاز</MenuItem>
            <MenuItem onClick={() => apply(menu.row, menu.codes, 'none')}>همه ممنوع</MenuItem>
            <MenuItem onClick={() => apply(menu.row, menu.codes, 'reset')} disabled={!menu.hasDirect}>پیش‌فرض نقش</MenuItem>
            <Link href={`/tenants/${tenantId}/members/${menu.row.tenant_member_id}`} role="menuitem" className="block px-3 py-2 hover:bg-[var(--interactive-hover)]">جزئیات دسترسی‌ها…</Link>
          </CellMenu>
        )}
      </CardContent></Card>
    </div>
  );
}

/** منوی شناور روی همه‌چیز (پورتال)، زیر خانه‌ی کلیک‌شده؛ بستن با کلیک بیرون، Escape یا اسکرول */
function CellMenu({ x, y, title, onClose, children }: { x: number; y: number; title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  useEffect(() => {
    const el = ref.current;
    if (el) {
      const w = el.offsetWidth, h = el.offsetHeight;
      const left = Math.min(Math.max(8, x - w / 2), window.innerWidth - w - 8);
      const top = y + h > window.innerHeight - 8 ? Math.max(8, y - h - 40) : y;
      setPos({ left, top });
      el.querySelector<HTMLElement>('[role=menuitem]:not([disabled])')?.focus();
    }
    const close = (e: Event) => { if (!(e.target instanceof Node) || !ref.current?.contains(e.target)) onClose(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', close);
    window.addEventListener('scroll', onClose, true);
    window.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', close); window.removeEventListener('scroll', onClose, true); window.removeEventListener('keydown', key); };
  }, [x, y, onClose]);
  return createPortal(
    <div ref={ref} role="menu" aria-label={title} style={{ position: 'fixed', left: pos.left, top: pos.top }}
      className="z-[100] w-48 overflow-hidden rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] py-1 text-start text-sm shadow-xl">
      <p className="border-b border-[var(--border-secondary)] px-3 py-1.5 text-xs text-[var(--text-tertiary)]">{title}</p>
      {children}
    </div>,
    document.body,
  );
}

function MenuItem({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="menuitem" disabled={disabled} onClick={onClick}
      className="block w-full px-3 py-2 text-start hover:bg-[var(--interactive-hover)] focus:bg-[var(--interactive-hover)] focus:outline-none disabled:opacity-40">{children}</button>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return <span className="inline-flex items-center gap-1"><span className={cn('h-3 w-5 rounded', className)} />{label}</span>;
}
