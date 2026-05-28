'use client';

import { useState, useTransition, useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Search, X } from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import {
  createFloatingSubAction, deleteFloatingSubAction, initialFormState,
} from '@/features/accounting/actions';
import { cn, toFa } from '@/lib/utils';
import type { DimensionType, FloatingSub } from '@/types/api';

type Props = {
  tenantId: string;
  initialTypes: DimensionType[];
  initialSubs: FloatingSub[];
};

export function FloatingSubsClient({ tenantId, initialTypes, initialSubs }: Props) {
  const router = useRouter();
  const [activeType, setActiveType] = useState<string | null>(initialTypes[0]?.id ?? null);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [pending, startTransition] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const action = createFloatingSubAction.bind(null, tenantId);
  const [formState, formAction, formPending] = useActionState(action, initialFormState);

  useEffect(() => {
    if (formState.ok) {
      setShowForm(false);
      router.refresh();
    }
  }, [formState.ok, router]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.key === 'F2' && activeType) {
        event.preventDefault();
        setShowForm(true);
      }
    };

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [activeType]);

  // فیلتر sub ها بر اساس نوع فعال + جستجو
  const filteredSubs = initialSubs.filter((s) => {
    if (activeType && s.dimension_type_id !== activeType) return false;
    if (search) {
      const lq = search.toLowerCase();
      return s.name.toLowerCase().includes(lq) || s.code.toLowerCase().includes(lq);
    }
    return true;
  });

  const handleDelete = (id: string) => {
    if (!confirm('آیا مطمئن هستید؟')) return;
    setDeleteError(null);
    startTransition(async () => {
      const result = await deleteFloatingSubAction(tenantId, id);
      if (result.status === 'success') {
        router.refresh();
      } else {
        setDeleteError(result.message ?? 'خطا در حذف');
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* tabs by dimension type */}
      <div className="flex flex-wrap gap-1.5 pb-2 border-b border-[var(--border-primary)]">
        {initialTypes.map((dt) => {
          const count = initialSubs.filter((s) => s.dimension_type_id === dt.id).length;
          const active = activeType === dt.id;
          return (
            <button
              key={dt.id}
              type="button"
              onClick={() => setActiveType(dt.id)}
              className={cn(
                'px-3 h-8 text-xs rounded-md transition-colors flex items-center gap-1.5',
                active
                  ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] font-medium'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
              )}
            >
              <span>{dt.name}</span>
              <span className="text-[var(--text-tertiary)] tabular-nums">{toFa(count)}</span>
            </button>
          );
        })}
      </div>

      {deleteError && (
        <Alert variant="danger" className="flex items-center justify-between gap-2">
          <span>{deleteError}</span>
          <button
            onClick={() => setDeleteError(null)}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] shrink-0"
            aria-label="بستن"
          >
            <X size={14} />
          </button>
        </Alert>
      )}

      <div className="flex items-center justify-between gap-2">
        <Input
          iconStart={<Search size={16} />}
          placeholder="جستجو..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <div className="group relative inline-flex">
          <Button
            variant="primary"
            size="sm"
            iconStart={<Plus size={14} />}
            onClick={() => setShowForm(!showForm)}
            aria-keyshortcuts="F2"
          >
            افزودن جدید
          </Button>
          <span className="pointer-events-none absolute end-0 top-full z-10 mt-1.5 whitespace-nowrap rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-secondary)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            میانبر: <kbd className="font-mono text-[10px]">F2</kbd>
          </span>
        </div>
      </div>

      {showForm && activeType && (
        <Card>
          <CardContent className="p-5">
            <FloatingSubForm
              activeType={activeType}
              formAction={formAction}
              formState={formState}
              formPending={formPending}
              onCancel={() => setShowForm(false)}
            />
          </CardContent>
        </Card>
      )}

      <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
        {filteredSubs.length === 0 ? (
          <div className="p-12 text-center text-sm text-[var(--text-tertiary)]">
            هیچ موردی یافت نشد
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-32">کد</th>
                <th className="px-3 py-2 text-start">نام</th>
                <th className="px-3 py-2 text-start">توضیحات</th>
                <th className="px-3 py-2 w-20">وضعیت</th>
                <th className="px-3 py-2 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {filteredSubs.map((s) => (
                <tr key={s.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                  <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                    {toFa(s.code)}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-primary)]">{s.name}</td>
                  <td className="px-3 py-2 text-[var(--text-secondary)] truncate max-w-xs">
                    {s.description || '—'}
                  </td>
                  <td className="px-3 py-2">
                    {s.is_active ? (
                      <Badge variant="success">فعال</Badge>
                    ) : (
                      <Badge variant="default">غیرفعال</Badge>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id)}
                      disabled={pending}
                      className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                      aria-label="حذف"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ─── فرم تفصیلی جدید با بخش پیشرفته قابل باز/بسته شدن ───
function FloatingSubForm({
  activeType,
  formAction,
  formState,
  formPending,
  onCancel,
}: {
  activeType: string;
  formAction: (formData: FormData) => void;
  formState: { ok: boolean; message?: string; fieldErrors?: Record<string, string> };
  formPending: boolean;
  onCancel: () => void;
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="dimension_type_id" value={activeType} />

      {formState.message && !formState.ok && (
        <Alert variant="danger">{formState.message}</Alert>
      )}

      <FormField
        label="نام تفصیلی"
        required
        htmlFor="fs_name"
        error={formState.fieldErrors?.name}
        hint="مثل: شرکت آلفا، احمد رضایی، پروژه ساختمان مرکزی"
      >
        <Input id="fs_name" name="name" placeholder="نام..." required autoFocus />
      </FormField>

      <FormField label="توضیحات" htmlFor="fs_description" hint="اختیاری">
        <Input id="fs_description" name="description" />
      </FormField>

      {/* بخش پیشرفته — فقط کد دستی */}
      <div className="border-t border-[var(--border-secondary)] pt-3">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex items-center gap-1.5 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <span className={`transition-transform ${showAdvanced ? 'rotate-90' : ''}`}>›</span>
          گزینه‌های پیشرفته
        </button>

        {showAdvanced && (
          <div className="mt-3 space-y-3 ps-3 border-r-2 border-[var(--border-secondary)]">
            <FormField
              label="کد دستی"
              htmlFor="fs_code"
              error={formState.fieldErrors?.code}
              hint="خالی بگذارید تا خودکار محاسبه شود"
            >
              <Input id="fs_code" name="code" placeholder="خودکار" />
            </FormField>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-secondary)]">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={formPending}>
          انصراف
        </Button>
        <Button type="submit" variant="primary" loading={formPending}>
          ذخیره
        </Button>
      </div>
    </form>
  );
}
