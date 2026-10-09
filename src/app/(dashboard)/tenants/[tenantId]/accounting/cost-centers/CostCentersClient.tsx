'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Factory, Pencil, Plus, Trash2, Wrench, Building2, X } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input, Textarea } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import {
  createCostCenterAction,
  deleteCostCenterAction,
  updateCostCenterAction,
} from '@/features/accounting/actions';
import type { CostCenter, CostCenterType } from '@/features/accounting/api';

const fa = (s: string) => s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

/** سه نوع مرکز هزینه و نوع تفصیلی متناظرشان */
const TYPES: { type: CostCenterType; label: string; tafsili: string; icon: typeof Factory }[] = [
  { type: 'production', label: 'مراکز هزینه‌ی تولیدی', tafsili: '۳۲', icon: Factory },
  { type: 'non_production', label: 'مراکز هزینه‌ی غیرتولیدی', tafsili: '۳۱', icon: Building2 },
  { type: 'service', label: 'مراکز هزینه‌ی خدماتی', tafsili: '۳۳', icon: Wrench },
];
const TYPE_LABEL: Record<CostCenterType, string> = { production: 'تولیدی', non_production: 'غیرتولیدی', service: 'خدماتی' };

type Props = { tenantId: string; initial: CostCenter[] };

/**
 * مراکز هزینه — سه نوع؛ هر مرکز هنگام ساخت یک تفصیلی نوع‌دار می‌گیرد
 * (غیرتولیدی ۳۱، تولیدی ۳۲، خدماتی ۳۳) که در سند حسابداری با آن ثبت می‌شود.
 */
export function CostCentersClient({ tenantId, initial }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<CostCenter | { new: CostCenterType } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const remove = (c: CostCenter) =>
    start(async () => {
      if (!(await confirmAction(`مرکز هزینه‌ی «${c.name}» و تفصیلی آن (${fa(c.code)}) حذف شوند؟`, { danger: true, confirmLabel: 'حذف' }))) return;
      const r = await deleteCostCenterAction(tenantId, c.id);
      if (r.status === 'error') setError(r.message);
      else router.refresh();
    });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">مراکز هزینه</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          هر مرکز هزینه هنگام ساخت یک تفصیلی از نوع خودش می‌گیرد و در اسناد حسابداری با همان ثبت می‌شود.
        </p>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="grid gap-5 lg:grid-cols-3">
        {TYPES.map((t) => {
          const items = initial.filter((c) => c.center_type === t.type);
          return (
            <section key={t.type} className="overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))]">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-primary)] px-4 py-3">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]"><t.icon size={16} /> {t.label}</h2>
                  <p className="mt-0.5 text-xs text-[var(--text-tertiary)]">تفصیلی نوع {t.tafsili}</p>
                </div>
                <Button type="button" variant="ghost" size="sm" iconStart={<Plus size={14} />} onClick={() => setEditing({ new: t.type })}>
                  جدید
                </Button>
              </div>
              {items.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-[var(--text-tertiary)]">مرکزی تعریف نشده</p>
              ) : (
                <ul>
                  {items.map((c) => (
                    <li key={c.id} className={`group flex items-center gap-3 border-b border-[var(--border-primary)] px-4 py-2.5 last:border-0 ${c.is_active ? '' : 'opacity-50'}`}>
                      <span className="w-16 shrink-0 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{fa(c.code)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{c.name}</div>
                        {c.description && <div className="truncate text-xs text-[var(--text-tertiary)]">{c.description}</div>}
                      </div>
                      {!c.is_active && <Badge variant="default">غیرفعال</Badge>}
                      <div className="flex shrink-0 gap-0.5 opacity-40 group-hover:opacity-100">
                        <button type="button" aria-label="ویرایش" onClick={() => setEditing(c)}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"><Pencil size={14} /></button>
                        {!c.in_use && (
                          <button type="button" aria-label="حذف" onClick={() => remove(c)}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--danger)]"><Trash2 size={14} /></button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      {editing && (
        <CostCenterDialog
          tenantId={tenantId}
          center={'id' in editing ? editing : null}
          defaultType={'new' in editing ? editing.new : editing.center_type}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); router.refresh(); }}
        />
      )}
    </div>
  );
}

function CostCenterDialog({ tenantId, center, defaultType, onClose, onSaved }: {
  tenantId: string; center: CostCenter | null; defaultType: CostCenterType; onClose: () => void; onSaved: () => void;
}) {
  const [name, setName] = useState(center?.name ?? '');
  const [type, setType] = useState<CostCenterType>(center?.center_type ?? defaultType);
  const [description, setDescription] = useState(center?.description ?? '');
  const [active, setActive] = useState(center?.is_active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const typeLocked = !!center?.in_use;

  const save = () =>
    start(async () => {
      setError(null);
      const body = { name, center_type: type, description, is_active: active };
      const r = center ? await updateCostCenterAction(tenantId, center.id, body) : await createCostCenterAction(tenantId, body);
      if (r.status === 'error') setError(r.message);
      else onSaved();
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={onClose}>
      <div className="w-full max-w-md rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-4">
          <h2 className="text-base font-semibold">{center ? `ویرایش «${center.name}»` : 'مرکز هزینه‌ی جدید'}</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"><X size={18} /></button>
        </div>
        <div className="space-y-4 p-5">
          {error && <Alert variant="danger">{error}</Alert>}
          <FormField label="نوع" required hint={typeLocked ? 'تفصیلی این مرکز در سند آمده؛ نوع قابل تغییر نیست' : center ? 'با تغییر نوع، تفصیلی کد جدید همان نوع را می‌گیرد' : undefined}>
            <div className="grid grid-cols-3 gap-1 rounded-md bg-[var(--bg-secondary)] p-1">
              {TYPES.map((t) => (
                <button key={t.type} type="button" disabled={typeLocked} onClick={() => setType(t.type)}
                  className={`h-9 rounded text-sm disabled:cursor-not-allowed ${type === t.type ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
                  {TYPE_LABEL[t.type]}
                </button>
              ))}
            </div>
          </FormField>
          <FormField label="نام" required htmlFor="cc_name">
            <Input id="cc_name" value={name} onChange={(e) => setName(e.target.value)} autoFocus onKeyDown={(e) => e.key === 'Enter' && save()} />
          </FormField>
          <FormField label="توضیحات" htmlFor="cc_desc">
            <Textarea id="cc_desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>
          {center && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> فعال
            </label>
          )}
          {center && <p className="text-xs text-[var(--text-tertiary)]">کد تفصیلی: <span className="font-mono">{fa(center.code)}</span></p>}
          <div className="flex justify-end gap-2 border-t border-[var(--border-primary)] pt-4">
            <Button type="button" variant="ghost" onClick={onClose}>انصراف</Button>
            <Button type="button" variant="primary" loading={pending} disabled={!name.trim()} onClick={save}>ذخیره</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
