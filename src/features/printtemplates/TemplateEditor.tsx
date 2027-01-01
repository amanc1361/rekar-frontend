'use client';

import { useStorePath } from '@/features/store/workspace';

// قالب‌ساز بلوکی: تنظیمات در ستون کناری، پیش‌نمایش زندهٔ چندصفحه‌ای (همان موتور و صفحه‌بندی چاپ) در وسط.
// کاربر فقط «چه چیزی، با چه برچسب و ظاهری» را تعیین می‌کند؛ صفحه‌بندی، انتقال جمع‌ها و جای بلوک‌ها با موتور چاپ است.

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, ChevronDown, GripVertical, ImagePlus, RotateCcw, Save, Star, Trash2 } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { useClaimLocalShortcuts } from '@/components/keyboard/localShortcuts';
import { DocumentPreview, type PrintCompany, type PrintDoc } from '@/features/store/print/DocumentPrintSheets';
import { invoicePrintDoc, returnPrintDoc } from '@/features/store/print/builders';
import type { Invoice } from '@/features/store/invoices/types';
import type { Return } from '@/features/store/returns/types';
import type { Party } from '@/features/store/parties/types';
import { setDefaultTemplateAction, updateTemplateAction, listVariantAttributesAction } from './actions';
import { getFieldValuesAction, listFieldDefsAction, type CustomFieldDef } from '@/features/customfields/actions';
import { baseConfig, normalizeConfig, PRESETS, syncColumns, isTotalHidden, isVariantColumnKey } from './presets';
import { VariantColumnPicker } from './VariantColumnPicker';
import type { VariantAttributeChoice } from './types';
import { sampleDoc } from './sample';
import { BOTTOM_LABELS, DOC_TYPES, PAPERS, TEXT_BLOCKS, type BottomBlock, type PrintTemplate, type TemplateConfig } from './types';

export type RealSource =
  | { type: 'invoice'; kind: 'sale' | 'purchase' | 'proforma'; inv: Invoice; party: Party | null; balance: number | null }
  | { type: 'return'; kind: 'sale' | 'purchase'; r: Return; party: Party | null }
  | null;

type Props = { tenantId: string; template: PrintTemplate; company: PrintCompany | null; real: RealSource; canEdit: boolean };

const SWATCHES = ['#111111', '#1d4ed8', '#0f766e', '#7c3aed', '#b91c1c', '#c2410c', '#0369a1', '#374151'];
const HEAD_SWATCHES = ['#e8ebef', '#dbe7ff', '#d1fae5', '#ede9fe', '#fee2e2', '#ffedd5', '#e0f2fe', '#f3f4f6'];

/* eslint-disable @typescript-eslint/no-explicit-any */
export function TemplateEditor({ tenantId, template, company, real, canEdit }: Props) {
  const storePath = useStorePath(tenantId);
  const router = useRouter();
  const [name, setName] = useState(template.name);
  const [cfg, setCfg] = useState<TemplateConfig>(() => normalizeConfig(template.config));
  const [saved, setSaved] = useState(() => JSON.stringify({ n: template.name, c: normalizeConfig(template.config) }));
  const [isDefault, setIsDefault] = useState(template.is_default);
  const [tab, setTab] = useState<'blocks' | 'look' | 'receipt'>(template.paper === 'receipt' ? 'receipt' : 'blocks');
  const [source, setSource] = useState<'short' | 'long' | 'real'>(real ? 'real' : 'short');
  const [zoom, setZoom] = useState<'fit' | '0.75' | '1'>('fit');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify({ n: name, c: cfg }) !== saved;
  const receipt = template.paper === 'receipt';

  // فیلدهای اختصاصی: نمونه با عنوان‌های واقعی شرکت؛ سند واقعی با مقدارهای خودش
  const [defs, setDefs] = useState<CustomFieldDef[]>([]);
  const [realVals, setRealVals] = useState<Record<string, string>>({});
  useEffect(() => {
    listFieldDefsAction(tenantId, template.doc_type).then((r) => { if (r.status === 'success') setDefs(r.data.filter((d) => d.is_active)); });
    const rid = real ? (real.type === 'invoice' ? real.inv.id : real.r.id) : null;
    if (rid) getFieldValuesAction(tenantId, template.doc_type, rid).then((r) => { if (r.status === 'success') setRealVals(r.data); });
  }, [tenantId, template.doc_type, real]);
  const [attributes, setAttributes] = useState<VariantAttributeChoice[]>([]);
  const [attributesLoading, setAttributesLoading] = useState(true);
  const [attributesError, setAttributesError] = useState<string | null>(null);
  const [attributesRetry, setAttributesRetry] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setAttributesLoading(true); setAttributesError(null);
    listVariantAttributesAction(tenantId).then((r) => {
      if (cancelled) return;
      setAttributesLoading(false);
      if (r.status === 'error') { setAttributesError(r.message); return; }
      setAttributes(r.data);
    }).catch(() => { if (!cancelled) { setAttributesLoading(false); setAttributesError('دریافت ویژگی‌های گونه انجام نشد'); } });
    return () => { cancelled = true; };
  }, [tenantId, attributesRetry]);
  const SAMPLE_V = { text: 'نمونه', number: '۴۵۸۲۱', date: '۱۴۰۵/۰۷/۲۰' } as const;
  // داده‌ی پیش‌نمایش: نمونه‌ی کوتاه، نمونه‌ی چندصفحه‌ای یا آخرین سند واقعی (با همان سازنده‌ی چاپ)
  const baseDoc: PrintDoc<any> = useMemo(() => {
    if (source === 'real' && real) {
      return real.type === 'invoice' ? invoicePrintDoc(real.kind, real.inv, real.party, real.balance) : returnPrintDoc(real.kind, real.r, real.party);
    }
    return sampleDoc(template.doc_type, source === 'long' ? 40 : 4);
  }, [source, real, template.doc_type]);
  const doc: PrintDoc<any> = useMemo(() => {
    const custom = source === 'real'
      ? defs.filter((d) => realVals[d.id]).map((d) => ({ k: d.label, v: d.field_type === 'date' ? new Date(realVals[d.id]).toLocaleDateString('fa-IR') : realVals[d.id] }))
      : defs.map((d) => ({ k: d.label, v: SAMPLE_V[d.field_type] }));
    const next = custom.length ? { ...baseDoc, custom } : baseDoc;
    return source === 'real' ? next : { ...next, variantAttributes: (row: { line_no: number; line_type?: string }) => row.line_type === 'service' ? [] : attributes.map((a) => ({
      attribute_id: a.id, attribute_name: a.name, value_id: '', value: a.sample_values[(row.line_no - 1) % a.sample_values.length] ?? 'نمونه',
    })) };
  }, [baseDoc, defs, realVals, source, attributes]); // eslint-disable-line react-hooks/exhaustive-deps

  // ستون‌های قالب هم‌گام با ستون‌های سند؛ هم‌گام‌سازی بار اول «تغییر کاربر» نیست (مبنای ذخیره‌شده هم به‌روز می‌شود)
  const firstSync = useRef(true);
  useEffect(() => {
    setCfg((c) => {
      const cols = syncColumns(c, doc.columns);
      if (JSON.stringify(cols) === JSON.stringify(c.items.columns)) return c;
      const next = { ...c, items: { ...c.items, columns: cols } };
      if (firstSync.current) setSaved(JSON.stringify({ n: template.name, c: next }));
      return next;
    });
    firstSync.current = false;
  }, [doc]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = useCallback(<K extends keyof TemplateConfig>(k: K, v: TemplateConfig[K]) => setCfg((c) => ({ ...c, [k]: v })), []);
  const deferred = useDeferredValue(cfg);

  const save = useCallback(async () => {
    if (!canEdit || busy) return;
    setBusy(true); setMsg(null);
    const r = await updateTemplateAction(tenantId, template.id, { doc_type: template.doc_type, paper: template.paper, name: name.trim(), config: cfg });
    setBusy(false);
    if (r.status === 'error') return setMsg({ ok: false, text: r.message });
    setSaved(JSON.stringify({ n: name, c: cfg }));
    setMsg({ ok: true, text: 'قالب ذخیره شد' });
    router.refresh();
  }, [canEdit, busy, tenantId, template, name, cfg, router]);

  useClaimLocalShortcuts(['Control+S']);

  // Ctrl+S ذخیره؛ هشدار خروج با تغییرات ذخیره‌نشده
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save(); } };
    const leave = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('keydown', key);
    window.addEventListener('beforeunload', leave);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('beforeunload', leave); };
  }, [save, dirty]);

  const makeDefault = async () => {
    setBusy(true);
    const r = await setDefaultTemplateAction(tenantId, template.id);
    setBusy(false);
    if (r.status === 'error') return setMsg({ ok: false, text: r.message });
    setIsDefault(true);
    setMsg({ ok: true, text: 'این قالب پیش‌فرض چاپ شد' });
  };

  // پیش‌نمایش: متناسب با عرض ناحیه
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(0.8);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const paperPx = (receipt ? 80 : template.paper === 'a5' ? 148 : 210) * 3.7795 + 40;
    const ro = new ResizeObserver(() => setFit(Math.min(1.1, Math.max(0.35, el.clientWidth / paperPx))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [receipt, template.paper]);
  const scale = zoom === 'fit' ? fit : Number(zoom);

  const docLabel = DOC_TYPES.find((d) => d.key === template.doc_type)?.label;
  const paperLabel = PAPERS.find((p) => p.key === template.paper)?.label;

  return (
    <div className="flex h-[calc(100vh-7.5rem)] min-h-[560px] flex-col gap-3">
      {/* نوار بالا */}
      <div className="flex flex-wrap items-center gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} disabled={!canEdit} maxLength={100} aria-label="نام قالب"
          className="h-9 w-64 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm font-semibold" />
        <Badge size="sm">{docLabel}</Badge>
        <Badge size="sm">{paperLabel}</Badge>
        {isDefault ? <Badge size="sm" variant="success">پیش‌فرض چاپ</Badge> : canEdit && (
          <Button size="sm" variant="ghost" onClick={makeDefault} disabled={busy} iconStart={<Star size={14} />}>پیش‌فرض کن</Button>
        )}
        <div className="ms-auto flex items-center gap-2">
          {dirty && <span className="text-xs text-[var(--warning)]">تغییرات ذخیره نشده</span>}
          {msg && <span className={`text-xs ${msg.ok ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>{msg.text}</span>}
          <Link href={storePath(`print-templates`)}><Button size="sm" variant="ghost">بازگشت</Button></Link>
          {canEdit && <Button size="sm" onClick={save} loading={busy} disabled={!dirty || !name.trim()} iconStart={<Save size={14} />} title="Ctrl+S">ذخیره</Button>}
        </div>
      </div>
      {!canEdit && <Alert variant="info">فقط مشاهده — تغییر قالب‌ها با مجوز «مدیریت قالب‌های چاپ» است.</Alert>}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[380px_1fr]">
        {/* ستون تنظیمات */}
        <aside className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)]">
          <div role="tablist" className="flex border-b border-[var(--border-secondary)] text-sm">
            {(receipt ? [['receipt', 'فیش'], ['look', 'ظاهر']] : [['blocks', 'بخش‌ها'], ['look', 'ظاهر']]).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k as typeof tab)}
                className={`flex-1 py-2.5 ${tab === k ? 'border-b-2 border-[var(--color-brand-500)] font-semibold' : 'text-[var(--text-secondary)]'}`}>{l}</button>
            ))}
          </div>
          <fieldset disabled={!canEdit} className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
            {tab === 'blocks' && <BlocksPanel cfg={cfg} set={set} doc={doc} defs={defs} attributes={attributes} attributesLoading={attributesLoading} attributesError={attributesError} onRetryAttributes={() => setAttributesRetry((n) => n + 1)} />}
            {tab === 'look' && <LookPanel cfg={cfg} set={set} />}
            {tab === 'receipt' && <ReceiptPanel cfg={cfg} set={set} doc={doc} />}
            <div className="pt-2">
              <PresetReset paper={template.paper} onApply={(c) => setCfg({ ...c, items: { ...c.items, columns: syncColumns(c, doc.columns) } })} />
            </div>
          </fieldset>
        </aside>

        {/* پیش‌نمایش زنده */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-secondary)] bg-[var(--bg-primary)] px-3 py-2 text-xs">
            <span className="font-semibold">پیش‌نمایش زنده</span>
            <Seg value={source} onChange={setSource} options={[['short', 'نمونه‌ی کوتاه'], ['long', 'نمونه‌ی چندصفحه‌ای'], ...(real ? [['real', 'آخرین سند واقعی'] as [string, string]] : [])]} />
            <span className="ms-auto" />
            <Seg value={zoom} onChange={setZoom} options={[['fit', 'متناسب'], ['0.75', '۷۵٪'], ['1', '۱۰۰٪']]} />
          </div>
          <div ref={box} className="min-h-0 flex-1 overflow-auto p-4">
            <div style={{ zoom: scale } as React.CSSProperties}>
              <DocumentPreview size={template.paper} company={company} doc={doc} template={deferred} />
            </div>
          </div>
          <p className="border-t border-[var(--border-secondary)] bg-[var(--bg-primary)] px-3 py-1.5 text-[11px] text-[var(--text-tertiary)]">
            پیش‌نمایش و چاپ از یک موتور استفاده می‌کنند؛ متن‌های بزرگ‌تر از یک صفحه با صفحه‌بندی خودکار مرورگر چاپ می‌شوند.
          </p>
        </section>
      </div>
    </div>
  );
}

// ── بخش‌ها ─────────────────────────────────────────────────────────────

type SetFn = <K extends keyof TemplateConfig>(k: K, v: TemplateConfig[K]) => void;

function BlocksPanel({ cfg, set, doc, defs, attributes, attributesLoading, attributesError, onRetryAttributes }: {
  cfg: TemplateConfig; set: SetFn; doc: PrintDoc<any>; defs: CustomFieldDef[]; attributes: VariantAttributeChoice[];
  attributesLoading: boolean; attributesError: string | null; onRetryAttributes: () => void;
}) {
  const H = cfg.header, P = cfg.parties, I = cfg.items;
  return (
    <>
      <Section title="سربرگ" defaultOpen>
        <Check label="لوگوی شرکت" checked={H.showLogo} onChange={(v) => set('header', { ...H, showLogo: v })} />
        <Check label="نام شرکت" checked={H.showCompanyName} onChange={(v) => set('header', { ...H, showCompanyName: v })} />
        <Field label="عنوان سند" hint={`خالی = «${doc.title}»`}>
          <TextInput value={H.title} onChange={(v) => set('header', { ...H, title: v })} placeholder={doc.title} />
        </Field>
      </Section>

      <Section title="مشخصات خریدار و فروشنده" toggle={{ checked: P.visible, onChange: (v) => set('parties', { ...P, visible: v }) }}>
        <div className="grid grid-cols-2 gap-1">
          <Check label="نمایش خریدار" checked={P.showBuyer} onChange={(v) => set('parties', { ...P, showBuyer: v })} />
          <Check label="نمایش فروشنده" checked={P.showSeller} onChange={(v) => set('parties', { ...P, showSeller: v })} />
        </div>
        <Field label="چیدمان">
          <Seg value={P.layout} onChange={(v) => set('parties', { ...P, layout: v })} options={[['side', 'کنار هم'], ['stack', 'زیر هم']]} />
        </Field>
        <div className="grid grid-cols-2 gap-1">
          {([['code', 'کد طرف حساب'], ['nationalId', 'شناسه/کد ملی'], ['economicCode', 'کد اقتصادی'], ['phone', 'تلفن'], ['postalCode', 'کد پستی'], ['address', 'نشانی']] as const).map(([k, l]) => (
            <Check key={k} label={l} checked={P.fields[k]} onChange={(v) => set('parties', { ...P, fields: { ...P.fields, [k]: v } })} />
          ))}
        </div>
      </Section>

      <Section title="فیلدهای اختصاصی">
        {defs.length === 0 ? (
          <p className="text-xs text-[var(--text-tertiary)]">برای این نوع سند فیلدی تعریف نشده؛ در صفحه‌ی «قالب‌های چاپ» بخش «فیلدهای اختصاصی» (مثل شماره بارنامه) را تعریف کنید.</p>
        ) : (
          <>
            <p className="text-xs text-[var(--text-tertiary)]">{defs.map((d) => d.label).join('، ')}</p>
            <Field label="جای نمایش">
              <Seg value={cfg.custom.position} onChange={(v) => set('custom', { position: v })} options={[['top', 'بالا (زیر طرفین)'], ['bottom', 'پایین فاکتور'], ['hidden', 'نمایش داده نشود']]} />
            </Field>
          </>
        )}
      </Section>

      <Section title="متن بالای جدول" toggle={{ checked: cfg.topText.visible, onChange: (v) => set('topText', { ...cfg.topText, visible: v }) }}>
        <TextArea value={cfg.topText.text} onChange={(v) => set('topText', { ...cfg.topText, text: v })} placeholder="مثلاً: مشتری گرامی، لطفاً پیش از امضا اقلام را بررسی کنید." />
      </Section>

      <Section title="جدول اقلام" defaultOpen>
        <VariantColumnPicker attributes={attributes} columns={I.columns} onChange={(columns) => set('items', { ...I, columns })} loading={attributesLoading} error={attributesError} onRetry={onRetryAttributes} />
        <p className="text-[11px] text-[var(--text-tertiary)]">ستون‌ها را بکشید یا با فلش‌ها جابه‌جا کنید؛ نام و پهنای هر ستون قابل تغییر است.</p>
        <Reorder items={I.columns} onChange={(cols) => set('items', { ...I, columns: cols })}
          render={(c, upd) => (
            <div className="flex items-center gap-1.5">
              <input type="checkbox" className="h-4 w-4 shrink-0" checked={c.visible} onChange={(e) => upd({ ...c, visible: e.target.checked })} aria-label={`نمایش ستون ${c.key}`} />
              <input value={c.label} onChange={(e) => upd({ ...c, label: e.target.value })} maxLength={100} aria-label={`برچسب ستون ${c.key}`}
                className={`h-7 min-w-0 flex-1 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-xs ${c.visible ? '' : 'opacity-50'}`} />
              <input type="number" min={2} max={60} step={0.5} value={c.width} onChange={(e) => upd({ ...c, width: Number(e.target.value) || c.width })}
                aria-label={`پهنای ستون ${c.key}`} title="پهنای نسبی" className="h-7 w-14 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-1 text-center text-xs" dir="ltr" />
              {isVariantColumnKey(c.key) && <button type="button" aria-label={`حذف ستون ${c.label}`} onClick={() => set('items', { ...I, columns: I.columns.filter((x) => x.key !== c.key) })} className="rounded p-1 text-[var(--danger)]"><Trash2 size={13} /></button>}
            </div>
          )} />
        <Check label="انتقال جمع بین صفحه‌ها (نقل از/به صفحه)" checked={I.carry} onChange={(v) => set('items', { ...I, carry: v })} />
        <Check label="ردیف جمع کل زیر جدول" checked={I.totalRow} onChange={(v) => set('items', { ...I, totalRow: v })} />
        <Check label="کادر جدول تا پایین صفحه (فرم رسمی)" checked={I.fillRows} onChange={(v) => set('items', { ...I, fillRows: v })} />
      </Section>

      <Section title="پایین فاکتور (صفحه‌ی آخر)" defaultOpen>
        <p className="text-[11px] text-[var(--text-tertiary)]">ترتیب بخش‌ها را با کشیدن تعیین کنید؛ هر بخش را روشن یا خاموش کنید.</p>
        <Reorder items={cfg.bottom} onChange={(b) => set('bottom', b)} keyOf={(b) => b.id}
          render={(b: BottomBlock, upd) => (
            <div className="space-y-1">
              <Check label={BOTTOM_LABELS[b.id]} checked={b.visible} onChange={(v) => upd({ ...b, visible: v })} />
              {b.visible && TEXT_BLOCKS.includes(b.id) && (
                <TextArea value={b.text ?? ''} onChange={(v) => upd({ ...b, text: v })}
                  placeholder={b.id === 'bank' ? 'مثلاً: بانک ملت — شبا IR12 0120 0000 0000 1234 5678 90 — به نام شرکت …' : b.id === 'terms' ? 'مثلاً: کالای فروخته‌شده تا ۷ روز با فاکتور قابل تعویض است.' : 'متن دلخواه پایانی را وارد کنید'} />
              )}
            </div>
          )} />
      </Section>

      <Section title="جدول جمع‌ها" toggle={{ checked: cfg.totals.visible, onChange: (v) => set('totals', { ...cfg.totals, visible: v }) }}>
        <div className="grid grid-cols-1 gap-1">
          {doc.totals.map((t) => (
            <Check key={t.k} label={t.k} checked={!isTotalHidden(cfg.totals.hidden, t.k)}
              onChange={(v) => set('totals', { ...cfg.totals, hidden: v ? cfg.totals.hidden.filter((x) => !isTotalHidden([x], t.k)) : [...cfg.totals.hidden, t.k] })} />
          ))}
        </div>
      </Section>

      <Section title="امضا و مهر" toggle={{ checked: cfg.signatures.visible, onChange: (v) => set('signatures', { ...cfg.signatures, visible: v }) }}>
        <Field label="برچسب‌ها" hint="هر خط یک امضا؛ خالی = «مهر و امضای خریدار / فروشنده»">
          <TextArea value={cfg.signatures.labels.join('\n')} rows={3}
            onChange={(v) => set('signatures', { ...cfg.signatures, labels: v.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 5) })} placeholder={'مهر و امضای خریدار\nمهر و امضای فروشنده'} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <ImagePick label="تصویر مهر" value={cfg.signatures.stamp} onChange={(v) => set('signatures', { ...cfg.signatures, stamp: v })} />
          <ImagePick label="تصویر امضا" value={cfg.signatures.signature} onChange={(v) => set('signatures', { ...cfg.signatures, signature: v })} />
        </div>
      </Section>

      <Section title="پانویس صفحه‌ها">
        <TextInput value={cfg.footerNote} onChange={(v) => set('footerNote', v)} placeholder="مثلاً: تلفن پشتیبانی ۰۲۱-۱۲۳۴۵۶۷۸ — www.example.ir" />
      </Section>
    </>
  );
}

function LookPanel({ cfg, set }: { cfg: TemplateConfig; set: SetFn }) {
  const T = cfg.theme;
  return (
    <>
      <Section title="رنگ سازمانی" defaultOpen>
        <Swatches value={T.accent} options={SWATCHES} onChange={(v) => set('theme', { ...T, accent: v })} label="رنگ عنوان و خط سربرگ" />
        <Swatches value={T.headBg} options={HEAD_SWATCHES} onChange={(v) => set('theme', { ...T, headBg: v })} label="زمینه‌ی سرستون و کادرها" />
      </Section>
      <Section title="قلم و جدول" defaultOpen>
        <Field label={`اندازه‌ی قلم: ${Math.round(T.fontScale * 100).toLocaleString('fa-IR')}٪`}>
          <input type="range" min={0.85} max={1.25} step={0.05} value={T.fontScale} onChange={(e) => set('theme', { ...T, fontScale: Number(e.target.value) })} className="w-full" aria-label="اندازه‌ی قلم" />
        </Field>
        <Field label="خطوط جدول">
          <Seg value={T.grid} onChange={(v) => set('theme', { ...T, grid: v })} options={[['full', 'کامل'], ['rows', 'فقط افقی']]} />
        </Field>
        <Check label="ردیف‌های راه‌راه" checked={T.zebra} onChange={(v) => set('theme', { ...T, zebra: v })} />
      </Section>
    </>
  );
}

function ReceiptPanel({ cfg, set, doc }: { cfg: TemplateConfig; set: SetFn; doc: PrintDoc<any> }) {
  const R = cfg.receipt;
  return (
    <>
      <Section title="بالای فیش" defaultOpen>
        <Check label="لوگوی شرکت" checked={R.showLogo} onChange={(v) => set('receipt', { ...R, showLogo: v })} />
        <Field label="عنوان سند" hint={`خالی = «${doc.title}»`}><TextInput value={cfg.header.title} onChange={(v) => set('header', { ...cfg.header, title: v })} placeholder={doc.title} /></Field>
        <Field label="متن زیر نام شرکت"><TextArea value={R.headerText} onChange={(v) => set('receipt', { ...R, headerText: v })} placeholder="مثلاً: شعبه‌ی مرکزی — تلفن ۰۲۱-…" /></Field>
      </Section>
      <Section title="محتوا" defaultOpen>
        <Check label="نام خریدار" checked={R.showParty} onChange={(v) => set('receipt', { ...R, showParty: v })} />
        <Check label="تخفیف هر قلم" checked={R.showDiscount} onChange={(v) => set('receipt', { ...R, showDiscount: v })} />
        <Check label="مبلغ به حروف" checked={R.showWords} onChange={(v) => set('receipt', { ...R, showWords: v })} />
        <div className="grid grid-cols-1 gap-1 pt-1">
          {doc.totals.map((t) => (
            <Check key={t.k} label={`جمع: ${t.k}`} checked={!isTotalHidden(cfg.totals.hidden, t.k)}
              onChange={(v) => set('totals', { ...cfg.totals, hidden: v ? cfg.totals.hidden.filter((x) => !isTotalHidden([x], t.k)) : [...cfg.totals.hidden, t.k] })} />
          ))}
        </div>
      </Section>
      <Section title="پایین فیش" defaultOpen>
        <TextArea value={R.footerText} onChange={(v) => set('receipt', { ...R, footerText: v })} placeholder="متن دلخواه پایانی را وارد کنید" />
      </Section>
    </>
  );
}

function PresetReset({ paper, onApply }: { paper: string; onApply: (c: TemplateConfig) => void }) {
  const list = PRESETS.filter((p) => p.papers.includes(paper as never));
  const [key, setKey] = useState(list[0]?.key ?? '');
  return (
    <div className="flex items-center gap-2 rounded-lg border border-dashed border-[var(--border-primary)] p-2 text-xs">
      <RotateCcw size={13} className="shrink-0 text-[var(--text-tertiary)]" />
      <span>شروع دوباره از</span>
      <select value={key} onChange={(e) => setKey(e.target.value)} aria-label="قالب آماده" className="h-7 flex-1 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-1">
        {list.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
      </select>
      <Button size="sm" variant="ghost" onClick={() => onApply(PRESETS.find((p) => p.key === key)?.build() ?? baseConfig())}>اعمال</Button>
    </div>
  );
}

// ── اجزای کوچک ─────────────────────────────────────────────────────────

function Section({ title, children, defaultOpen, toggle }: {
  title: string; children: ReactNode; defaultOpen?: boolean; toggle?: { checked: boolean; onChange: (v: boolean) => void };
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="rounded-lg border border-[var(--border-secondary)]">
      <div className="flex items-center gap-2 px-3 py-2">
        {toggle && <input type="checkbox" className="h-4 w-4" checked={toggle.checked} onChange={(e) => toggle.onChange(e.target.checked)} aria-label={`نمایش ${title}`} />}
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex flex-1 items-center justify-between text-sm font-semibold">
          <span className={toggle && !toggle.checked ? 'text-[var(--text-tertiary)]' : ''}>{title}</span>
          <ChevronDown size={15} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {open && <div className="space-y-2 border-t border-[var(--border-secondary)] px-3 py-2.5">{children}</div>}
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" className="h-4 w-4" checked={checked} onChange={(e) => onChange(e.target.checked)} />{label}
    </label>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-[var(--text-secondary)]">{label}</div>
      {children}
      {hint && <div className="text-[11px] text-[var(--text-tertiary)]">{hint}</div>}
    </div>
  );
}

function TextInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
    className="h-8 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm" />;
}

function TextArea({ value, onChange, placeholder, rows = 2 }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  return <textarea value={value} maxLength={20000} rows={rows} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
    className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 py-1.5 text-sm" />;
}

function Seg<V extends string>({ value, onChange, options }: { value: V; onChange: (v: V) => void; options: [string, string][] }) {
  return (
    <div role="radiogroup" className="inline-flex gap-0.5 rounded-lg bg-[var(--bg-secondary)] p-0.5">
      {options.map(([k, l]) => (
        <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k as V)}
          className={`h-7 rounded-md px-2.5 text-xs ${value === k ? 'bg-[var(--bg-primary)] font-semibold shadow-sm' : 'text-[var(--text-secondary)]'}`}>{l}</button>
      ))}
    </div>
  );
}

function Swatches({ value, options, onChange, label }: { value: string; options: string[]; onChange: (v: string) => void; label: string }) {
  return (
    <Field label={label}>
      <div className="flex flex-wrap items-center gap-1.5">
        {options.map((c) => (
          <button key={c} type="button" onClick={() => onChange(c)} aria-label={`رنگ ${c}`} aria-pressed={value.toLowerCase() === c}
            className={`h-6 w-6 rounded-full border ${value.toLowerCase() === c ? 'ring-2 ring-[var(--border-focus)] ring-offset-1' : 'border-[var(--border-primary)]'}`} style={{ background: c }} />
        ))}
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label="رنگ دلخواه" className="h-6 w-8 cursor-pointer rounded border border-[var(--border-primary)]" />
      </div>
    </Field>
  );
}

/** فهرست ترتیب‌پذیر: کشیدن و رها کردن + دکمه‌های بالا/پایین (صفحه‌کلیدی) */
function Reorder<T>({ items, onChange, render, keyOf }: {
  items: T[]; onChange: (v: T[]) => void; render: (item: T, update: (v: T) => void) => ReactNode; keyOf?: (item: T) => string;
}) {
  const [drag, setDrag] = useState<number | null>(null);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    onChange(next);
  };
  return (
    <ul className="space-y-1">
      {items.map((it, i) => (
        <li key={keyOf ? keyOf(it) : (it as { key: string }).key ?? i} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()}
          onDrop={() => { if (drag !== null) move(drag, i); setDrag(null); }}
          className={`flex items-start gap-1 rounded-md border border-[var(--border-secondary)] bg-[var(--bg-primary)] p-1.5 ${drag === i ? 'opacity-50' : ''}`}>
          <GripVertical size={14} className="mt-1.5 shrink-0 cursor-grab text-[var(--text-tertiary)]" aria-hidden />
          <div className="min-w-0 flex-1">{render(it, (v) => onChange(items.map((x, j) => (j === i ? v : x))))}</div>
          <div className="flex shrink-0 flex-col">
            <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="بالاتر" className="rounded p-0.5 hover:bg-[var(--interactive-hover)] disabled:opacity-30"><ArrowUp size={12} /></button>
            <button type="button" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} aria-label="پایین‌تر" className="rounded p-0.5 hover:bg-[var(--interactive-hover)] disabled:opacity-30"><ArrowDown size={12} /></button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** انتخاب تصویر (مهر/امضا): کوچک‌سازی در مرورگر تا قالب سبک بماند */
function ImagePick({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const pick = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 480 / img.width, 240 / img.height);
      const h = Math.max(1, Math.round(img.height * scale));
      const w = Math.max(1, Math.round(img.width * scale));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d')!.drawImage(img, 0, 0, w, h);
      onChange(c.toDataURL('image/png'));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => URL.revokeObjectURL(img.src);
    img.src = URL.createObjectURL(file);
  };
  return (
    <div className="space-y-1">
      <div className="text-xs text-[var(--text-secondary)]">{label}</div>
      {value ? (
        <div className="flex items-center gap-2">
          <img src={value} alt={label} className="h-12 max-w-[96px] rounded border border-[var(--border-secondary)] bg-white object-contain" />
          <button type="button" onClick={() => onChange('')} aria-label={`حذف ${label}`} className="rounded p-1 hover:bg-[var(--interactive-hover)]"><Trash2 size={13} /></button>
        </div>
      ) : (
        <label className="flex h-12 cursor-pointer items-center justify-center gap-1 rounded-md border border-dashed border-[var(--border-primary)] text-xs text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]">
          <ImagePlus size={14} /> انتخاب تصویر
          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
      )}
    </div>
  );
}
