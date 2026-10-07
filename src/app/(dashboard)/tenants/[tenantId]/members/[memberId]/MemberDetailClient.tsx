'use client';

import { useState, useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Shield, Users, ListChecks, Save, X, Plus, Minus, Eye,
  BookOpen, Package, Receipt, Settings, ChevronRight, AlertCircle,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Card, CardContent, Alert,
} from '@/components/ui';
import { cn, formatPhone, formatDate } from '@/lib/utils';
import {
  assignRolesToMemberAction,
  setMemberPermissionsAction,
} from '@/features/rbac/actions';
import type { Role, Permission, TenantMember } from '@/types/api';
import { moduleLabel, moduleOrder } from '@/features/rbac/lib/modules';

type Override = { permission_code: string; granted: boolean };

type Props = {
  tenantId: string;
  memberId: string;
  member: TenantMember;
  isOwnerOfTenant: boolean;
  roles: Role[];
  memberRoleIds: string[];
  permissions: Permission[];
  overrides: Override[];
  effectivePermissions: string[];
};

type Tab = 'roles' | 'permissions' | 'effective';

type ModuleInfo = { label: string; icon: typeof BookOpen; color: string };

const MODULE_ICONS: Record<string, typeof BookOpen> = { ACC: BookOpen, INV: Package, SAL: Receipt, STOREFRONT: Receipt, TENANT: Settings, TICKET: Users };

function getModuleInfo(code: string): ModuleInfo {
  return { label: moduleLabel(code), icon: MODULE_ICONS[code.toUpperCase()] ?? ListChecks, color: 'text-[var(--text-secondary)]' };
}

export function MemberDetailClient({
  tenantId, memberId, member, isOwnerOfTenant,
  roles, memberRoleIds, permissions, overrides, effectivePermissions,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<Tab>('roles');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [selectedRoleIds, setSelectedRoleIds] = useState<Set<string>>(new Set(memberRoleIds));
  const [permState, setPermState] = useState<Record<string, 'grant' | 'deny'>>(() => {
    const m: Record<string, 'grant' | 'deny'> = {};
    for (const o of overrides) {
      m[o.permission_code] = o.granted ? 'grant' : 'deny';
    }
    return m;
  });

  const permsByModule = useMemo(() => {
    const m = new Map<string, Permission[]>();
    for (const p of permissions) {
      const mod = (p.module_code || 'OTHER').toUpperCase();
      if (!m.has(mod)) m.set(mod, []);
      m.get(mod)!.push(p);
    }
    return Array.from(m.entries()).sort((a, b) => moduleOrder(a[0]) - moduleOrder(b[0]) || a[0].localeCompare(b[0]));
  }, [permissions]);

  const effectiveSet = useMemo(() => new Set(effectivePermissions), [effectivePermissions]);
  const memberIsOwner = member.is_owner;

  const handleSaveRoles = () => {
    setError(null); setSuccess(null);
    startTransition(async () => {
      const result = await assignRolesToMemberAction(tenantId, memberId, Array.from(selectedRoleIds));
      if (result.status === 'success') {
        setSuccess('نقش‌ها با موفقیت ذخیره شدند');
        router.refresh();
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const handleSavePermissions = () => {
    setError(null); setSuccess(null);
    const grants: string[] = [];
    const denies: string[] = [];
    for (const [code, state] of Object.entries(permState)) {
      if (state === 'grant') grants.push(code);
      else if (state === 'deny') denies.push(code);
    }
    startTransition(async () => {
      const result = await setMemberPermissionsAction(tenantId, memberId, grants, denies);
      if (result.status === 'success') {
        setSuccess('دسترسی‌های مستقیم با موفقیت ذخیره شدند');
        router.refresh();
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const cyclePermState = (code: string) => {
    setPermState((prev) => {
      const cur = prev[code];
      const next = { ...prev };
      if (cur === undefined) next[code] = 'grant';
      else if (cur === 'grant') next[code] = 'deny';
      else delete next[code];
      return next;
    });
  };

  // اعمال گروهی روی یک ماژول: همه مجاز / همه ممنوع / پیش‌فرض نقش (پاک کردن تغییرهای مستقیم همان ماژول)
  const setModuleState = (codes: string[], mode: 'all' | 'none' | 'reset') => {
    setPermState((prev) => {
      const next = { ...prev };
      for (const c of codes) {
        if (mode === 'all') next[c] = 'grant';
        else if (mode === 'none') next[c] = 'deny';
        else delete next[c];
      }
      return next;
    });
  };

  const overrideCount = Object.keys(permState).length;

  // Stats for hero
  const moduleCoverage = useMemo(() => {
    const result: Record<string, { granted: number; total: number }> = {};
    for (const [mod, perms] of permsByModule) {
      const granted = perms.filter((p) => effectiveSet.has(p.code)).length;
      result[mod] = { granted, total: perms.length };
    }
    return result;
  }, [permsByModule, effectiveSet]);

  const rolesHasChanges = useMemo(() => {
    if (selectedRoleIds.size !== memberRoleIds.length) return true;
    return Array.from(selectedRoleIds).some((id) => !memberRoleIds.includes(id));
  }, [selectedRoleIds, memberRoleIds]);

  const permsHasChanges = useMemo(() => {
    const origMap: Record<string, 'grant' | 'deny'> = {};
    for (const o of overrides) origMap[o.permission_code] = o.granted ? 'grant' : 'deny';
    const origKeys = Object.keys(origMap);
    const curKeys = Object.keys(permState);
    if (origKeys.length !== curKeys.length) return true;
    for (const k of curKeys) {
      if (origMap[k] !== permState[k]) return true;
    }
    return false;
  }, [permState, overrides]);

  return (
    <div className="animate-in">
      {/* ── Hero ─────────────────────────────────────────────────── */}
      <Card className="mb-6 overflow-hidden">
        <div className="h-24 bg-gradient-to-br from-[var(--color-brand-500)] via-[var(--color-brand-600)] to-[var(--color-brand-700)]" />
        <CardContent className="p-6 -mt-12">
          <div className="flex items-start gap-5 mb-5">
            <div className="ring-4 ring-[var(--bg-elevated)] rounded-full shrink-0">
              <Avatar name={member.full_name} src={member.avatar_url} size={80} />
            </div>
            <div className="flex-1 pt-12">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">{member.full_name}</h1>
                {memberIsOwner && <Badge variant="brand" dot>مالک شرکت</Badge>}
                {!member.is_active && <Badge variant="warning" dot>غیرفعال</Badge>}
              </div>
              <p className="text-sm text-[var(--text-secondary)] tabular-nums" dir="ltr">{formatPhone(member.phone)}</p>
              {member.email && (
                <p className="text-xs text-[var(--text-tertiary)] mt-0.5" dir="ltr">{member.email}</p>
              )}
              <p className="text-xs text-[var(--text-tertiary)] mt-1.5">عضو از {formatDate(member.joined_at)}</p>
            </div>
          </div>

          {!memberIsOwner && (
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3 pt-4 border-t border-[var(--border-primary)]">
              <StatCard
                label="نقش‌ها"
                value={memberRoleIds.length}
                icon={Shield}
                accent="text-[var(--color-brand-600)]"
              />
              <StatCard
                label="اعطای مستقیم"
                value={overrides.filter((o) => o.granted).length}
                icon={Plus}
                accent="text-[var(--success)]"
              />
              <StatCard
                label="محدودیت مستقیم"
                value={overrides.filter((o) => !o.granted).length}
                icon={Minus}
                accent="text-[var(--danger)]"
              />
              <StatCard
                label="دسترسی نهایی"
                value={effectivePermissions.length}
                icon={ListChecks}
                accent="text-[var(--text-primary)]"
              />
              {/* اضافه: درصد پوشش */}
              <div className="col-span-2 flex flex-col justify-center">
                <p className="text-[10px] text-[var(--text-tertiary)] uppercase tracking-wider mb-1.5">پوشش</p>
                <div className="h-2 w-full bg-[var(--bg-tertiary)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--color-brand-500)] transition-all duration-300"
                    style={{ width: `${permissions.length > 0 ? (effectivePermissions.length / permissions.length) * 100 : 0}%` }}
                  />
                </div>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums mt-1">
                  {effectivePermissions.length} از {permissions.length} ({permissions.length > 0 ? Math.round((effectivePermissions.length / permissions.length) * 100) : 0}٪)
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {error && <Alert variant="danger" className="mb-4">{error}</Alert>}
      {success && <Alert variant="success" className="mb-4">{success}</Alert>}

      {memberIsOwner ? (
        <Card className="bg-gradient-to-br from-[var(--color-brand-50)] to-[var(--bg-primary)]">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--color-brand-500)] to-[var(--color-brand-700)] flex items-center justify-center shrink-0 shadow-md">
                <Shield size={22} className="text-white" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">مالک شرکت</h2>
                <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed max-w-2xl">
                  مالک شرکت به‌صورت خودکار به <strong>تمام ماژول‌ها</strong> و <strong>تمام دسترسی‌ها</strong> دسترسی کامل دارد.
                  این کاربر را نمی‌توان از مالکیت سلب کرد یا نقشش را تغییر داد. تنها مالک می‌تواند مالکیت را به کاربر دیگری منتقل کند.
                </p>
                <div className="mt-4 flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
                  <ListChecks size={12} />
                  <span>{permissions.length} دسترسی فعال</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : !isOwnerOfTenant ? (
        <Alert variant="warning">
          تغییر نقش‌ها و دسترسی‌های اعضا با مالک شرکت یا مدیرِ دارای مجوز آن است.
          شما در حالت <strong>فقط خواندنی</strong> هستید.
        </Alert>
      ) : null}

      {!memberIsOwner && (
        <>
          {/* Coverage summary per module */}
          <div className="mt-6 mb-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-3">
              پوشش دسترسی بر اساس ماژول
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {permsByModule.map(([mod, perms]) => {
                const info = getModuleInfo(mod);
                const cov = moduleCoverage[mod];
                const pct = cov.total > 0 ? Math.round((cov.granted / cov.total) * 100) : 0;
                const Icon = info.icon;
                return (
                  <Card key={mod}>
                    <CardContent className="p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon size={14} className={info.color} />
                        <span className="text-xs font-medium text-[var(--text-primary)]">{info.label}</span>
                      </div>
                      <p className="text-lg font-bold tabular-nums text-[var(--text-primary)]">{cov.granted} <span className="text-xs font-normal text-[var(--text-tertiary)]">/{cov.total}</span></p>
                      <div className="h-1 bg-[var(--bg-tertiary)] rounded-full overflow-hidden mt-2">
                        <div
                          className={cn(
                            'h-full transition-all',
                            pct === 100 ? 'bg-[var(--success)]' : pct >= 50 ? 'bg-[var(--color-brand-500)]' : pct > 0 ? 'bg-[var(--warning)]' : 'bg-[var(--text-tertiary)] opacity-30'
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-[var(--border-primary)] mb-6">
            <div className="flex items-center gap-1">
              <TabButton active={tab === 'roles'} onClick={() => setTab('roles')} icon={Shield} count={selectedRoleIds.size} dirty={rolesHasChanges}>
                نقش‌ها
              </TabButton>
              <TabButton active={tab === 'permissions'} onClick={() => setTab('permissions')} icon={ListChecks} count={overrideCount} dirty={permsHasChanges}>
                دسترسی‌های مستقیم
              </TabButton>
              <TabButton active={tab === 'effective'} onClick={() => setTab('effective')} icon={Eye} count={effectivePermissions.length}>
                دسترسی نهایی
              </TabButton>
            </div>
          </div>

          {tab === 'roles' && (
            <RolesTab
              roles={roles}
              selectedRoleIds={selectedRoleIds}
              setSelectedRoleIds={setSelectedRoleIds}
              disabled={!isOwnerOfTenant || pending}
              onSave={handleSaveRoles}
              pending={pending}
              hasChanges={rolesHasChanges}
            />
          )}

          {tab === 'permissions' && (
            <PermissionsTab
              permsByModule={permsByModule}
              permState={permState}
              effectiveSet={effectiveSet}
              cyclePermState={cyclePermState}
            setModuleState={setModuleState}
              disabled={!isOwnerOfTenant || pending}
              onSave={handleSavePermissions}
              pending={pending}
              hasChanges={permsHasChanges}
            />
          )}

          {tab === 'effective' && (
            <EffectiveTab permsByModule={permsByModule} effectiveSet={effectiveSet} />
          )}
        </>
      )}
    </div>
  );
}

// ── Components ─────────────────────────────────────────────────────

function StatCard({
  label, value, icon: Icon, accent,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  accent: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-[var(--text-tertiary)] mb-1">
        <Icon size={11} />
        <p className="text-[10px] uppercase tracking-wider">{label}</p>
      </div>
      <p className={cn('text-xl font-bold tabular-nums', accent)}>{value}</p>
    </div>
  );
}

function TabButton({
  active, onClick, icon: Icon, count, dirty, children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ size?: number }>;
  count?: number;
  dirty?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 px-4 h-11 text-sm transition-all relative',
        active
          ? 'text-[var(--text-primary)] font-medium'
          : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]'
      )}
    >
      <Icon size={14} />
      <span>{children}</span>
      {typeof count === 'number' && (
        <span className={cn(
          'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[10px] rounded-full font-medium',
          active ? 'bg-[var(--color-brand-500)] text-white' : 'bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]'
        )}>
          {count}
        </span>
      )}
      {dirty && (
        <span className="w-1.5 h-1.5 bg-[var(--warning)] rounded-full" />
      )}
      {active && <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[var(--color-brand-500)] rounded-t-full" />}
    </button>
  );
}

// ── Roles Tab ──────────────────────────────────────────────────

function RolesTab({
  roles, selectedRoleIds, setSelectedRoleIds,
  disabled, onSave, pending, hasChanges,
}: {
  roles: Role[];
  selectedRoleIds: Set<string>;
  setSelectedRoleIds: (s: Set<string>) => void;
  disabled: boolean;
  onSave: () => void;
  pending: boolean;
  hasChanges: boolean;
}) {
  const toggle = (id: string) => {
    if (disabled) return;
    const next = new Set(selectedRoleIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedRoleIds(next);
  };

  return (
    <div className="space-y-4">
      <Alert variant="info">
        <p className="text-xs leading-relaxed">
          هر نقش مجموعه‌ای از دسترسی‌ها را شامل می‌شود.
          می‌توانید چند نقش به یک کاربر بدهید تا <strong>مجموعِ دسترسی‌های نقش‌ها</strong> به او اعطا شود.
        </p>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {roles.map((role) => {
          const isSelected = selectedRoleIds.has(role.id);
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => toggle(role.id)}
              disabled={disabled}
              className={cn(
                'group relative flex items-start gap-3 p-4 rounded-xl border-2 text-start transition-all',
                isSelected
                  ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-50)] shadow-sm'
                  : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)] bg-[var(--bg-elevated)]',
                disabled && 'opacity-60 cursor-not-allowed'
              )}
            >
              <div className={cn(
                'w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all',
                isSelected
                  ? 'bg-[var(--color-brand-500)] border-[var(--color-brand-500)] text-white'
                  : 'border-[var(--border-secondary)] bg-[var(--bg-primary)]'
              )}>
                {isSelected && (
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8L7 12L13 4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{role.name}</p>
                  {role.is_system && <Badge variant="default" size="sm">سیستمی</Badge>}
                </div>
                {role.description && (
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{role.description}</p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <FloatingActionBar visible={hasChanges && !disabled} pending={pending} onSave={onSave} label="ذخیره نقش‌ها" />
    </div>
  );
}

// ── Permissions Tab ────────────────────────────────────────────

function PermissionsTab({
  permsByModule, permState, effectiveSet, cyclePermState, setModuleState,
  disabled, onSave, pending, hasChanges,
}: {
  setModuleState: (codes: string[], mode: 'all' | 'none' | 'reset') => void;
  permsByModule: [string, Permission[]][];
  permState: Record<string, 'grant' | 'deny'>;
  effectiveSet: Set<string>;
  cyclePermState: (code: string) => void;
  disabled: boolean;
  onSave: () => void;
  pending: boolean;
  hasChanges: boolean;
}) {
  return (
    <div className="space-y-4">
      <Alert variant="info">
        <p className="text-xs leading-relaxed">
          این دسترسی‌ها <strong>مستقیماً روی کاربر</strong> اعمال می‌شوند، علاوه بر نقش‌هایش.
          روی هر دسترسی کلیک کنید تا چرخه ببینید:
          {' '}<span className="inline-flex items-center justify-center w-4 h-4 rounded bg-[var(--success)] text-white mx-1"><Plus size={10} /></span>
          <strong>اعطا</strong>
          {' '}→{' '}
          <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-[var(--danger)] text-white mx-1"><Minus size={10} /></span>
          <strong>محدودیت صریح</strong>
          {' '}→ پاک
        </p>
      </Alert>

      <div className="space-y-4">
        {permsByModule.map(([module, perms]) => {
          const info = getModuleInfo(module);
          const Icon = info.icon;
          return (
            <Card key={module}>
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-4">
                  <div className={cn('w-7 h-7 rounded-md bg-[var(--bg-tertiary)] flex items-center justify-center', info.color)}>
                    <Icon size={14} />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{info.label}</h3>
                  {!disabled && (
                    <div className="ms-auto flex items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setModuleState(perms.map((p) => p.code), 'all')}>همه مجاز</Button>
                      <Button size="sm" variant="ghost" onClick={() => setModuleState(perms.map((p) => p.code), 'none')}>همه ممنوع</Button>
                      <Button size="sm" variant="ghost" onClick={() => setModuleState(perms.map((p) => p.code), 'reset')}>پیش‌فرض نقش</Button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                  {perms.map((p) => {
                    const state = permState[p.code];
                    const inEffective = effectiveSet.has(p.code);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => cyclePermState(p.code)}
                        disabled={disabled}
                        className={cn(
                          'flex items-center gap-3 p-3 rounded-lg border text-start transition-all',
                          state === 'grant' && 'border-[var(--success-border)] bg-[var(--success-bg)]',
                          state === 'deny' && 'border-[var(--danger-border)] bg-[var(--danger-bg)]',
                          !state && 'border-[var(--border-primary)] hover:border-[var(--border-secondary)] bg-[var(--bg-elevated)]',
                          disabled && 'opacity-60 cursor-not-allowed'
                        )}
                      >
                        <div className={cn(
                          'w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-all',
                          state === 'grant' && 'bg-[var(--success)] text-white',
                          state === 'deny' && 'bg-[var(--danger)] text-white',
                          !state && 'bg-[var(--bg-tertiary)] text-[var(--text-tertiary)] border border-[var(--border-primary)]'
                        )}>
                          {state === 'grant' ? <Plus size={14} /> : state === 'deny' ? <Minus size={14} /> : null}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={cn(
                            'text-xs font-mono tabular-nums truncate mb-0.5',
                            state === 'grant' && 'text-[var(--success)]',
                            state === 'deny' && 'text-[var(--danger)]',
                            !state && 'text-[var(--text-secondary)]',
                          )} dir="ltr">{p.code}</p>
                          {p.description && (
                            <p className="text-[10px] text-[var(--text-tertiary)] truncate">{p.description}</p>
                          )}
                        </div>
                        {inEffective && !state && (
                          <Badge variant="default" size="sm">از نقش</Badge>
                        )}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <FloatingActionBar visible={hasChanges && !disabled} pending={pending} onSave={onSave} label="ذخیره دسترسی‌ها" />
    </div>
  );
}

// ── Effective Tab ──────────────────────────────────────────────

function EffectiveTab({
  permsByModule, effectiveSet,
}: {
  permsByModule: [string, Permission[]][];
  effectiveSet: Set<string>;
}) {
  return (
    <div className="space-y-4">
      <Alert variant="info">
        <p className="text-xs leading-relaxed">
          نمایش <strong>دسترسی‌های نهایی</strong> این کاربر — حاصل از نقش‌ها + اعطای مستقیم − محدودیت صریح.
          این دسترسی‌ها واقعاً در سیستم بررسی می‌شوند.
        </p>
      </Alert>

      <div className="space-y-3">
        {permsByModule.map(([module, perms]) => {
          const info = getModuleInfo(module);
          const Icon = info.icon;
          const grantedPerms = perms.filter((p) => effectiveSet.has(p.code));
          const totalCount = perms.length;
          const grantedCount = grantedPerms.length;
          const isAll = grantedCount === totalCount;
          const isNone = grantedCount === 0;
          const pct = totalCount > 0 ? Math.round((grantedCount / totalCount) * 100) : 0;

          return (
            <Card key={module}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4 gap-3">
                  <div className="flex items-center gap-2">
                    <div className={cn('w-7 h-7 rounded-md bg-[var(--bg-tertiary)] flex items-center justify-center', info.color)}>
                      <Icon size={14} />
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{info.label}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-1.5 bg-[var(--bg-tertiary)] rounded-full overflow-hidden">
                        <div
                          className={cn(
                            'h-full transition-all',
                            isAll ? 'bg-[var(--success)]' : pct >= 50 ? 'bg-[var(--color-brand-500)]' : pct > 0 ? 'bg-[var(--warning)]' : ''
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-[var(--text-tertiary)] tabular-nums w-16 text-end">
                        {grantedCount}/{totalCount}
                      </span>
                    </div>
                  </div>
                </div>

                {isNone ? (
                  <p className="text-xs text-[var(--text-tertiary)] py-2">هیچ دسترسی در این ماژول ندارد</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                    {perms.map((p) => {
                      const has = effectiveSet.has(p.code);
                      return (
                        <div
                          key={p.id}
                          className={cn(
                            'flex items-center gap-2 px-3 py-2 rounded-md text-xs',
                            has ? 'bg-[var(--success-bg)]' : 'bg-[var(--bg-tertiary)] opacity-60'
                          )}
                        >
                          {has ? (
                            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="text-[var(--success)] shrink-0">
                              <path d="M3 8L7 12L13 4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          ) : (
                            <X size={11} className="text-[var(--text-tertiary)] shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-mono tabular-nums truncate" dir="ltr">{p.code}</p>
                            {p.description && (
                              <p className="text-[10px] text-[var(--text-tertiary)] truncate">{p.description}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ── Floating action bar ────────────────────────────────────────

function FloatingActionBar({
  visible, pending, onSave, label,
}: {
  visible: boolean;
  pending: boolean;
  onSave: () => void;
  label: string;
}) {
  if (!visible) return null;
  return (
    <div className="sticky bottom-6 z-10 flex justify-center pt-4 animate-in">
      <div className="flex items-center gap-3 bg-[var(--bg-elevated)] border border-[var(--border-secondary)] rounded-xl px-4 py-3 shadow-lg">
        <div className="flex items-center gap-2">
          <AlertCircle size={14} className="text-[var(--warning)]" />
          <span className="text-xs text-[var(--text-secondary)]">تغییرات ذخیره‌نشده دارید</span>
        </div>
        <div className="w-px h-5 bg-[var(--border-primary)]" />
        <Button variant="primary" size="sm" iconStart={<Save size={14} />} onClick={onSave} loading={pending}>
          {label}
        </Button>
      </div>
    </div>
  );
}
