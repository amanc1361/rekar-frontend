'use client';

import { useState, useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronLeft, Check, Save } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { cn, toFa } from '@/lib/utils';
import {
  MODULE_LABELS, permissionDisplay, groupPermissionsByModule,
} from '../helpers';
import { assignPermissionsAction } from '../actions';
import type { Permission } from '@/types/api';

type Props = {
  tenantId: string;
  roleId: string;
  allPermissions: Permission[];
  initialSelectedCodes: string[];
  isSystemRole: boolean;
};

/**
 * PermissionMatrix — جدول دسترسی‌ها با گروه‌بندی module
 *
 * ویژگی‌ها:
 *  - گروه‌بندی permissions بر اساس module
 *  - دکمه «همه» برای فعال/غیرفعال کردن کل یک module
 *  - dirty tracking — فقط وقتی تغییر هست دکمه save فعال است
 *  - برای نقش‌های سیستمی همه چیز disabled است
 *  - collapse/expand هر module
 */
export function PermissionMatrix({
  tenantId, roleId, allPermissions, initialSelectedCodes, isSystemRole,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(initialSelectedCodes)
  );
  const [initialSet] = useState<Set<string>>(
    () => new Set(initialSelectedCodes)
  );
  const [openModules, setOpenModules] = useState<Set<string>>(
    () => new Set(Object.keys(groupPermissionsByModule(allPermissions)))
  );
  const [message, setMessage] = useState<
    { type: 'success' | 'danger'; text: string } | null
  >(null);

  const grouped = groupPermissionsByModule(allPermissions);

  // dirty check
  const hasChanges = (() => {
    if (selected.size !== initialSet.size) return true;
    for (const c of selected) if (!initialSet.has(c)) return true;
    return false;
  })();

  const toggleOne = (code: string) => {
    if (isSystemRole) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const toggleModule = (moduleCode: string) => {
    if (isSystemRole) return;
    const modulePerms = grouped[moduleCode] ?? [];
    const allSelected = modulePerms.every((p) => selected.has(p.code));
    setSelected((prev) => {
      const next = new Set(prev);
      for (const p of modulePerms) {
        if (allSelected) next.delete(p.code);
        else next.add(p.code);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (isSystemRole) return;
    if (selected.size === allPermissions.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(allPermissions.map((p) => p.code)));
    }
  };

  const handleCollapse = (moduleCode: string) => {
    setOpenModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleCode)) next.delete(moduleCode);
      else next.add(moduleCode);
      return next;
    });
  };

  const handleSave = () => {
    setMessage(null);
    startTransition(async () => {
      const result = await assignPermissionsAction(
        tenantId,
        roleId,
        Array.from(selected)
      );
      if (result.status === 'success') {
        setMessage({ type: 'success', text: 'دسترسی‌ها با موفقیت ذخیره شد' });
        router.refresh();
      } else {
        setMessage({ type: 'danger', text: result.message ?? 'خطا در ذخیره' });
      }
    });
  };

  const moduleCodes = Object.keys(grouped).sort();

  return (
    <div className="space-y-4">
      {isSystemRole && (
        <Alert variant="info">
          این نقش سیستمی است و دسترسی‌های آن قابل تغییر نیست.
        </Alert>
      )}

      {message && (
        <Alert variant={message.type}>{message.text}</Alert>
      )}

      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
        <div className="text-sm text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)] tabular-nums">
            {toFa(selected.size)}
          </span>
          {' '}از{' '}
          <span className="tabular-nums">{toFa(allPermissions.length)}</span>{' '}
          دسترسی انتخاب شده
        </div>
        <div className="flex items-center gap-2">
          {!isSystemRole && (
            <Button variant="ghost" size="sm" onClick={toggleAll}>
              {selected.size === allPermissions.length ? 'حذف همه' : 'انتخاب همه'}
            </Button>
          )}
          {hasChanges && (
            <Button
              variant="primary"
              size="sm"
              iconStart={<Save size={14} />}
              onClick={handleSave}
              loading={pending}
            >
              ذخیره تغییرات
            </Button>
          )}
        </div>
      </div>

      {/* Module groups */}
      <div className="space-y-2">
        {moduleCodes.map((moduleCode) => {
          const perms = grouped[moduleCode];
          const moduleLabel = MODULE_LABELS[moduleCode] ?? moduleCode;
          const isOpen = openModules.has(moduleCode);
          const moduleSelected = perms.filter((p) => selected.has(p.code)).length;
          const allInModule = moduleSelected === perms.length;
          const someInModule = moduleSelected > 0 && moduleSelected < perms.length;

          return (
            <div
              key={moduleCode}
              className="rounded-md border border-[var(--border-primary)] overflow-hidden"
            >
              <div className="flex items-center gap-2 p-3 bg-[var(--bg-secondary)]">
                <button
                  type="button"
                  onClick={() => handleCollapse(moduleCode)}
                  className="w-6 h-6 flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  aria-label={isOpen ? 'بستن' : 'باز کردن'}
                >
                  {isOpen ? <ChevronDown size={14} /> : <ChevronLeft size={14} />}
                </button>
                <span className="text-sm font-medium text-[var(--text-primary)] flex-1">
                  {moduleLabel}
                </span>
                <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
                  {toFa(moduleSelected)}/{toFa(perms.length)}
                </span>
                {!isSystemRole && (
                  <button
                    type="button"
                    onClick={() => toggleModule(moduleCode)}
                    className={cn(
                      'px-2 h-7 text-xs rounded transition-colors',
                      allInModule
                        ? 'bg-[var(--success-bg)] text-[var(--success)]'
                        : someInModule
                        ? 'bg-[var(--warning-bg)] text-[var(--warning)]'
                        : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
                    )}
                  >
                    {allInModule ? 'همه فعال' : someInModule ? 'بعضی' : 'انتخاب همه'}
                  </button>
                )}
              </div>

              {isOpen && (
                <ul className="divide-y divide-[var(--border-primary)]">
                  {perms.map((p) => (
                    <li
                      key={p.code}
                      className={cn(
                        'flex items-center gap-3 px-4 py-2.5',
                        !isSystemRole && 'hover:bg-[var(--interactive-hover)] cursor-pointer'
                      )}
                      onClick={() => !isSystemRole && toggleOne(p.code)}
                    >
                      <div
                        className={cn(
                          'w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors',
                          selected.has(p.code)
                            ? 'bg-[var(--color-brand-500)] border-[var(--color-brand-500)] text-white'
                            : 'border-[var(--border-secondary)]',
                          isSystemRole && 'opacity-50'
                        )}
                      >
                        {selected.has(p.code) && <Check size={12} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-[var(--text-primary)]">
                          {permissionDisplay(p)}
                        </p>
                        {p.description && (
                          <p className="text-xs text-[var(--text-tertiary)] mt-0.5 truncate">
                            {p.description}
                          </p>
                        )}
                      </div>
                      <code className="text-xs font-mono text-[var(--text-tertiary)] shrink-0 hidden sm:inline">
                        {p.code}
                      </code>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
