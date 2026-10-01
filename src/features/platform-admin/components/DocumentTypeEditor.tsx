'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { AlertTriangle, CheckCircle2, Lock, Pencil, Plus, Power, ShieldCheck, Trash2 } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import {
  activateDocumentTypeAction,
  deactivateDocumentTypeAction,
  deleteTemplateLineAction,
  saveContractAction,
  saveDocumentTypeAction,
  saveTemplateLineAction,
  validateDocumentTypeAction,
} from '../posting/actions';
import type {
  ContractField, DefaultChart, DetailSource, DocumentTypeDetail, PostingField, PostingSide, TemplateLine, ValidationIssue,
} from '../posting/types';
import { PostingDialog, STATUS_LABEL } from './PostingTemplatesWorkspace';

const fa = (s: string | number) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const SIDE_LABEL: Record<PostingSide, string> = { debit: 'بدهکار', credit: 'بستانکار' };
const DETAIL_LABEL: Record<DetailSource, string> = { none: 'بدون تفصیلی', fixed: 'تفصیلی ثابت', from_request: 'از درخواست ماژول' };

type Props = { detail: DocumentTypeDetail; fields: PostingField[]; chart: DefaultChart };

export function DocumentTypeEditor({ detail, fields, chart }: Props) {
  const router = useRouter();
  const d = detail.document_type;
  const locked = d.status === 'active';
  const [issues, setIssues] = useState<ValidationIssue[] | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();

  const validate = () =>
    start(async () => {
      setMessage(null);
      const r = await validateDocumentTypeAction(d.id);
      if (r.status === 'error') return setMessage({ kind: 'err', text: r.message });
      setIssues(r.data.issues);
      if (r.data.valid) setMessage({ kind: 'ok', text: 'قالب کامل و آماده‌ی فعال‌سازی است' });
    });

  const activate = () =>
    start(async () => {
      setMessage(null);
      const r = await activateDocumentTypeAction(d.id);
      if (r.status === 'error') return setMessage({ kind: 'err', text: r.message });
      setIssues(r.data.issues);
      if (r.data.activated) {
        setMessage({ kind: 'ok', text: 'قالب فعال شد و برای همه‌ی شرکت‌ها قابل استفاده است' });
        router.refresh();
      }
    });

  const deactivate = () =>
    start(async () => {
      if (!(await confirmAction('با غیرفعال‌سازی، ماژول‌هایی که از این قالب استفاده می‌کنند دیگر نمی‌توانند سند بزنند. ادامه می‌دهید؟', { danger: true, confirmLabel: 'غیرفعال کن' }))) return;
      const r = await deactivateDocumentTypeAction(d.id);
      if (r.status === 'error') setMessage({ kind: 'err', text: r.message });
      else router.refresh();
    });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))] p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-[var(--text-primary)]">{d.title}</h1>
            <Badge variant={STATUS_LABEL[d.status].variant}>{STATUS_LABEL[d.status].label}</Badge>
          </div>
          <p className="font-mono text-sm text-[var(--text-tertiary)]" dir="ltr">{d.code}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" iconStart={<ShieldCheck size={15} />} loading={pending} onClick={validate}>اعتبارسنجی</Button>
          {locked ? (
            <Button type="button" variant="secondary" iconStart={<Power size={15} />} disabled={pending} onClick={deactivate}>غیرفعال‌سازی</Button>
          ) : (
            <Button type="button" variant="primary" iconStart={<CheckCircle2 size={15} />} disabled={pending} onClick={activate}>فعال‌سازی</Button>
          )}
        </div>
      </div>

      {message && <Alert variant={message.kind === 'ok' ? 'success' : 'danger'}>{message.text}</Alert>}
      {issues && issues.length > 0 && (
        <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning)]/5 p-4">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <AlertTriangle size={16} className="text-[var(--warning)]" /> قالب کامل نیست ({fa(issues.length)} ایراد)
          </p>
          <ul className="list-inside list-disc space-y-1 text-sm text-[var(--text-secondary)]">
            {issues.map((is, i) => <li key={i}>{is.message}</li>)}
          </ul>
        </div>
      )}
      {locked && (
        <p className="flex items-center gap-2 rounded-lg bg-[var(--bg-secondary)] px-4 py-2.5 text-sm text-[var(--text-secondary)]">
          <Lock size={15} /> قالب فعال است؛ برای تغییر قرارداد یا ردیف‌ها اول غیرفعالش کنید. ویرایش عنوان و شرح مجاز است.
        </p>
      )}

      <InfoSection detail={detail} />
      <ContractSection docId={d.id} contract={detail.contract} fields={fields} locked={locked} />
      <LinesSection docId={d.id} lines={detail.lines} contract={detail.contract} chart={chart} locked={locked} />
    </div>
  );
}

function Section({ title, hint, action, children }: { title: string; hint?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-[var(--text-tertiary)]">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

// ── مشخصات ────────────────────────────────────────────────────────────

function InfoSection({ detail }: { detail: DocumentTypeDetail }) {
  const router = useRouter();
  const d = detail.document_type;
  const codeLocked = d.in_use || d.status !== 'draft';
  const [code, setCode] = useState(d.code);
  const [title, setTitle] = useState(d.title);
  const [desc, setDesc] = useState(d.description_template);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = code !== d.code || title !== d.title || desc !== d.description_template;

  const save = () =>
    start(async () => {
      const r = await saveDocumentTypeAction(d.id, { code, title, description_template: desc });
      if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
      setMsg({ kind: 'ok', text: 'ذخیره شد' });
      router.refresh();
    });

  return (
    <Section title="مشخصات">
      {msg && <Alert variant={msg.kind === 'ok' ? 'success' : 'danger'}>{msg.text}</Alert>}
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="کد قراردادی" htmlFor="i_code" hint={codeLocked ? 'پس از فعال‌سازی یا استفاده تغییر نمی‌کند' : undefined}>
          <Input id="i_code" dir="ltr" value={code} disabled={codeLocked} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        </FormField>
        <FormField label="عنوان" htmlFor="i_title">
          <Input id="i_title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </FormField>
      </div>
      <FormField label="قالب شرح سند" htmlFor="i_desc" hint="نشانگرها: {Title} {DocumentNumber} {ExtraDescription} {Meta:کلید}">
        <Input id="i_desc" value={desc} onChange={(e) => setDesc(e.target.value)} />
      </FormField>
      <div className="flex justify-end">
        <Button type="button" variant="primary" loading={pending} disabled={!dirty} onClick={save}>ذخیره‌ی مشخصات</Button>
      </div>
    </Section>
  );
}

// ── قرارداد ───────────────────────────────────────────────────────────

function ContractSection({ docId, contract, fields, locked }: { docId: string; contract: ContractField[]; fields: PostingField[]; locked: boolean }) {
  const router = useRouter();
  const [rows, setRows] = useState(contract);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(rows.map((r) => [r.field_id, r.is_required])) !== JSON.stringify(contract.map((r) => [r.field_id, r.is_required]));
  const available = fields.filter((f) => f.is_active && !rows.some((r) => r.field_id === f.id));

  const add = (id: string) => {
    const f = fields.find((x) => x.id === id);
    if (!f) return;
    setRows([...rows, { field_id: f.id, key: f.key, field_type: f.field_type, title: f.title, is_required: true, sequence: rows.length + 1 }]);
  };

  const save = () =>
    start(async () => {
      const r = await saveContractAction(docId, rows.map((x, i) => ({ field_id: x.field_id, is_required: x.is_required, sequence: i + 1 })));
      if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
      setMsg({ kind: 'ok', text: 'قرارداد ذخیره شد' });
      router.refresh();
    });

  return (
    <Section title="قرارداد" hint="فیلدهایی که ماژول مبدأ برای این نوع سند می‌فرستد. توسعه‌دهنده‌ی ماژول فقط از روی همین می‌فهمد چه بفرستد.">
      {msg && <Alert variant={msg.kind === 'ok' ? 'success' : 'danger'}>{msg.text}</Alert>}
      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[var(--border-primary)] p-4 text-center text-sm text-[var(--text-tertiary)]">هنوز فیلدی در قرارداد نیست</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[var(--border-primary)]">
          {rows.map((r) => (
            <div key={r.field_id} className="flex items-center gap-4 border-b border-[var(--border-primary)] px-4 py-2.5 text-sm last:border-0">
              <Badge variant={r.field_type === 'amount' ? 'info' : 'brand'}>{r.field_type === 'amount' ? 'مبلغ' : 'تفصیلی'}</Badge>
              <span className="w-56 shrink-0 font-mono text-[var(--text-secondary)]" dir="ltr">{r.key}</span>
              <span className="min-w-0 flex-1 truncate">{r.title}</span>
              <label className="flex shrink-0 items-center gap-1.5 text-xs">
                <input type="checkbox" checked={r.is_required} disabled={locked}
                  onChange={(e) => setRows(rows.map((x) => (x.field_id === r.field_id ? { ...x, is_required: e.target.checked } : x)))} />
                الزامی
              </label>
              {!locked && (
                <button type="button" aria-label="حذف از قرارداد" onClick={() => setRows(rows.filter((x) => x.field_id !== r.field_id))}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--danger)]">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {!locked && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-[18rem] flex-1">
            <CatalogSearch
              items={available.map((f) => ({ value: f.id, code: f.key, label: f.title, group: f.field_type === 'amount' ? 'مبالغ' : 'تفصیلی‌ها' }))}
              value=""
              onChange={(id) => id && add(id)}
              clearOnPick
              placeholder="+ افزودن فیلد از رجیستری — کلید یا عنوان را تایپ کنید"
            />
          </div>
          <Button type="button" variant="primary" className="ms-auto" loading={pending} disabled={!dirty} onClick={save}>ذخیره‌ی قرارداد</Button>
        </div>
      )}
    </Section>
  );
}

// ── ردیف‌های قالب ─────────────────────────────────────────────────────

function LinesSection({ docId, lines, contract, chart, locked }: {
  docId: string; lines: TemplateLine[]; contract: ContractField[]; chart: DefaultChart; locked: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<TemplateLine | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const remove = (l: TemplateLine) =>
    start(async () => {
      if (!(await confirmAction(`ردیف «${l.title}» حذف شود؟`, { danger: true, confirmLabel: 'حذف' }))) return;
      const r = await deleteTemplateLineAction(docId, l.id);
      if (r.status === 'error') setError(r.message);
      else router.refresh();
    });

  return (
    <Section
      title="ردیف‌های قالب"
      hint="هر ردیف: مبلغ کدام فیلد، بدهکار یا بستانکار، کدام حساب، و تفصیلی از کجا. ردیفی که مبلغش صفر باشد در سند ساخته نمی‌شود."
      action={!locked && (
        <Button type="button" variant="secondary" iconStart={<Plus size={15} />} disabled={contract.length === 0}
          title={contract.length === 0 ? 'اول قرارداد را تعریف کنید' : undefined} onClick={() => setEditing('new')}>
          ردیف جدید
        </Button>
      )}
    >
      {error && <Alert variant="danger">{error}</Alert>}
      {lines.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[var(--border-primary)] p-4 text-center text-sm text-[var(--text-tertiary)]">هنوز ردیفی تعریف نشده</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
              <tr>
                {['#', 'عنوان', 'طرف', 'مبلغ از', 'حساب (کل › معین)', 'تفصیلی', ''].map((h) => (
                  <th key={h} className="px-3 py-2.5 text-start font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id} className={`group border-t border-[var(--border-primary)] ${l.is_active ? '' : 'opacity-50'}`}>
                  <td className="px-3 py-2.5 tabular-nums text-[var(--text-tertiary)]">{fa(l.sequence)}</td>
                  <td className="px-3 py-2.5 font-medium">{l.title}</td>
                  <td className="px-3 py-2.5"><Badge variant={l.posting_side === 'debit' ? 'info' : 'warning'}>{SIDE_LABEL[l.posting_side]}</Badge></td>
                  <td className="px-3 py-2.5 font-mono text-xs" dir="ltr">{l.amount_key}</td>
                  <td className="px-3 py-2.5 text-xs">
                    {l.default_moen_code ? (
                      <span><span className="text-[var(--text-tertiary)]">{fa(l.default_kol_code)} {l.default_kol_name} ›</span> <b>{fa(l.default_moen_code)}</b> {l.default_moen_name}</span>
                    ) : <span className="text-[var(--danger)]">انتخاب نشده</span>}
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    {l.detail_source === 'fixed' ? `${fa(l.default_tafsili_code)} ${l.default_tafsili_name}` :
                      l.detail_source === 'from_request' ? <span className="font-mono" dir="ltr">{l.detail_key}</span> :
                      <span className="text-[var(--text-tertiary)]">—</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    {!locked && (
                      <div className="flex justify-end gap-0.5 opacity-40 group-hover:opacity-100">
                        <button type="button" onClick={() => setEditing(l)} aria-label="ویرایش"
                          className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"><Pencil size={14} /></button>
                        {!l.in_use && (
                          <button type="button" onClick={() => remove(l)} aria-label="حذف"
                            className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--danger)]"><Trash2 size={14} /></button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <LineDialog
          docId={docId}
          line={editing === 'new' ? null : editing}
          nextSequence={Math.max(0, ...lines.map((l) => l.sequence)) + 1}
          contract={contract}
          chart={chart}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); router.refresh(); }}
        />
      )}
    </Section>
  );
}

const selectCls = 'h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm';

function LineDialog({ docId, line, nextSequence, contract, chart, onClose, onSaved }: {
  docId: string; line: TemplateLine | null; nextSequence: number; contract: ContractField[]; chart: DefaultChart;
  onClose: () => void; onSaved: () => void;
}) {
  const amountFields = contract.filter((c) => c.field_type === 'amount');
  const detailFields = contract.filter((c) => c.field_type === 'detail');

  // درخت کاتالوگ: گروه › کل › معین
  // حساب‌ها بر اساس کد — برای مسیر «گروه › کل» و نام‌ها
  const tree = useMemo(() => ({ byCode: new Map(chart.accounts.map((a) => [a.Code, a])) }), [chart]);

  const [seq, setSeq] = useState(String(line?.sequence ?? nextSequence));
  const [title, setTitle] = useState(line?.title ?? '');
  const [amountField, setAmountField] = useState(line?.amount_field_id ?? amountFields[0]?.field_id ?? '');
  const [side, setSide] = useState<PostingSide>(line?.posting_side ?? 'debit');
  const [moen, setMoen] = useState(line?.default_moen_code ?? '');
  const [detailSource, setDetailSource] = useState<DetailSource>(line?.detail_source ?? 'none');
  const [tafsili, setTafsili] = useState(line?.default_tafsili_id ?? '');
  const [detailField, setDetailField] = useState(line?.detail_field_id ?? detailFields[0]?.field_id ?? '');
  const [desc, setDesc] = useState(line?.description_template ?? '');
  const [active, setActive] = useState(line?.is_active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // تفصیلی‌های قابل انتخاب: وابسته‌های همین معین، سپس نوع‌دارها
  const tafsiliOptions = useMemo(() => {
    const dep = chart.tafsilis.filter((t) => t.MoenCode === moen && moen);
    const typed = chart.tafsilis.filter((t) => !t.MoenCode);
    return { dep, typed };
  }, [chart, moen]);

  const groupName = (code: string | null | undefined) => (code ? tree.byCode.get(code)?.Name ?? '' : '');

  // همه‌ی معین‌ها با مسیر «گروه › کل» برای جست‌وجو با کد یا شرح
  const moenItems = useMemo<SearchItem[]>(() => chart.accounts.filter((a) => a.Level === 2).map((m) => {
    const kolCode = m.ParentCode ?? '';
    const groupCode = tree.byCode.get(kolCode)?.ParentCode ?? '';
    return { value: m.Code, code: m.Code, label: m.Name, group: `${fa(kolCode)} ${groupName(kolCode)} — ${groupName(groupCode)}` };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [chart, tree]);
  const tafsiliItems = useMemo<SearchItem[]>(() => [
    ...tafsiliOptions.dep.map((t) => ({ value: t.ID, code: t.Code, label: t.Name, group: 'وابسته به همین معین' })),
    ...tafsiliOptions.typed.map((t) => ({ value: t.ID, code: t.Code, label: t.Name, group: 'نوع‌دار' })),
  ], [tafsiliOptions]);

  const save = () =>
    start(async () => {
      setError(null);
      const r = await saveTemplateLineAction(docId, line?.id ?? null, {
        sequence: Number(seq) || nextSequence,
        title,
        amount_field_id: amountField,
        posting_side: side,
        default_moen_code: moen || null,
        detail_source: detailSource,
        default_tafsili_id: detailSource === 'fixed' ? tafsili || null : null,
        detail_field_id: detailSource === 'from_request' ? detailField || null : null,
        description_template: desc,
        is_active: active,
      });
      if (r.status === 'error') setError(r.message);
      else onSaved();
    });

  const segment = <T extends string>(value: T, options: [T, string][], onChange: (v: T) => void) => (
    <div className={`grid gap-1 rounded-md bg-[var(--bg-secondary)] p-1`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([v, label]) => (
        <button key={v} type="button" onClick={() => onChange(v)}
          className={`h-9 rounded text-sm ${value === v ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <PostingDialog title={line ? `ویرایش ردیف «${line.title}»` : 'ردیف جدید'} onClose={onClose}>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="grid grid-cols-[6rem_1fr] gap-3">
        <FormField label="ترتیب" htmlFor="l_seq">
          <Input id="l_seq" type="number" dir="ltr" min={1} value={seq} onChange={(e) => setSeq(e.target.value)} />
        </FormField>
        <FormField label="عنوان" required htmlFor="l_title">
          <Input id="l_title" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus={!line} />
        </FormField>
      </div>
      <FormField label="مبلغ از فیلد" required hint="کلید یا عنوان فیلد مبلغ قرارداد را تایپ کنید">
        <CatalogSearch items={amountFields.map((f) => ({ value: f.field_id, code: f.key, label: f.title }))} value={amountField} onChange={setAmountField} placeholder="مثلاً NET_SALES" />
      </FormField>
      <FormField label="طرف" required>{segment(side, [['debit', 'بدهکار'], ['credit', 'بستانکار']], setSide)}</FormField>

      <FormField label="حساب پیش‌فرض (معین)" required hint="کد یا بخشی از شرح را تایپ کنید؛ هر شرکت می‌تواند در تنظیمات خودش حساب دیگری بگذارد">
        <CatalogSearch items={moenItems} value={moen} onChange={(v) => { setMoen(v); setTafsili(''); }} placeholder="مثلاً ۱۰۲۰۱ یا صندوق" autoFocus={false} />
      </FormField>

      <FormField label="تفصیلی">
        {segment(detailSource, [['none', DETAIL_LABEL.none], ['fixed', DETAIL_LABEL.fixed], ['from_request', DETAIL_LABEL.from_request]], setDetailSource)}
      </FormField>
      {detailSource === 'fixed' && (
        <FormField label="تفصیلی ثابت" required hint="کد یا شرح را تایپ کنید؛ در هر شرکت با همین کد پیدا می‌شود">
          <CatalogSearch items={tafsiliItems} value={tafsili} onChange={setTafsili} placeholder="کد یا نام تفصیلی" />
        </FormField>
      )}
      {detailSource === 'from_request' && (
        <FormField label="کلید تفصیلی" required hint={detailFields.length === 0 ? 'قرارداد این نوع سند فیلد تفصیلی ندارد' : 'شناسه‌ی تفصیلی را ماژول مبدأ با این کلید می‌فرستد'}>
          <CatalogSearch items={detailFields.map((f) => ({ value: f.field_id, code: f.key, label: f.title }))} value={detailField} onChange={setDetailField} placeholder="مثلاً CUSTOMER" />
        </FormField>
      )}
      <FormField label="قالب شرح ردیف (اختیاری)" htmlFor="l_desc" hint="خالی = شرح سند. نشانگرها: {Title} {LineTitle} {DocumentNumber} {ExtraDescription} {Meta:کلید}">
        <Input id="l_desc" value={desc} onChange={(e) => setDesc(e.target.value)} />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> فعال
      </label>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>انصراف</Button>
        <Button type="button" variant="primary" loading={pending} disabled={!title.trim() || !amountField || !moen} onClick={save}>ذخیره</Button>
      </div>
    </PostingDialog>
  );
}

// ── جست‌وجوی قابل تایپ در کاتالوگ: با کد (از ابتدا) یا شرح (هر جا) ────────

type SearchItem = { value: string; code: string; label: string; hint?: string; /** عنوان گروه هنگام مرور (مثلاً «کل») */ group?: string };

/** ارقام فارسی/عربی ← لاتین؛ «ي/ك» عربی ← «ی/ک»؛ نیم‌فاصله ← فاصله */
const normalize = (s: string) => s
  .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
  .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ')
  .toLowerCase().trim();

function CatalogSearch({ items, value, onChange, placeholder, autoFocus, clearOnPick }: {
  items: SearchItem[]; value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean;
  /** پس از انتخاب، ورودی خالی شود (برای «افزودن» به فهرست) */
  clearOnPick?: boolean;
}) {
  const selected = items.find((i) => i.value === value);
  const [text, setText] = useState(selected ? `${fa(selected.code)} ${selected.label}` : '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  useEffect(() => { setText(selected ? `${fa(selected.code)} ${selected.label}` : ''); }, [selected?.value]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = normalize(text);
  const matches = useMemo(() => {
    // بدون سقف: همه‌ی موارد قابل مرورند (کاتالوگ چند صد مورد است)
    if (!q || (selected && text === `${fa(selected.code)} ${selected.label}`)) return items;
    const code = (i: SearchItem) => normalize(i.code);
    const byCode = items.filter((i) => code(i).startsWith(q));
    const rest = items.filter((i) => !code(i).startsWith(q) && (normalize(i.label).includes(q) || code(i).includes(q)));
    return [...byCode, ...rest];
  }, [items, q, selected, text]);

  const pick = (i: SearchItem) => {
    onChange(i.value);
    setText(clearOnPick ? '' : `${fa(i.code)} ${i.label}`);
    setOpen(false);
  };

  return (
    <div className="relative">
      <input
        type="text"
        value={text}
        autoFocus={autoFocus}
        placeholder={placeholder}
        onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0); if (value) onChange(''); }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') window.setTimeout(() => document.querySelector('[role=option][aria-selected=true]')?.scrollIntoView({ block: 'nearest' }), 0);
          if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, matches.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === 'Enter' && open && matches[active]) { e.preventDefault(); pick(matches[active]); }
          else if (e.key === 'Escape') setOpen(false);
        }}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        className={`h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm outline-none focus:border-[var(--color-brand-500)] ${
          value ? 'border-[var(--border-primary)]' : text ? 'border-[var(--warning)]' : 'border-[var(--border-primary)]'
        }`}
      />
      {open && (
        <div role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] py-1 shadow-lg">
          {matches.length === 0 ? (
            <p className="px-3 py-2 text-sm text-[var(--text-tertiary)]">موردی پیدا نشد</p>
          ) : matches.map((i, idx) => (
            <div key={i.value}>
            {i.group && i.group !== matches[idx - 1]?.group && (
              <div className="sticky top-0 bg-[var(--bg-secondary)] px-3 py-1 text-[11px] font-semibold text-[var(--text-tertiary)]">{i.group}</div>
            )}
            <button type="button" role="option" aria-selected={idx === active}
              onMouseDown={(e) => { e.preventDefault(); pick(i); }}
              onMouseEnter={() => setActive(idx)}
              className={`flex w-full items-baseline gap-3 px-3 py-2 text-start text-sm ${idx === active ? 'bg-[var(--bg-secondary)]' : ''}`}>
              <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-secondary)]" dir="ltr" style={{ minWidth: '4rem' }}>{/^\d+$/.test(i.code) ? fa(i.code) : i.code}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{i.label}</span>
              {i.hint && <span className="shrink-0 truncate text-xs text-[var(--text-tertiary)]">{i.hint}</span>}
            </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
