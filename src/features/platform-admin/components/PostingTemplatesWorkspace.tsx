'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ChevronLeft, Coins, FileStack, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input, Textarea } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import {
  deleteDocumentTypeAction,
  deletePostingFieldAction,
  saveDocumentTypeAction,
  savePostingFieldAction,
} from '../posting/actions';
import type { PostingDocumentType, PostingField, PostingStatus } from '../posting/types';

export const STATUS_LABEL: Record<PostingStatus, { label: string; variant: 'default' | 'success' | 'warning' }> = {
  draft: { label: 'پیش‌نویس', variant: 'default' },
  active: { label: 'فعال', variant: 'success' },
  inactive: { label: 'غیرفعال', variant: 'warning' },
};

/** دیالوگ ساده‌ی این بخش */
export function PostingDialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xl"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-4 p-5">{children}</div>
      </div>
    </div>
  );
}

type Props = { documentTypes: PostingDocumentType[]; fields: PostingField[] };

/**
 * قالب‌های ثبت سند حسابداری — مدیر پلتفرم.
 *
 * انواع سند (مثل SALE_INVOICE) و رجیستری فیلدها (AmountKey و DetailKey)
 * سراسری‌اند: یک‌بار تعریف و برای همه‌ی شرکت‌ها بدون کپی قابل استفاده‌اند.
 */
export function PostingTemplatesWorkspace({ documentTypes, fields }: Props) {
  const [tab, setTab] = useState<'types' | 'fields'>('types');
  return (
    <div className="space-y-5">
      <div className="flex gap-1 border-b border-[var(--border-primary)]">
        {[
          { key: 'types' as const, label: 'انواع سند', icon: FileStack, count: documentTypes.length },
          { key: 'fields' as const, label: 'فیلدهای ثبت', icon: Tag, count: fields.length },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm ${
              tab === t.key
                ? 'border-[var(--color-brand-600)] font-medium text-[var(--color-brand-600)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <t.icon size={15} /> {t.label}
            <span className="rounded bg-[var(--bg-secondary)] px-1.5 text-xs tabular-nums">{t.count.toLocaleString('fa-IR')}</span>
          </button>
        ))}
      </div>
      {tab === 'types' ? <DocumentTypes items={documentTypes} /> : <Fields items={fields} />}
    </div>
  );
}

// ── انواع سند ─────────────────────────────────────────────────────────

function DocumentTypes({ items }: { items: PostingDocumentType[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('بابت {Title} شماره {DocumentNumber} {ExtraDescription}');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const create = () =>
    start(async () => {
      setError(null);
      const r = await saveDocumentTypeAction(null, { code, title, description_template: desc });
      if (r.status === 'error') return setError(r.message);
      router.push(`/platform-admin/accounting-posting/${r.data.id}`);
    });

  // گروه‌بندی به ترتیب سرور (گروه، سپس کد)؛ بی‌گروه ← «سایر»
  const groups = items.reduce<{ title: string; items: PostingDocumentType[] }[]>((acc, d) => {
    const title = d.group_title || 'سایر';
    const last = acc[acc.length - 1];
    if (last && last.title === title) last.items.push(d);
    else acc.push({ title, items: [d] });
    return acc;
  }, []);

  const remove = (d: PostingDocumentType) =>
    start(async () => {
      if (!(await confirmAction(`نوع سند «${d.title}» حذف شود؟`, { danger: true, confirmLabel: 'حذف' }))) return;
      const r = await deleteDocumentTypeAction(d.id);
      if (r.status === 'error') setError(r.message);
      else router.refresh();
    });

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-tertiary)]">
          هر نوع سند یک قرارداد (فیلدهایی که ماژول می‌فرستد) و ردیف‌های قالب (کدام حساب بدهکار و بستانکار شود) دارد.
        </p>
        <Button type="button" variant="primary" iconStart={<Plus size={15} />} onClick={() => setCreating(true)}>
          نوع سند جدید
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-primary)] p-10 text-center text-sm text-[var(--text-tertiary)]">
          هنوز نوع سندی تعریف نشده است. سیستم بدون قالب هم کار می‌کند؛ اسناد دستی مستقل از قالب‌اند.
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g.title}>
              <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)]">
                {g.title}<span className="text-xs font-normal text-[var(--text-tertiary)]">{g.items.length.toLocaleString('fa-IR')} نوع سند</span>
              </h3>
        <div className="overflow-hidden rounded-xl border border-[var(--border-primary)]">
          {g.items.map((d) => (
            <div key={d.id} className="group flex items-center gap-4 border-b border-[var(--border-primary)] px-4 py-3 last:border-0 hover:bg-[var(--bg-secondary)]/50">
              <Link href={`/platform-admin/accounting-posting/${d.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                <span className="w-56 shrink-0 font-mono text-sm text-[var(--text-secondary)]" dir="ltr">{d.code}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--text-primary)]">{d.title}</span>
                <Badge variant={STATUS_LABEL[d.status].variant}>{STATUS_LABEL[d.status].label}</Badge>
                {d.in_use && <span className="text-xs text-[var(--text-tertiary)]">استفاده‌شده</span>}
                <ChevronLeft size={16} className="shrink-0 text-[var(--text-tertiary)]" />
              </Link>
              {!d.in_use && d.status === 'draft' && (
                <button
                  type="button"
                  onClick={() => remove(d)}
                  aria-label="حذف"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] opacity-40 hover:bg-[var(--interactive-hover)] hover:text-[var(--danger)] group-hover:opacity-100"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
            </section>
          ))}
        </div>
      )}

      {creating && (
        <PostingDialog title="نوع سند جدید" onClose={() => setCreating(false)}>
          {error && <Alert variant="danger">{error}</Alert>}
          <FormField label="کد قراردادی" required htmlFor="dt_code" hint="حروف لاتین بزرگ و زیرخط، مثل SALE_INVOICE — پس از استفاده تغییر نمی‌کند">
            <Input id="dt_code" dir="ltr" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoFocus />
          </FormField>
          <FormField label="عنوان" required htmlFor="dt_title">
            <Input id="dt_title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </FormField>
          <FormField label="قالب شرح سند" htmlFor="dt_desc" hint="نشانگرها: {Title} {DocumentNumber} {ExtraDescription} {Meta:کلید}">
            <Input id="dt_desc" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setCreating(false)}>انصراف</Button>
            <Button type="button" variant="primary" loading={pending} disabled={!code.trim() || !title.trim()} onClick={create}>
              ساخت و ادامه
            </Button>
          </div>
        </PostingDialog>
      )}
    </div>
  );
}

// ── رجیستری فیلدها ─────────────────────────────────────────────────────

function Fields({ items }: { items: PostingField[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<PostingField | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const remove = (f: PostingField) =>
    start(async () => {
      if (!(await confirmAction(`فیلد «${f.key}» حذف شود؟`, { danger: true, confirmLabel: 'حذف' }))) return;
      const r = await deletePostingFieldAction(f.id);
      if (r.status === 'error') setError(r.message);
      else router.refresh();
    });

  const groups: { type: 'amount' | 'detail'; label: string; hint: string }[] = [
    { type: 'amount', label: 'مبالغ (AmountKey)', hint: 'مقداری که ماژول مبدأ محاسبه و ارسال می‌کند؛ حسابداری آن را دوباره محاسبه نمی‌کند' },
    { type: 'detail', label: 'تفصیلی‌ها (DetailKey)', hint: 'تفصیلی‌ای که ماژول مبدأ مشخص می‌کند، مثل مشتری' },
  ];

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex justify-end">
        <Button type="button" variant="primary" iconStart={<Plus size={15} />} onClick={() => setEditing('new')}>
          فیلد جدید
        </Button>
      </div>
      {groups.map((g) => {
        const list = items.filter((f) => f.field_type === g.type);
        return (
          <div key={g.type} className="space-y-2">
            <div className="flex items-baseline gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                {g.type === 'amount' ? <Coins size={15} /> : <Tag size={15} />} {g.label}
              </h3>
              <span className="text-xs text-[var(--text-tertiary)]">{g.hint}</span>
            </div>
            {list.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[var(--border-primary)] p-4 text-center text-sm text-[var(--text-tertiary)]">تعریف نشده</p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[var(--border-primary)]">
                {list.map((f) => (
                  <div key={f.id} className={`group flex items-center gap-4 border-b border-[var(--border-primary)] px-4 py-2.5 text-sm last:border-0 ${f.is_active ? '' : 'opacity-50'}`}>
                    <span className="w-56 shrink-0 font-mono text-[var(--text-secondary)]" dir="ltr">{f.key}</span>
                    <span className="w-44 shrink-0 font-medium">{f.title}</span>
                    <span className="min-w-0 flex-1 truncate text-xs text-[var(--text-tertiary)]">{f.description}</span>
                    {f.in_use && <span className="shrink-0 text-xs text-[var(--text-tertiary)]">استفاده‌شده</span>}
                    <div className="flex shrink-0 gap-0.5 opacity-40 group-hover:opacity-100">
                      <button type="button" onClick={() => setEditing(f)} aria-label="ویرایش"
                        className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]">
                        <Pencil size={14} />
                      </button>
                      {!f.in_use && (
                        <button type="button" onClick={() => remove(f)} aria-label="حذف"
                          className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--danger)]">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {editing && (
        <FieldDialog
          field={editing === 'new' ? null : editing}
          pendingOuter={pending}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function FieldDialog({ field, onClose, onSaved }: { field: PostingField | null; pendingOuter: boolean; onClose: () => void; onSaved: () => void }) {
  const [key, setKey] = useState(field?.key ?? '');
  const [type, setType] = useState<'amount' | 'detail'>(field?.field_type ?? 'amount');
  const [title, setTitle] = useState(field?.title ?? '');
  const [desc, setDesc] = useState(field?.description ?? '');
  const [active, setActive] = useState(field?.is_active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const locked = !!field?.in_use;

  const save = () =>
    start(async () => {
      setError(null);
      const r = await savePostingFieldAction(field?.id ?? null, { key, field_type: type, title, description: desc, is_active: active });
      if (r.status === 'error') setError(r.message);
      else onSaved();
    });

  return (
    <PostingDialog title={field ? `ویرایش فیلد ${field.key}` : 'فیلد جدید'} onClose={onClose}>
      {error && <Alert variant="danger">{error}</Alert>}
      <FormField label="نوع" required>
        <div className="grid grid-cols-2 gap-1 rounded-md bg-[var(--bg-secondary)] p-1">
          {(['amount', 'detail'] as const).map((t) => (
            <button key={t} type="button" disabled={locked} onClick={() => setType(t)}
              className={`h-9 rounded text-sm disabled:cursor-not-allowed ${type === t ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
              {t === 'amount' ? 'مبلغ' : 'تفصیلی'}
            </button>
          ))}
        </div>
      </FormField>
      <FormField label="کلید" required htmlFor="f_key" hint={locked ? 'این فیلد استفاده شده؛ کلید و نوع تغییر نمی‌کنند' : 'حروف لاتین بزرگ و زیرخط، مثل VAT_AMOUNT یا CUSTOMER'}>
        <Input id="f_key" dir="ltr" value={key} disabled={locked} onChange={(e) => setKey(e.target.value.toUpperCase())} autoFocus={!field} />
      </FormField>
      <FormField label="عنوان" required htmlFor="f_title">
        <Input id="f_title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </FormField>
      <FormField label="توضیح برای توسعه‌دهنده‌ی ماژول" htmlFor="f_desc" hint="دقیق بنویسید: توسعه‌دهنده فقط از روی همین می‌فهمد چه مقداری بفرستد">
        <Textarea id="f_desc" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> فعال
      </label>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>انصراف</Button>
        <Button type="button" variant="primary" loading={pending} disabled={!key.trim() || !title.trim()} onClick={save}>ذخیره</Button>
      </div>
    </PostingDialog>
  );
}
