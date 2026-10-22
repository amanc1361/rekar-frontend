'use client';

import { useStorePath } from '@/features/store/workspace';

// فهرست قالب‌های چاپ: به تفکیک نوع سند و کاغذ؛ پیش‌فرض، ویرایش، کپی، حذف؛ ساخت قالب جدید از گالری قالب‌های آماده

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Copy, Pencil, Plus, Printer, Star, Trash2, X } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { formatDate } from '@/lib/utils';
import { createTemplateAction, deleteTemplateAction, setDefaultTemplateAction } from './actions';
import { CustomFieldsPanel } from '@/features/customfields/components';
import { normalizeConfig, PRESETS } from './presets';
import { DOC_TYPES, PAPERS, type DocType, type Paper, type PrintTemplate } from './types';

export function TemplatesManager({ tenantId, templates, canEdit }: { tenantId: string; templates: PrintTemplate[]; canEdit: boolean }) {
  const storePath = useStorePath(tenantId);
  const router = useRouter();
  const [docType, setDocType] = useState<DocType>('sale');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const list = useMemo(() => templates.filter((t) => t.doc_type === docType), [templates, docType]);
  const run = (fn: () => Promise<{ status: 'success' | 'error'; message?: string }>) => start(async () => {
    setError(null);
    const r = await fn();
    if (r.status === 'error') return setError(r.message ?? 'خطا');
    router.refresh();
  });
  const duplicate = (t: PrintTemplate) => run(async () => {
    const r = await createTemplateAction(tenantId, { doc_type: t.doc_type, paper: t.paper, name: `${t.name} (کپی)`, config: normalizeConfig(t.config) });
    return r.status === 'error' ? r : { status: 'success' as const };
  });
  const remove = async (t: PrintTemplate) => {
    if (await confirmAction(`قالب «${t.name}» حذف شود؟${t.is_default ? ' قالب دیگری از همین نوع پیش‌فرض می‌شود.' : ''}`)) run(() => deleteTemplateAction(tenantId, t.id));
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" className="inline-flex flex-wrap gap-0.5 rounded-lg bg-[var(--bg-secondary)] p-0.5">
          {DOC_TYPES.map((d) => {
            const n = templates.filter((t) => t.doc_type === d.key).length;
            return (
              <button key={d.key} role="tab" aria-selected={docType === d.key} onClick={() => setDocType(d.key)}
                className={`h-8 rounded-md px-3 text-sm ${docType === d.key ? 'bg-[var(--bg-primary)] font-semibold shadow-sm' : 'text-[var(--text-secondary)]'}`}>
                {d.label}{n > 0 && <span className="ms-1 text-xs text-[var(--text-tertiary)]">({n.toLocaleString('fa-IR')})</span>}
              </button>
            );
          })}
        </div>
        {canEdit && <Button className="ms-auto" onClick={() => setCreating(true)} iconStart={<Plus size={14} />}>قالب جدید</Button>}
      </div>
      {error && <Alert variant="danger">{error}</Alert>}

      {list.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center gap-3 p-10 text-center">
          <Printer size={28} className="text-[var(--text-tertiary)]" />
          <p className="text-sm">برای {DOC_TYPES.find((d) => d.key === docType)?.label} هنوز قالبی ندارید؛ چاپ با قالب رسمی استاندارد انجام می‌شود.</p>
          <p className="text-xs text-[var(--text-tertiary)]">از یک قالب آماده شروع کنید و لوگو، رنگ، ستون‌ها و بخش‌های فاکتور را مطابق کسب‌وکارتان تنظیم کنید.</p>
          {canEdit && <Button onClick={() => setCreating(true)} iconStart={<Plus size={14} />}>ساخت از قالب‌های آماده</Button>}
        </CardContent></Card>
      ) : (
        PAPERS.filter((p) => list.some((t) => t.paper === p.key)).map((p) => (
          <div key={p.key} className="space-y-2">
            <h2 className="text-sm font-semibold text-[var(--text-secondary)]">کاغذ {p.label}</h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {list.filter((t) => t.paper === p.key).map((t) => (
                <Card key={t.id} className={t.is_default ? 'border-[var(--success)]' : ''}><CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link href={storePath(`print-templates/${t.id}`)} className="font-semibold hover:underline">{t.name}</Link>
                      <p className="mt-0.5 text-xs text-[var(--text-tertiary)]">آخرین تغییر: {formatDate(t.updated_at)}</p>
                    </div>
                    {t.is_default ? <Badge size="sm" variant="success">پیش‌فرض چاپ</Badge> : null}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Link href={storePath(`print-templates/${t.id}`)}><Button size="sm" variant="outline" iconStart={<Pencil size={13} />}>{canEdit ? 'طراحی' : 'مشاهده'}</Button></Link>
                    {canEdit && !t.is_default && <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => setDefaultTemplateAction(tenantId, t.id))} iconStart={<Star size={13} />}>پیش‌فرض کن</Button>}
                    {canEdit && <Button size="sm" variant="ghost" disabled={pending} onClick={() => duplicate(t)} iconStart={<Copy size={13} />}>کپی</Button>}
                    {canEdit && <Button size="sm" variant="ghost" disabled={pending} onClick={() => remove(t)} iconStart={<Trash2 size={13} />}>حذف</Button>}
                  </div>
                </CardContent></Card>
              ))}
            </div>
          </div>
        ))
      )}
      <CustomFieldsPanel key={docType} tenantId={tenantId} docType={docType} docLabel={DOC_TYPES.find((d) => d.key === docType)?.label ?? ''} canEdit={canEdit} />
      {creating && <CreateDialog tenantId={tenantId} docType={docType} onClose={() => setCreating(false)} />}
    </div>
  );
}

function CreateDialog({ tenantId, docType: initial, onClose }: { tenantId: string; docType: DocType; onClose: () => void }) {
  const storePath = useStorePath(tenantId);
  const router = useRouter();
  const [docType, setDocType] = useState<DocType>(initial);
  const [paper, setPaper] = useState<Paper>('a4');
  const presets = PRESETS.filter((p) => p.papers.includes(paper));
  const [preset, setPreset] = useState(presets[0].key);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const choosePaper = (p: Paper) => { setPaper(p); setPreset(PRESETS.find((x) => x.papers.includes(p))!.key); };
  const create = () => start(async () => {
    const pr = PRESETS.find((p) => p.key === preset)!;
    const r = await createTemplateAction(tenantId, { doc_type: docType, paper, name: name.trim() || pr.name, config: pr.build() });
    if (r.status === 'error') return setError(r.message);
    router.push(storePath(`print-templates/${r.data.id}`));
  });
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16" role="dialog" aria-modal="true" aria-label="قالب جدید">
      <div className="w-full max-w-2xl rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-secondary)] px-5 py-3">
          <h2 className="text-sm font-semibold">قالب چاپ جدید</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="rounded p-1 hover:bg-[var(--interactive-hover)]"><X size={16} /></button>
        </div>
        <div className="space-y-4 p-5">
          {error && <Alert variant="danger">{error}</Alert>}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm"><span className="text-xs text-[var(--text-secondary)]">نوع سند</span>
              <select value={docType} onChange={(e) => setDocType(e.target.value as DocType)} className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2">
                {DOC_TYPES.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
              </select></label>
            <div className="space-y-1 text-sm"><span className="text-xs text-[var(--text-secondary)]">کاغذ</span>
              <div className="flex gap-1">{PAPERS.map((p) => (
                <button key={p.key} type="button" onClick={() => choosePaper(p.key)} aria-pressed={paper === p.key}
                  className={`h-9 flex-1 rounded-md border text-sm ${paper === p.key ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-50,transparent)] font-semibold' : 'border-[var(--border-primary)]'}`}>{p.label}</button>
              ))}</div></div>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-[var(--text-secondary)]">شروع از قالب آماده</span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {presets.map((p) => {
                const c = p.build();
                return (
                  <button key={p.key} type="button" onClick={() => setPreset(p.key)} aria-pressed={preset === p.key}
                    className={`rounded-lg border p-3 text-start ${preset === p.key ? 'border-[var(--color-brand-500)] ring-2 ring-[var(--border-focus)]' : 'border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]'}`}>
                    <div className="mb-2 h-14 overflow-hidden rounded border border-[var(--border-secondary)] bg-white p-1.5">
                      <div className="h-2 w-1/2 rounded" style={{ background: c.theme.accent }} />
                      <div className="mt-1 h-2 w-full rounded" style={{ background: c.theme.headBg }} />
                      <div className="mt-0.5 space-y-0.5">{[0, 1, 2].map((i) => <div key={i} className="h-1.5 w-full rounded-sm" style={{ background: c.theme.zebra && i % 2 ? '#f3f4f6' : '#fafafa', borderBottom: c.theme.grid === 'rows' ? '1px solid #e5e7eb' : 'none' }} />)}</div>
                    </div>
                    <div className="text-sm font-semibold">{p.name}</div>
                    <div className="mt-0.5 text-xs text-[var(--text-tertiary)]">{p.description}</div>
                  </button>
                );
              })}
            </div>
          </div>
          <label className="block space-y-1 text-sm"><span className="text-xs text-[var(--text-secondary)]">نام قالب</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={PRESETS.find((p) => p.key === preset)?.name}
              className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3" /></label>
          <div className="flex justify-end gap-2 border-t border-[var(--border-secondary)] pt-4">
            <Button variant="ghost" onClick={onClose}>انصراف</Button>
            <Button onClick={create} loading={pending}>ساخت و طراحی</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
