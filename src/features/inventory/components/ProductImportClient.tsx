'use client';

import { useState, useRef, useTransition } from 'react';
import { Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, Eye, Database, ArrowLeft, Download, Package, Boxes, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { Card, CardContent, Button, Alert, Label } from '@/components/ui';
import {
  inspectProductFileAction,
  importProductsAction,
  importOpeningStockAction,
  importWarehouseDocsAction,
  type ProductInspectResult,
  type ProductImportResult,
  type ProductColumnMapping,
  type OpeningStockResult,
  type OpeningStockColumnMapping,
  type WarehouseDocResult,
  type WarehouseDocColumnMapping,
} from '@/features/inventory/actions/product_import';
import { downloadProductsSample, downloadOpeningStockSample, downloadWarehouseDocSample } from '@/features/accounting/components/importSamples';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { toFa } from '@/lib/utils';
import type { Warehouse, FiscalYearAccounting, LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  warehouses: Warehouse[];
  fiscalYears: FiscalYearAccounting[];
};
type Mode = 'products' | 'opening' | 'warehouse';

const PRODUCT_FIELDS: { key: keyof ProductColumnMapping; label: string; required: boolean; hint: string }[] = [
  { key: 'code', label: 'کد کالا', required: true, hint: 'کد یکتای کالا' },
  { key: 'name', label: 'نام کالا', required: true, hint: 'نام کالا' },
  { key: 'category', label: 'گروه اصلی', required: false, hint: 'نام گروه اصلی (اختیاری)' },
  { key: 'subcategory', label: 'زیرگروه', required: false, hint: 'نام زیرگروه؛ گروه اصلی هم باید مشخص شود' },
  { key: 'base_unit', label: 'واحد', required: false, hint: 'واحد اصلی (پیش‌فرض: عدد)' },
  { key: 'barcode', label: 'بارکد', required: false, hint: 'بارکد کالا' },
  { key: 'sku', label: 'SKU', required: false, hint: 'کد انبارداری' },
  { key: 'description', label: 'توضیحات', required: false, hint: 'توضیحات اختیاری' },
];

const OPENING_FIELDS: { key: keyof OpeningStockColumnMapping; label: string; required: boolean; hint: string }[] = [
  { key: 'product_code', label: 'کد کالا', required: true, hint: 'کدی که قبلاً به‌عنوان کالا وارد شده' },
  { key: 'quantity', label: 'تعداد/مقدار', required: true, hint: 'موجودی فعلی این کالا' },
  { key: 'unit_cost', label: 'قیمت واحد', required: false, hint: 'بهای تمام‌شده‌ی هر واحد (برای ارزش‌گذاری)' },
];

const WAREHOUSE_FIELDS: { key: keyof WarehouseDocColumnMapping; label: string; required: boolean; hint: string }[] = [
  { key: 'doc_number', label: 'شماره سند', required: true, hint: 'ردیف‌های هم‌شماره یک رسید/حواله می‌شوند' },
  { key: 'date', label: 'تاریخ', required: true, hint: 'تاریخ رسید/حواله (جلالی یا میلادی)' },
  { key: 'product_code', label: 'کد کالا', required: true, hint: 'کدی که قبلاً به‌عنوان کالا وارد شده' },
  { key: 'quantity', label: 'تعداد', required: true, hint: 'مقدار کالای این ردیف' },
  { key: 'unit_cost', label: 'قیمت واحد', required: false, hint: 'بهای هر واحد (اختیاری)' },
  { key: 'description', label: 'شرح', required: false, hint: 'شرح ردیف (اختیاری)' },
];

export function ProductImportClient({ tenantId, warehouses, fiscalYears }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [mode, setMode] = useState<Mode>('products');
  const [file, setFile] = useState<File | null>(null);
  const [inspect, setInspect] = useState<ProductInspectResult | null>(null);
  const [createCategories, setCreateCategories] = useState(false);
  const [updateCategories, setUpdateCategories] = useState(false);
  const [prodMapping, setProdMapping] = useState<ProductColumnMapping>({});
  const [openMapping, setOpenMapping] = useState<OpeningStockColumnMapping>({});
  const [whMapping, setWhMapping] = useState<WarehouseDocColumnMapping>({});
  const [whKind, setWhKind] = useState<'receipt' | 'issue'>('receipt');
  const [result, setResult] = useState<ProductImportResult | OpeningStockResult | WarehouseDocResult | null>(null);
  const [isDryRun, setIsDryRun] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  // فیلدهای ویژه‌ی موجودی اولیه
  const [warehouseId, setWarehouseId] = useState(warehouses.find((w) => w.is_default)?.id ?? warehouses[0]?.id ?? '');
  const [fiscalYearId, setFiscalYearId] = useState(activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const [counterparty, setCounterparty] = useState<LedgerAccount | null>(null);

  const switchMode = (m: Mode) => {
    setMode(m); setFile(null); setInspect(null); setResult(null); setError(null);
    setProdMapping({}); setOpenMapping({}); setWhMapping({});
  };

  const doInspect = (f: File) => {
    setError(null); setResult(null);
    startTransition(async () => {
      const fd = new FormData(); fd.append('file', f);
      const r = await inspectProductFileAction(tenantId, fd);
      if (r.status === 'success') {
        setInspect(r.data);
        const auto: Record<string, number> = {};
        const valid = mode === 'products'
          ? ['code', 'name', 'base_unit', 'barcode', 'sku', 'description', 'category', 'subcategory']
          : ['code', 'quantity', 'unit_cost'];
        for (const [k, v] of Object.entries(r.data.suggested)) {
          if (valid.includes(k)) auto[k] = v;
        }
        if (mode === 'products') setProdMapping(auto as ProductColumnMapping);
        else if (mode === 'opening') {
          // در حالت موجودی: code → product_code
          const m: OpeningStockColumnMapping = {};
          if (auto.code !== undefined) m.product_code = auto.code;
          setOpenMapping(m);
        } else {
          // در حالت رسید/حواله: code → product_code
          const m: WarehouseDocColumnMapping = {};
          if (auto.code !== undefined) m.product_code = auto.code;
          setWhMapping(m);
        }
      } else { setError(r.message); setInspect(null); }
    });
  };

  const runProducts = (dryRun: boolean) => {
    if (!file) return;
    if (prodMapping.code === undefined || prodMapping.name === undefined) {
      setError('لطفاً ستون «کد کالا» و «نام کالا» را مشخص کنید'); return;
    }
    setError(null); setIsDryRun(dryRun);
    startTransition(async () => {
      const fd = new FormData(); fd.append('file', file);
      const r = await importProductsAction(tenantId, fd, prodMapping, dryRun, inspect?.sheets[0], { createCategories, updateCategories });
      if (r.status === 'success') setResult(r.data); else { setError(r.message); setResult(null); }
    });
  };

  const runOpening = (dryRun: boolean) => {
    if (!file) return;
    if (openMapping.product_code === undefined || openMapping.quantity === undefined) {
      setError('لطفاً ستون «کد کالا» و «تعداد» را مشخص کنید'); return;
    }
    if (!warehouseId) { setError('انبار مقصد را انتخاب کنید'); return; }
    if (!fiscalYearId) { setError('دوره مالی را انتخاب کنید'); return; }
    if (!dryRun && !counterparty) { setError('حساب طرف مقابل (معمولاً «حساب افتتاحیه» یا حقوق صاحبان سهام) را انتخاب کنید'); return; }
    setError(null); setIsDryRun(dryRun);
    startTransition(async () => {
      const fd = new FormData(); fd.append('file', file);
      const r = await importOpeningStockAction(
        tenantId, fd, openMapping, fiscalYearId, warehouseId, counterparty?.id ?? '', dryRun, inspect?.sheets[0],
      );
      if (r.status === 'success') setResult(r.data); else { setError(r.message); setResult(null); }
    });
  };

  const runWarehouse = (dryRun: boolean) => {
    if (!file) return;
    if (whMapping.doc_number === undefined || whMapping.product_code === undefined || whMapping.quantity === undefined) {
      setError('لطفاً ستون «شماره سند»، «کد کالا» و «تعداد» را مشخص کنید'); return;
    }
    if (!warehouseId) { setError('انبار را انتخاب کنید'); return; }
    if (!fiscalYearId) { setError('دوره مالی را انتخاب کنید'); return; }
    if (!dryRun && !counterparty) { setError('حساب طرف مقابل را انتخاب کنید (برای سند حسابداری رسید/حواله)'); return; }
    setError(null); setIsDryRun(dryRun);
    startTransition(async () => {
      const fd = new FormData(); fd.append('file', file);
      const r = await importWarehouseDocsAction(
        tenantId, fd, whMapping, whKind, fiscalYearId, warehouseId, counterparty?.id ?? '', dryRun, inspect?.sheets[0],
      );
      if (r.status === 'success') setResult(r.data); else { setError(r.message); setResult(null); }
    });
  };

  const reset = () => { setFile(null); setInspect(null); setResult(null); setError(null); setProdMapping({}); setOpenMapping({}); setWhMapping({}); };
  const isOpeningResult = (r: ProductImportResult | OpeningStockResult | WarehouseDocResult): r is OpeningStockResult => 'lines_added' in r;
  const isWarehouseResult = (r: ProductImportResult | OpeningStockResult | WarehouseDocResult): r is WarehouseDocResult => 'total_docs' in r;

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">بارگذاری انبار از فایل Excel</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">
          از هر نرم‌افزاری — اول کالاها را تعریف کنید، سپس موجودی اولیه‌ی آن‌ها را وارد کنید
        </p>
      </div>

      {/* انتخاب حالت */}
      <div className="inline-flex rounded-lg border border-[var(--border-primary)] overflow-hidden">
        <button type="button" onClick={() => switchMode('products')}
          className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
            mode === 'products' ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
          }`}>
          <Package size={16} /> تعریف کالاها
        </button>
        <button type="button" onClick={() => switchMode('opening')}
          className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
            mode === 'opening' ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
          }`}>
          <Boxes size={16} /> موجودی اولیه
        </button>
        <button type="button" onClick={() => switchMode('warehouse')}
          className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
            mode === 'warehouse' ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
          }`}>
          <ArrowDownToLine size={16} /> رسید/حواله انبار
        </button>
      </div>

      {mode === 'opening' && (
        <Alert variant="warning">
          توجه: برای ثبت موجودی اولیه، ابتدا باید کالاها تعریف شده باشند (کد کالاها باید موجود باشند). این کار یک سند انبار «موجودی اولیه» می‌سازد و موجودی را در انبار ثبت می‌کند.
        </Alert>
      )}

      {mode === 'warehouse' && (
        <>
          <Alert variant="warning">
            توجه: رسید (ورود) و حواله (خروج) به ریز اقلام نیاز دارند — هر ردیف باید کد کالا و تعداد داشته باشد. ردیف‌های هم‌شماره یک سند می‌شوند. کالاها باید از قبل تعریف شده باشند.
          </Alert>
          <div className="inline-flex rounded-lg border border-[var(--border-primary)] overflow-hidden">
            <button type="button" onClick={() => setWhKind('receipt')}
              className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
                whKind === 'receipt' ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
              }`}>
              <ArrowDownToLine size={16} /> رسید (ورود به انبار)
            </button>
            <button type="button" onClick={() => setWhKind('issue')}
              className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
                whKind === 'issue' ? 'bg-[var(--danger)] text-white font-medium' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
              }`}>
              <ArrowUpFromLine size={16} /> حواله (خروج از انبار)
            </button>
          </div>
        </>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {!inspect && (
        <>
          <Card>
            <CardContent className="p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {mode === 'products' ? 'تعریف کالاها' : mode === 'opening' ? 'موجودی اولیه‌ی کالاها' : (whKind === 'receipt' ? 'رسید انبار (ورود)' : 'حواله انبار (خروج)')}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] mt-1">
                  {mode === 'products'
                    ? 'مشخصات کالاها (کد، نام، واحد، بارکد، گروه اصلی و زیرگروه). هر ردیف یک کالاست.'
                    : mode === 'opening'
                    ? 'تعداد و قیمت موجودی فعلی هر کالا در انبار. هر ردیف یک کالاست.'
                    : 'ریز اقلام رسید/حواله. ردیف‌های هم‌شماره یک سند انبار می‌شوند.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <StepCard num={1} title="فایل نمونه را بگیرید" desc="ساختار درست را ببینید" />
                <StepCard num={2} title="داده‌ی خود را وارد کنید" desc="جای نمونه‌ها را پر کنید" />
                <StepCard num={3} title="فایل را آپلود کنید" desc="ستون‌ها را تطبیق دهید" />
              </div>

              <div className="rounded-lg border border-[var(--border-primary)] overflow-hidden">
                <div className="bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)]">
                  ستون‌های فایل (نام ستون مهم نیست — هنگام آپلود تطبیق می‌دهید)
                </div>
                <div className="divide-y divide-[var(--border-primary)]">
                  {(mode === 'products'
                    ? [
                        { name: 'کد کالا', desc: 'کد یکتای کالا (مثلاً P001)' },
                        { name: 'نام کالا', desc: 'نام کالا (مثلاً سیب قرمز)' },
                        { name: 'واحد', desc: 'واحد شمارش (عدد، کیلوگرم...) — پیش‌فرض: عدد' },
                        { name: 'بارکد', desc: 'بارکد کالا (اختیاری)' },
                        { name: 'گروه اصلی', desc: 'نام گروه اصلی (اختیاری)' },
                        { name: 'زیرگروه', desc: 'نام زیرگروه داخل گروه اصلی (اختیاری)' },
                        { name: 'توضیحات', desc: 'توضیحات اختیاری' },
                      ]
                    : mode === 'opening'
                    ? [
                        { name: 'کد کالا', desc: 'کدی که قبلاً به‌عنوان کالا وارد شده' },
                        { name: 'تعداد', desc: 'موجودی فعلی این کالا در انبار' },
                        { name: 'قیمت واحد', desc: 'بهای تمام‌شده‌ی هر واحد (برای ارزش انبار)' },
                      ]
                    : [
                        { name: 'شماره سند', desc: 'ردیف‌های هم‌شماره یک رسید/حواله می‌شوند' },
                        { name: 'تاریخ', desc: 'تاریخ رسید/حواله (جلالی یا میلادی)' },
                        { name: 'کد کالا', desc: 'کدی که قبلاً به‌عنوان کالا وارد شده' },
                        { name: 'تعداد', desc: 'مقدار کالای این ردیف' },
                        { name: 'قیمت واحد', desc: 'بهای هر واحد (اختیاری)' },
                        { name: 'شرح', desc: 'شرح ردیف (اختیاری)' },
                      ]
                  ).map((c) => (
                    <div key={c.name} className="flex items-start gap-3 px-3 py-2 text-sm">
                      <span className="font-medium text-[var(--text-primary)] min-w-[90px]">{c.name}</span>
                      <span className="text-[var(--text-tertiary)]">{c.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Button variant="secondary" iconStart={<Download size={16} />}
                onClick={() => mode === 'products' ? downloadProductsSample() : mode === 'opening' ? downloadOpeningStockSample() : downloadWarehouseDocSample()}>
                دانلود فایل Excel نمونه
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div onClick={() => inputRef.current?.click()}
                className="border-2 border-dashed border-[var(--border-primary)] rounded-xl p-8 text-center cursor-pointer hover:border-[var(--accent)] transition-colors">
                <input ref={inputRef} type="file" accept=".xlsx,.xls" className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); if (f) doInspect(f); }} />
                <div className="flex flex-col items-center gap-2 text-[var(--text-tertiary)]">
                  {pending ? <p className="text-sm">در حال بررسی فایل…</p> : (
                    <>
                      <Upload size={28} />
                      <p className="text-sm">فایل Excel خود را اینجا انتخاب کنید</p>
                      <p className="text-xs">فرمت‌های پشتیبانی‌شده: xlsx، xls</p>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {inspect && (
        <>
          <Card>
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet size={20} className="text-[var(--success)]" />
                  <span className="font-medium text-[var(--text-primary)]">{file?.name}</span>
                  <span className="text-xs text-[var(--text-tertiary)]">({toFa(inspect.total_rows)} ردیف)</span>
                </div>
                <Button variant="ghost" size="sm" onClick={reset} iconStart={<ArrowLeft size={14} />}>انتخاب فایل دیگر</Button>
              </div>

              {/* انتخاب انبار + دوره مالی + حساب طرف مقابل — موجودی اولیه و رسید/حواله */}
              {(mode === 'opening' || mode === 'warehouse') && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-2 sm:items-center">
                    <Label required>{mode === 'warehouse' ? (whKind === 'receipt' ? 'انبار مقصد (ورود)' : 'انبار مبدأ (خروج)') : 'انبار مقصد'}</Label>
                    <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm">
                      {warehouses.map((w) => (<option key={w.id} value={w.id}>{w.name}</option>))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-2 sm:items-center">
                    <Label required>دوره مالی</Label>
                    <select value={fiscalYearId} onChange={(e) => setFiscalYearId(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm">
                      {fiscalYears.map((fy) => (<option key={fy.id} value={fy.id}>{fy.name} {fy.status === 'open' ? '(فعال)' : ''}</option>))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-2 sm:items-start">
                    <Label required>حساب طرف مقابل</Label>
                    <div>
                      <AccountPicker tenantId={tenantId} value={counterparty} onChange={setCounterparty}
                        postableOnly placeholder={mode === 'warehouse' ? 'حساب پرداختنی/طرف‌حساب...' : 'جستجوی حساب افتتاحیه/حقوق صاحبان سهام...'} />
                      <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                        {mode === 'warehouse'
                          ? (whKind === 'receipt'
                            ? 'حساب طرف مقابل رسید (معمولاً حساب‌های پرداختنی). سند: بدهکار موجودی کالا / بستانکار این حساب.'
                            : 'حساب طرف مقابل حواله (معمولاً بهای تمام‌شده). سند: بدهکار این حساب / بستانکار موجودی کالا.')
                          : 'معمولاً «حساب افتتاحیه» یا یکی از حساب‌های حقوق صاحبان سهام. سند حسابداری: بدهکار موجودی کالا / بستانکار این حساب.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {mode === 'products' && (
                <div className="space-y-3 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={createCategories} disabled={pending} onChange={(e) => { setCreateCategories(e.target.checked); setResult(null); }} />
                    ساخت خودکار گروه و زیرگروه جدید
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={updateCategories} disabled={pending} onChange={(e) => { setUpdateCategories(e.target.checked); setResult(null); }} />
                    به‌روزرسانی گروه‌بندی کالاهای موجود بر اساس کد کالا
                  </label>
                  <p className="text-xs text-[var(--text-tertiary)]">گروه‌بندی خالی، گروه قبلی کالا را پاک نمی‌کند. سایر مشخصات کالاهای موجود تغییر نمی‌کند.</p>
                </div>
              )}

              <p className="text-sm text-[var(--text-secondary)]">هر فیلد را به ستون متناظر در فایل خود نگاشت کنید:</p>

              <div className="space-y-2.5">
                {mode === 'products' && PRODUCT_FIELDS.map((f) => (
                  <FieldRow key={f.key} field={f} headers={inspect.headers} value={prodMapping[f.key]}
                    onChange={(v) => { setProdMapping((m) => ({ ...m, [f.key]: v })); setResult(null); }} />
                ))}
                {mode === 'opening' && OPENING_FIELDS.map((f) => (
                  <FieldRow key={f.key} field={f} headers={inspect.headers} value={openMapping[f.key]}
                    onChange={(v) => setOpenMapping((m) => ({ ...m, [f.key]: v }))} />
                ))}
                {mode === 'warehouse' && WAREHOUSE_FIELDS.map((f) => (
                  <FieldRow key={f.key} field={f} headers={inspect.headers} value={whMapping[f.key]}
                    onChange={(v) => setWhMapping((m) => ({ ...m, [f.key]: v }))} />
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-3">
              <p className="text-sm font-medium text-[var(--text-primary)]">پیش‌نمایش داده‌ی فایل:</p>
              <div className="rounded-lg border border-[var(--border-primary)] overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
                    <tr>{inspect.headers.map((h, i) => (
                      <th key={i} className="px-2 py-1.5 text-start whitespace-nowrap">{h || `ستون ${toFa(i + 1)}`}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {inspect.sample_rows.map((row, ri) => (
                      <tr key={ri} className="border-t border-[var(--border-primary)]">
                        {inspect.headers.map((_, ci) => (
                          <td key={ci} className="px-2 py-1.5 whitespace-nowrap text-[var(--text-secondary)]">{row[ci] ?? ''}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center gap-2 flex-wrap pt-2">
                <Button variant="secondary" onClick={() => mode === 'products' ? runProducts(true) : mode === 'opening' ? runOpening(true) : runWarehouse(true)}
                  loading={pending && isDryRun} disabled={pending} iconStart={<Eye size={16} />}>
                  بررسی (پیش‌نمایش)
                </Button>
                <Button variant="primary" onClick={() => mode === 'products' ? runProducts(false) : mode === 'opening' ? runOpening(false) : runWarehouse(false)}
                  loading={pending && !isDryRun} disabled={pending} iconStart={<Database size={16} />}>
                  بارگذاری نهایی
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {result && (
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              {result.failed === 0 ? <CheckCircle2 size={20} className="text-[var(--success)]" /> : <AlertTriangle size={20} className="text-[var(--warning)]" />}
              <h2 className="font-semibold text-[var(--text-primary)]">
                {isDryRun ? 'نتیجه‌ی پیش‌نمایش (بدون اعمال تغییر)' : 'بارگذاری انجام شد'}
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Stat label="کل ردیف‌ها" value={result.total_rows} color="var(--text-secondary)" />
              {isOpeningResult(result)
                ? <Stat label={isDryRun ? 'قابل ثبت' : 'ثبت‌شده'} value={result.lines_added} color="var(--success)" />
                : isWarehouseResult(result)
                ? <Stat label={isDryRun ? 'اسناد قابل ساخت' : 'اسناد ساخته‌شده'} value={result.created} color="var(--success)" />
                : <Stat label={isDryRun ? 'قابل ساخت' : 'ساخته‌شده'} value={result.created} color="var(--success)" />}
              <Stat label="رد شد" value={result.skipped} color="var(--text-tertiary)" />
              <Stat label="خطا" value={result.failed} color="var(--danger)" />
            </div>
            {'updated' in result && (
              <div className="space-y-2">
                <Stat label={isDryRun ? 'گروه‌بندی قابل اصلاح' : 'گروه‌بندی اصلاح‌شده'} value={result.updated} color="var(--success)" />
                {result.categories_created.length > 0 && (
                  <div className="text-sm">
                    <p>{isDryRun ? 'گروه‌ها و زیرگروه‌های قابل ساخت:' : 'گروه‌ها و زیرگروه‌های ساخته‌شده:'}</p>
                    <ul className="list-disc list-inside">{result.categories_created.map((path) => <li key={path}>{path}</li>)}</ul>
                  </div>
                )}
              </div>
            )}
            {isDryRun && result.failed === 0 && (
              <Alert variant="success">پیش‌نمایش موفق بود. برای اعمال واقعی، «بارگذاری نهایی» را بزنید.</Alert>
            )}
            {!isDryRun && result.failed === 0 && (
              <Alert variant="success">
                {mode === 'products'
                  ? `${toFa((result as ProductImportResult).created)} کالا وارد شد و گروه‌بندی ${toFa((result as ProductImportResult).updated)} کالا اصلاح شد.`
                  : mode === 'opening'
                  ? `موجودی اولیه‌ی ${toFa((result as OpeningStockResult).lines_added)} کالا ثبت و سند انبار صادر شد.`
                  : `${toFa((result as WarehouseDocResult).created)} ${whKind === 'receipt' ? 'رسید' : 'حواله'} انبار ثبت و موجودی اعمال شد.`}
              </Alert>
            )}
            {result.errors.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-[var(--text-primary)]">پیام‌ها ({toFa(result.errors.length)}):</p>
                <div className="rounded-lg border border-[var(--danger-border)] overflow-x-auto max-h-64 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--danger-bg)] text-xs text-[var(--text-tertiary)] sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-start w-24">کد</th>
                        <th className="px-3 py-2 text-start">پیام</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.errors.map((e, i) => (
                        <tr key={i} className="border-t border-[var(--border-primary)]">
                          <td className="px-3 py-2 font-mono text-xs tabular-nums">{e.code || '—'}</td>
                          <td className="px-3 py-2 text-[var(--danger)]">{e.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StepCard({ num, title, desc }: { num: number; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-3">
      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary)] text-white text-xs font-bold">
        {toFa(num)}
      </div>
      <div>
        <p className="text-sm font-medium text-[var(--text-primary)]">{title}</p>
        <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{desc}</p>
      </div>
    </div>
  );
}

function FieldRow({ field, headers, value, onChange }: {
  field: { label: string; required: boolean; hint: string };
  headers: string[];
  value: number | undefined;
  onChange: (v: number | undefined) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-2 sm:items-center">
      <label className="text-sm">{field.label}{field.required && <span className="text-[var(--danger)]"> *</span>}</label>
      <div>
        <select value={value ?? -1}
          onChange={(e) => { const v = Number(e.target.value); onChange(v < 0 ? undefined : v); }}
          className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm">
          <option value={-1}>— انتخاب نشده —</option>
          {headers.map((h, i) => (<option key={i} value={i}>{h || `ستون ${toFa(i + 1)}`}</option>))}
        </select>
        <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{field.hint}</p>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4 text-center">
      <div className="text-2xl font-bold tabular-nums" style={{ color }}>{toFa(value)}</div>
      <div className="text-xs text-[var(--text-tertiary)] mt-1">{label}</div>
    </div>
  );
}
