'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Search, CheckSquare, X, Minus, Plus, ChevronLeft,
  BookOpen, Package, Receipt, Users as UsersIcon, Settings, Shield, ListChecks, Factory, BadgeDollarSign,
} from 'lucide-react';
import {
  Avatar, Badge, Card, CardContent, Input,
} from '@/components/ui';
import { permissionDisplay } from '@/features/rbac/helpers';
import { cn, formatPhone } from '@/lib/utils';
import type { PermissionMatrixRow } from '@/features/rbac/api';
import type { Permission } from '@/types/api';

type ModuleInfo = { label: string; icon: typeof BookOpen; color: string };
const MODULES: Record<string, ModuleInfo> = {
  acc:    { label: 'حسابداری', icon: BookOpen, color: 'text-blue-600 bg-blue-50' },
  inv:    { label: 'انبار',     icon: Package,  color: 'text-amber-600 bg-amber-50' },
  sales:  { label: 'فروش',      icon: Receipt,  color: 'text-emerald-600 bg-emerald-50' },
  prd:    { label: 'تولید',     icon: Factory,  color: 'text-orange-600 bg-orange-50' },
  pay:    { label: 'حقوق و دستمزد', icon: BadgeDollarSign, color: 'text-green-600 bg-green-50' },
  tenant: { label: 'شرکت',      icon: Settings, color: 'text-purple-600 bg-purple-50' },
  user:   { label: 'کاربر',     icon: UsersIcon, color: 'text-pink-600 bg-pink-50' },
  rbac:   { label: 'دسترسی',    icon: Shield,   color: 'text-cyan-600 bg-cyan-50' },
};
const neutralModuleColor = 'text-[var(--text-secondary)] bg-[var(--bg-tertiary)]';
Object.assign(MODULES, {
  acc: { label: 'حسابداری', icon: BookOpen, color: neutralModuleColor },
  accounting: { label: 'حسابداری', icon: BookOpen, color: neutralModuleColor },
  inv: { label: 'انبار', icon: Package, color: neutralModuleColor },
  inventory: { label: 'انبار', icon: Package, color: neutralModuleColor },
  sales: { label: 'فروش', icon: Receipt, color: neutralModuleColor },
  sal: { label: 'فروش', icon: Receipt, color: neutralModuleColor },
  purchases: { label: 'خرید', icon: Receipt, color: neutralModuleColor },
  purchase: { label: 'خرید', icon: Receipt, color: neutralModuleColor },
  treasury: { label: 'خزانه‌داری', icon: Receipt, color: neutralModuleColor },
  csh: { label: 'خزانه‌داری', icon: Receipt, color: neutralModuleColor },
  cash: { label: 'خزانه‌داری', icon: Receipt, color: neutralModuleColor },
  prd: { label: 'تولید', icon: Factory, color: neutralModuleColor },
  manufacturing: { label: 'تولید', icon: Factory, color: neutralModuleColor },
  pay: { label: 'حقوق و دستمزد', icon: BadgeDollarSign, color: neutralModuleColor },
  payroll: { label: 'حقوق و دستمزد', icon: BadgeDollarSign, color: neutralModuleColor },
  moadian: { label: 'مودیان', icon: Receipt, color: neutralModuleColor },
  subscription: { label: 'اشتراک', icon: Settings, color: neutralModuleColor },
  tenant: { label: 'شرکت', icon: Settings, color: neutralModuleColor },
  user: { label: 'کاربر', icon: UsersIcon, color: neutralModuleColor },
  admin: { label: 'مدیریت', icon: Settings, color: neutralModuleColor },
  rbac: { label: 'دسترسی', icon: Shield, color: neutralModuleColor },
} satisfies Record<string, ModuleInfo>);

function getModuleInfo(code: string): ModuleInfo {
  return MODULES[code] ?? { label: code, icon: ListChecks, color: 'text-[var(--text-secondary)] bg-[var(--bg-tertiary)]' };
}

type Props = {
  tenantId: string;
  matrix: PermissionMatrixRow[];
  permissions: Permission[];
};

export function PermissionMatrixView({ tenantId, matrix, permissions }: Props) {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('all');

  const modules = useMemo(() => {
    const m = new Map<string, Permission[]>();
    for (const p of permissions) {
      const mod = p.module_code?.toLowerCase() || 'other';
      if (!m.has(mod)) m.set(mod, []);
      m.get(mod)!.push(p);
    }
    return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [permissions]);

  const filteredPermissions = useMemo(() => {
    if (moduleFilter === 'all') return permissions;
    return permissions.filter((p) => (p.module_code?.toLowerCase() || 'other') === moduleFilter);
  }, [permissions, moduleFilter]);

  const filteredMembers = useMemo(() => {
    if (!search) return matrix;
    const lower = search.toLowerCase();
    return matrix.filter((m) =>
      m.user_name.toLowerCase().includes(lower) ||
      m.user_phone.includes(search) ||
      m.email.toLowerCase().includes(lower)
    );
  }, [matrix, search]);

  const getPermStatus = (row: PermissionMatrixRow, code: string): 'owner' | 'grant' | 'deny' | 'role' | 'none' => {
    if (row.is_owner) return 'owner';
    if (row.direct_denies.includes(code)) return 'deny';
    if (row.direct_grants.includes(code)) return 'grant';
    if (row.effective_permissions.includes(code)) return 'role';
    return 'none';
  };

  // Stats
  const ownerCount = matrix.filter((m) => m.is_owner).length;
  const memberCount = matrix.length - ownerCount;

  return (
    <div className="space-y-4 animate-in">
      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="مالکان" value={ownerCount} icon={Shield} color="text-[var(--color-brand-600)]" bgColor="bg-[var(--color-brand-50)]" />
        <StatCard label="اعضا" value={memberCount} icon={UsersIcon} color="text-[var(--text-secondary)]" bgColor="bg-[var(--bg-tertiary)]" />
        <StatCard label="دسترسی‌های سیستم" value={permissions.length} icon={ListChecks} color="text-emerald-600" bgColor="bg-emerald-50" />
        <StatCard label="ماژول‌ها" value={modules.length} icon={Package} color="text-amber-600" bgColor="bg-amber-50" />
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-4 relative">
              <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجو نام، شماره موبایل یا ایمیل کاربر..."
                className="ps-10"
              />
            </div>

            <div className="md:col-span-8 flex items-center gap-2 overflow-x-auto -mx-1 px-1">
              <button
                type="button"
                onClick={() => setModuleFilter('all')}
                className={cn(
                  'shrink-0 h-9 px-3 text-xs rounded-md border transition-all flex items-center gap-1.5',
                  moduleFilter === 'all'
                    ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-50)] text-[var(--color-brand-700)] font-medium'
                    : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--border-secondary)]'
                )}
              >
                همه ({permissions.length})
              </button>
              {modules.map(([mod, perms]) => {
                const info = getModuleInfo(mod);
                const Icon = info.icon;
                return (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => setModuleFilter(mod)}
                    className={cn(
                      'shrink-0 h-9 px-3 text-xs rounded-md border transition-all flex items-center gap-1.5',
                      moduleFilter === mod
                        ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-50)] text-[var(--color-brand-700)] font-medium'
                        : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--border-secondary)]'
                    )}
                  >
                    <Icon size={12} />
                    {info.label} ({perms.length})
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Legend */}
      <Card>
        <CardContent className="p-3 flex items-center gap-4 flex-wrap text-xs">
          <span className="text-[var(--text-tertiary)] font-medium uppercase tracking-wider text-[10px]">راهنما:</span>
          <LegendItem variant="role" label="از نقش" />
          <LegendItem variant="grant" label="اعطای مستقیم" />
          <LegendItem variant="deny" label="محدودیت صریح" />
          <LegendItem variant="owner" label="مالک" />
          <LegendItem variant="none" label="بدون دسترسی" />
        </CardContent>
      </Card>

      {/* Matrix */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[var(--bg-secondary)] sticky top-0 z-10">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="text-start px-4 py-3 sticky start-0 bg-[var(--bg-secondary)] border-e border-[var(--border-primary)] z-10 min-w-[240px]">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">کاربر</span>
                </th>
                {filteredPermissions.map((p) => {
                  return (
                    <th key={p.id} className="text-center px-2 py-3 min-w-[90px] max-w-[120px]">
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-[10px] text-[var(--text-secondary)] line-clamp-1">
                          {permissionDisplay(p)}
                        </span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={filteredPermissions.length + 1} className="text-center py-12 text-sm text-[var(--text-secondary)]">
                    کاربری پیدا نشد
                  </td>
                </tr>
              ) : filteredMembers.map((row) => (
                <tr key={row.tenant_member_id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)] group">
                  <td className="px-2 py-2 sticky start-0 bg-[var(--bg-primary)] group-hover:bg-[var(--interactive-hover)] border-e border-[var(--border-primary)] transition-colors">
                    <Link href={`/tenants/${tenantId}/members/${row.tenant_member_id}`} className="flex items-center gap-3 -mx-2 px-2 py-1.5 rounded-md hover:bg-[var(--bg-secondary)] transition-colors">
                      <Avatar name={row.user_name} size={36} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{row.user_name}</p>
                          {row.is_owner && <Badge variant="brand" size="sm">مالک</Badge>}
                        </div>
                        <p className="text-[10px] text-[var(--text-tertiary)] tabular-nums" dir="ltr">{formatPhone(row.user_phone)}</p>
                        {row.roles.length > 0 && !row.is_owner && (
                          <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                            {row.roles.slice(0, 3).map((r) => (
                              <span key={r.id} className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">{r.name}</span>
                            ))}
                            {row.roles.length > 3 && <span className="text-[10px] text-[var(--text-tertiary)]">+{row.roles.length - 3}</span>}
                          </div>
                        )}
                      </div>
                      <ChevronLeft size={14} className="text-[var(--text-tertiary)] shrink-0 group-hover:text-[var(--text-primary)] transition-colors" />
                    </Link>
                  </td>
                  {filteredPermissions.map((p) => {
                    const status = getPermStatus(row, p.code);
                    return (
                      <td key={p.id} className="text-center px-1 py-2">
                        <PermCell status={status} title={permissionDisplay(p)} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="text-xs text-[var(--text-tertiary)] text-center">
        {filteredMembers.length} کاربر × {filteredPermissions.length} دسترسی نمایش داده شده.
        برای مدیریت کاربر، روی نامش کلیک کنید.
      </p>
    </div>
  );
}

function StatCard({
  label, value, icon: Icon,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color?: string;
  bgColor?: string;
}) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
          <Icon size={18} />
        </div>
        <div>
          <p className="text-xs text-[var(--text-tertiary)]">{label}</p>
          <p className="text-xl font-bold text-[var(--text-primary)] tabular-nums">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function PermCell({ status, title }: { status: 'owner' | 'grant' | 'deny' | 'role' | 'none'; title: string }) {
  const variants: Record<typeof status, string> = {
    owner: 'bg-[var(--color-brand-500)] text-white shadow-sm',
    grant: 'bg-[var(--color-brand-100)] text-[var(--color-brand-700)] border border-[var(--color-brand-300)]',
    role:  'bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success-border)]',
    deny:  'bg-[var(--danger-bg)] text-[var(--danger)] border border-[var(--danger-border)]',
    none:  'text-[var(--text-tertiary)]',
  };

  const labels: Record<typeof status, string> = {
    owner: 'مالک — دسترسی کامل',
    grant: 'اعطای مستقیم',
    role: 'از نقش',
    deny: 'محدودیت صریح',
    none: 'بدون دسترسی',
  };

  const icons: Record<typeof status, React.ReactNode> = {
    owner: <CheckSquare size={12} />,
    grant: <Plus size={12} />,
    role:  <CheckSquare size={12} />,
    deny:  <Minus size={12} />,
    none:  <X size={11} className="opacity-25" />,
  };

  return (
    <div
      className={cn(
        'w-7 h-7 mx-auto rounded-md flex items-center justify-center transition-transform hover:scale-110',
        variants[status]
      )}
      title={`${title} — ${labels[status]}`}
    >
      {icons[status]}
    </div>
  );
}

function LegendItem({ variant, label }: { variant: 'role' | 'grant' | 'deny' | 'owner' | 'none'; label: string }) {
  const variants: Record<typeof variant, string> = {
    role: 'bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success-border)]',
    grant: 'bg-[var(--color-brand-100)] text-[var(--color-brand-700)] border border-[var(--color-brand-300)]',
    deny: 'bg-[var(--danger-bg)] text-[var(--danger)] border border-[var(--danger-border)]',
    owner: 'bg-[var(--color-brand-500)] text-white',
    none: 'text-[var(--text-tertiary)] opacity-50',
  };
  const icons: Record<typeof variant, React.ReactNode> = {
    role: <CheckSquare size={10} />,
    grant: <Plus size={10} />,
    deny: <Minus size={10} />,
    owner: <CheckSquare size={10} />,
    none: <X size={10} />,
  };
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn('w-5 h-5 rounded flex items-center justify-center', variants[variant])}>
        {icons[variant]}
      </span>
      <span className="text-[var(--text-secondary)]">{label}</span>
    </span>
  );
}
