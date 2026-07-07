'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useRef, useEffect, useTransition } from 'react';
import { Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, Eye, Database, ArrowLeft, BookOpen, FileText, Users, Download, Lightbulb, Trash2, Clock, X } from 'lucide-react';
import { Card, CardContent, Button, Alert } from '@/components/ui';
import {
  inspectImportFileAction,
  importAccountsAction,
  importVouchersAction,
  importFloatingSubsAction,
  listDimensionTypesAction,
  listImportBatchesAction,
  deleteImportBatchAction,
  type InspectResult,
  type ImportResult,
  type VoucherImportResult,
  type FloatingSubImportResult,
  type ColumnMapping,
  type VoucherColumnMapping,
  type FloatingSubColumnMapping,
  type DimensionTypeOption,
  type ImportBatchSummary,
} from '@/features/accounting/actions/sepidar_import';
import { downloadAccountsSample, downloadVouchersSample, downloadSubsSample } from './importSamples';
import { toFa } from '@/lib/utils';
import type { FiscalYearAccounting } from '@/types/api';

type Props = { tenantId: string; fiscalYears: FiscalYearAccounting[] };
type Mode = 'accounts' | 'vouchers' | 'subs';
type ImportOutcome = {
  title: string;
  message: string;
  variant: 'success' | 'warning' | 'danger';
  result?: ImportResult | VoucherImportResult | FloatingSubImportResult;
};

const ACCOUNT_FIELDS: { key: keyof ColumnMapping; label: string; required: boolean; hint: string }[] = [
  { key: 'fullcode', label: 'کد کامل حساب', required: true, hint: 'کد یکتای حساب (مثلاً ۱۰۱۱)' },
  { key: 'title', label: 'عنوان حساب', required: true, hint: 'نام حساب' },
  { key: 'type', label: 'سطح حساب', required: false, hint: 'اختیاری — اگر خالی بماند خودکار از کد تشخیص داده می‌شود' },
  { key: 'parentfullcode', label: 'کد حساب والد', required: false, hint: 'اختیاری — اگر خالی بماند خودکار از کد تشخیص داده می‌شود' },
  { key: 'balancetype', label: 'ماهیت حساب', required: false, hint: 'اختیاری — بدهکار/بستانکار یا ۱/۲' },
];

const VOUCHER_FIELDS: { key: keyof VoucherColumnMapping; label: string; required: boolean; hint: string }[] = [
  { key: 'voucher_number', label: 'شماره سند', required: true, hint: 'ردیف‌های با شماره یکسان، یک سند می‌شوند' },
  { key: 'date', label: 'تاریخ سند', required: true, hint: 'جلالی (۱۴۰۵/۰۱/۱۵) یا میلادی — خودکار تشخیص داده می‌شود' },
  { key: 'account_code', label: 'کد حساب', required: true, hint: 'کد کامل حساب (باید از قبل وجود داشته باشد)' },
  { key: 'debit', label: 'بدهکار', required: true, hint: 'مبلغ بدهکار' },
  { key: 'credit', label: 'بستانکار', required: true, hint: 'مبلغ بستانکار' },
  { key: 'description', label: 'شرح سند', required: false, hint: 'شرح کلی سند' },
  { key: 'line_desc', label: 'شرح ردیف', required: false, hint: 'شرح هر آرتیکل' },
];

const SUB_FIELDS: { key: keyof FloatingSubColumnMapping; label: string; required: boolean; hint: string }[] = [
  { key: 'name', label: 'نام طرف‌حساب', required: true, hint: 'نام مشتری/تأمین‌کننده' },
  { key: 'code', label: 'کد طرف‌حساب', required: false, hint: 'کد (اگر خالی باشد، خودکار تولید می‌شود)' },
  { key: 'description', label: 'توضیحات', required: false, hint: 'توضیحات اختیاری' },
];

// راهنمای هر حالت — برای شفافیت کاربر
const MODE_GUIDE: Record<Mode, {
  title: string;
  intro: string;
  columns: { name: string; desc: string }[];
  download: () => void;
}> = {
  accounts: {
    title: 'سرفصل‌های حساب (کدینگ)',
    intro: 'فقط کافی است کد و عنوان هر حساب را وارد کنید. سیستم خودش از روی کدها تشخیص می‌دهد که هر حساب کل، معین یا تفصیلی است و والد آن کدام است — نیازی به وارد کردن دستی والد و سطح نیست.',
    columns: [
      { name: 'کد حساب', desc: 'کد یکتای هر حساب (مثلاً ۱۰۱۱). والد و سطح از همین کد تشخیص داده می‌شود.' },
      { name: 'عنوان حساب', desc: 'نام حساب (مثلاً صندوق)' },
    ],
    download: downloadAccountsSample,
  },
  vouchers: {
    title: 'اسناد حسابداری',
    intro: 'هر ردیف فایل، یک آرتیکل (سطر) سند است. ردیف‌هایی که «شماره سند» یکسان دارند با هم یک سند می‌شوند. ⚠️ قبل از این کار باید سرفصل‌ها وارد شده باشند، و «کد حساب» باید یک حساب قابل‌ثبت (معین) باشد. اسناد باید متوازن باشند (جمع بدهکار = جمع بستانکار در هر سند).',
    columns: [
      { name: 'شماره سند', desc: 'ردیف‌های هم‌شماره یک سند می‌شوند' },
      { name: 'تاریخ', desc: 'تاریخ سند (جلالی ۱۴۰۴/۰۱/۰۱ یا میلادی) — باید داخل بازه‌ی دوره مالی باشد' },
      { name: 'کد حساب', desc: 'کد حساب معین/قابل‌ثبت (مثلاً ۱۱۱۲۰۱) که از قبل وارد شده باشد' },
      { name: 'بدهکار', desc: 'مبلغ بدهکار این ردیف' },
      { name: 'بستانکار', desc: 'مبلغ بستانکار این ردیف' },
      { name: 'شرح', desc: 'شرح سند و شرح ردیف (اختیاری)' },
    ],
    download: downloadVouchersSample,
  },
  subs: {
    title: 'طرف‌حساب‌ها (تفصیلی شناور)',
    intro: 'مشتری، تأمین‌کننده، پرسنل، مرکز هزینه و سایر تفصیلی‌ها. نوع تفصیلی را پایین انتخاب می‌کنید و هر بار یک نوع را بارگذاری می‌کنید. اگر از سپیدار خروجی گرفته‌اید، فایل tafsil را بر اساس ستون «نوع تفصیلی» جدا کنید و هر گروه را با نوع متناظرش وارد کنید.',
    columns: [
      { name: 'نام', desc: 'نام طرف‌حساب (مثلاً فروشگاه آفتاب) — تنها ستون الزامی' },
      { name: 'کد', desc: 'کد طرف‌حساب (اختیاری — اگر خالی بماند خودکار ساخته می‌شود)' },
      { name: 'توضیحات', desc: 'توضیحات اختیاری' },
    ],
    download: downloadSubsSample,
  },
};


export function SepidarImportClient({ tenantId, fiscalYears }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [mode, setMode] = useState<Mode>('accounts');
  const [fiscalYearId, setFiscalYearId] = useState(activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [inspect, setInspect] = useState<InspectResult | null>(null);
  const [accMapping, setAccMapping] = useState<ColumnMapping>({});
  const [vchMapping, setVchMapping] = useState<VoucherColumnMapping>({});
  const [subMapping, setSubMapping] = useState<FloatingSubColumnMapping>({});
  const [dimTypes, setDimTypes] = useState<DimensionTypeOption[]>([]);
  const [dimTypeId, setDimTypeId] = useState('');
  const [voucherStatus, setVoucherStatus] = useState<'draft' | 'temp' | 'final'>('draft');
  const [result, setResult] = useState<ImportResult | VoucherImportResult | FloatingSubImportResult | null>(null);
  const [importOutcome, setImportOutcome] = useState<ImportOutcome | null>(null);
  const [isDryRun, setIsDryRun] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [batches, setBatches] = useState<ImportBatchSummary[]>([]);
  const [deletingBatch, setDeletingBatch] = useState<string | null>(null);
  const [batchNote, setBatchNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const switchMode = (m: Mode) => {
    setMode(m);
    setFile(null); setInspect(null); setResult(null); setError(null); setImportOutcome(null);
    setAccMapping({}); setVchMapping({}); setSubMapping({});
  };

  // بارگذاری دسته‌های اسناد (برای حذف گروهی یک بارگذاری نصفه/اشتباه)
  const loadBatches = () => {
    if (mode !== 'vouchers' || !fiscalYearId) return;
    (async () => {
      const r = await listImportBatchesAction(tenantId, fiscalYearId);
      if (r.status === 'success') setBatches(r.data);
    })();
  };

  useEffect(() => {
    loadBatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, fiscalYearId]);

  const deleteBatch = async (batchId: string) => {
    if (!await confirmAction('کل اسناد این بارگذاری حذف شوند؟ اسناد پیش‌نویس و موقت به سطل زباله منتقل می‌شوند (قابل بازیابی). اسناد نهایی حذف نمی‌شوند.')) return;
    setBatchNote(null); setError(null);
    setDeletingBatch(batchId);
    startTransition(async () => {
      const r = await deleteImportBatchAction(tenantId, batchId);
      setDeletingBatch(null);
      if (r.status === 'success') {
        const skipped = r.data.skipped_final > 0
          ? ` (${toFa(r.data.skipped_final)} سند نهایی حذف نشد — برای آن‌ها از ابطال استفاده کنید)`
          : '';
        setBatchNote(`${toFa(r.data.deleted)} سند این بارگذاری حذف شد${skipped}.`);
        loadBatches();
      } else {
        setError(r.message);
      }
    });
  };

  // بارگذاری نوع‌های تفصیلی برای حالت طرف‌حساب
  useEffect(() => {
    if (mode === 'subs' && dimTypes.length === 0) {
      (async () => {
        const r = await listDimensionTypesAction(tenantId);
        if (r.status === 'success') {
          setDimTypes(r.data);
          const cust = r.data.find((t) => t.code === 'customer');
          setDimTypeId(cust?.id ?? r.data[0]?.id ?? '');
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const runSubs = (dryRun: boolean) => {
    if (!file) return;
    if (subMapping.name === undefined) {
      setError('لطفاً ستون «نام طرف‌حساب» را مشخص کنید'); return;
    }
    if (!dimTypeId) { setError('نوع تفصیلی را انتخاب کنید'); return; }
    setError(null); setIsDryRun(dryRun);
    startTransition(async () => {
      const fd = new FormData(); fd.append('file', file);
      const r = await importFloatingSubsAction(tenantId, fd, subMapping, dimTypeId, dryRun, inspect?.sheets[0]);
      if (r.status === 'success') {
        setResult(r.data);
        if (!dryRun) showImportResult(r.data, 'subs');
      } else {
        setError(r.message); setResult(null);
        if (!dryRun) showImportError(r.message);
      }
    });
  };

  const doInspect = (f: File) => {
    setError(null); setResult(null); setImportOutcome(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.append('file', f);
      const r = await inspectImportFileAction(tenantId, fd);
      if (r.status === 'success') {
        setInspect(r.data);
        if (mode === 'accounts') {
          const auto: ColumnMapping = {};
          const valid = ['fullcode', 'title', 'type', 'parentfullcode', 'balancetype'];
          for (const [k, v] of Object.entries(r.data.suggested)) {
            if (valid.includes(k)) (auto as Record<string, number>)[k] = v;
          }
          if (auto.fullcode === undefined && r.data.suggested.code !== undefined) auto.fullcode = r.data.suggested.code;
          setAccMapping(auto);
        }
      } else {
        setError(r.message); setInspect(null);
      }
    });
  };

  const runAccounts = (dryRun: boolean) => {
    if (!file) return;
    if (accMapping.fullcode === undefined || accMapping.title === undefined) {
      setError('لطفاً ستون «کد کامل حساب» و «عنوان حساب» را مشخص کنید'); return;
    }
    setError(null); setIsDryRun(dryRun);
    startTransition(async () => {
      const fd = new FormData(); fd.append('file', file);
      const r = await importAccountsAction(tenantId, fd, accMapping, dryRun, inspect?.sheets[0]);
      if (r.status === 'success') {
        setResult(r.data);
        if (!dryRun) showImportResult(r.data, 'accounts');
      } else {
        setError(r.message); setResult(null);
        if (!dryRun) showImportError(r.message);
      }
    });
  };

  const runVouchers = (dryRun: boolean) => {
    if (!file) return;
    const m = vchMapping;
    if (m.voucher_number === undefined || m.date === undefined || m.account_code === undefined ||
        m.debit === undefined || m.credit === undefined) {
      setError('ستون‌های «شماره سند»، «تاریخ»، «کد حساب»، «بدهکار» و «بستانکار» الزامی است'); return;
    }
    if (!fiscalYearId) { setError('دوره مالی را انتخاب کنید'); return; }
    setError(null); setBatchNote(null); setIsDryRun(dryRun);
    startTransition(async () => {
      const fd = new FormData(); fd.append('file', file);
      const r = await importVouchersAction(tenantId, fd, vchMapping, fiscalYearId, dryRun, inspect?.sheets[0], voucherStatus);
      if (r.status === 'success') {
        setResult(r.data);
        if (!dryRun) showImportResult(r.data, 'vouchers');
        if (!dryRun) loadBatches();
      } else {
        setError(r.message); setResult(null);
        if (!dryRun) showImportError(r.message);
      }
    });
  };

  const reset = () => { setFile(null); setInspect(null); setResult(null); setError(null); setImportOutcome(null); setAccMapping({}); setVchMapping({}); };
  const isVoucherResult = (r: ImportResult | VoucherImportResult): r is VoucherImportResult => 'total_vouchers' in r;
  const modeUnit = (m: Mode) => m === 'accounts' ? 'سرفصل' : m === 'vouchers' ? 'سند' : 'طرف‌حساب';

  const showImportResult = (
    data: ImportResult | VoucherImportResult | FloatingSubImportResult,
    currentMode: Mode
  ) => {
    const unit = modeUnit(currentMode);
    if (data.failed === 0 && data.skipped === 0) {
      setImportOutcome({
        variant: 'success',
        title: 'بارگذاری موفق بود',
        message: `${toFa(data.created)} ${unit} با موفقیت ثبت شد.`,
        result: data,
      });
      return;
    }

    if (data.created > 0) {
      setImportOutcome({
        variant: 'warning',
        title: 'بارگذاری با خطا انجام شد',
        message: `${toFa(data.created)} ${unit} ثبت شد، اما ${toFa(data.failed)} ردیف خطا داشت و ${toFa(data.skipped)} ردیف رد شد.`,
        result: data,
      });
      return;
    }

    setImportOutcome({
      variant: data.failed > 0 ? 'danger' : 'warning',
      title: data.failed > 0 ? 'بارگذاری ناموفق بود' : 'موردی ثبت نشد',
      message: `هیچ ${unit}ی ثبت نشد. ${toFa(data.failed)} ردیف خطا داشت و ${toFa(data.skipped)} ردیف رد شد.`,
      result: data,
    });
  };

  const showImportError = (message: string) => {
    setImportOutcome({
      variant: 'danger',
      title: 'بارگذاری ناموفق بود',
      message,
    });
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">بارگذاری از فایل Excel</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">
          از هر نرم‌افزاری (سپیدار، محک، هلو، راهکاران یا هر فرمت دلخواه) — ستون‌های فایل را به فیلدهای ریکار نگاشت کنید
        </p>
      </div>

      {/* انتخاب نوع بارگذاری */}
      <div className="inline-flex rounded-lg border border-[var(--border-primary)] overflow-hidden">
        <button
          type="button"
          onClick={() => switchMode('accounts')}
          className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
            mode === 'accounts' ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
          }`}
        >
          <BookOpen size={16} /> سرفصل‌ها (کدینگ)
        </button>
        <button
          type="button"
          onClick={() => switchMode('subs')}
          className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
            mode === 'subs' ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
          }`}
        >
          <Users size={16} /> طرف‌حساب‌ها
        </button>
        <button
          type="button"
          onClick={() => switchMode('vouchers')}
          className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
            mode === 'vouchers' ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
          }`}
        >
          <FileText size={16} /> اسناد حسابداری
        </button>
      </div>

      {mode === 'vouchers' && (
        <Alert variant="warning">
          توجه: برای بارگذاری اسناد، ابتدا باید سرفصل‌های حساب وارد شده باشند (کدهای حساب باید در سیستم موجود باشند).
        </Alert>
      )}

      {error && <Alert variant="danger">{error}</Alert>}
      {batchNote && <Alert variant="success">{batchNote}</Alert>}

      {!inspect && (
        <>
          {/* راهنمای گام‌به‌گام + دانلود نمونه */}
          <Card>
            <CardContent className="p-5 space-y-4">
              {/* توضیح این حالت */}
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  بارگذاری {MODE_GUIDE[mode].title}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] mt-1">{MODE_GUIDE[mode].intro}</p>
              </div>

              {/* سه گام ساده */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <StepCard num={1} title="فایل نمونه را بگیرید" desc="ساختار درست را ببینید" />
                <StepCard num={2} title="داده‌ی خود را وارد کنید" desc="جای نمونه‌ها را پر کنید" />
                <StepCard num={3} title="فایل را آپلود کنید" desc="ستون‌ها را تطبیق دهید" />
              </div>

              {/* توضیح ستون‌های مورد انتظار */}
              <div className="rounded-lg border border-[var(--border-primary)] overflow-hidden">
                <div className="bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)]">
                  ستون‌های فایل (نام ستون مهم نیست — هنگام آپلود تطبیق می‌دهید)
                </div>
                <div className="divide-y divide-[var(--border-primary)]">
                  {MODE_GUIDE[mode].columns.map((c) => (
                    <div key={c.name} className="flex items-start gap-3 px-3 py-2 text-sm">
                      <span className="font-medium text-[var(--text-primary)] min-w-[90px]">{c.name}</span>
                      <span className="text-[var(--text-tertiary)]">{c.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* توضیح کل/معین/تفصیلی — فقط در حالت سرفصل */}
              {mode === 'accounts' && (
                <Alert variant="info">
                  <div className="space-y-1.5 text-sm">
                    <p className="flex items-center gap-1.5 font-medium"><Lightbulb size={14} /> والد و سطح خودکار تشخیص داده می‌شوند</p>
                    <p>لازم نیست والد یا سطح هر حساب را دستی بنویسید. سیستم از روی خود کد می‌فهمد:</p>
                    <p>کد <strong>۱</strong> ← گروه/کل «دارایی‌ها»</p>
                    <p>کد <strong>۱۰</strong> ← معین «دارایی جاری» (والدش خودکار ۱ می‌شود)</p>
                    <p>کد <strong>۱۰۱۱</strong> ← تفصیلی «صندوق» (والدش خودکار ۱۰۱ می‌شود)</p>
                    <p className="text-[var(--text-tertiary)]">قاعده: هر کد، زیرمجموعه‌ی کدی است که ابتدای آن قرار دارد. حساب‌هایی که فرزند ندارند خودکار «قابل ثبت سند» (تفصیلی) می‌شوند.</p>
                  </div>
                </Alert>
              )}

              {/* دکمه دانلود نمونه */}
              <Button variant="secondary" iconStart={<Download size={16} />} onClick={() => MODE_GUIDE[mode].download()}>
                دانلود فایل Excel نمونه
              </Button>
            </CardContent>
          </Card>

          {/* آپلود فایل */}
          <Card>
            <CardContent className="p-5">
              <div
                onClick={() => inputRef.current?.click()}
                className="border-2 border-dashed border-[var(--border-primary)] rounded-xl p-8 text-center cursor-pointer hover:border-[var(--accent)] transition-colors"
              >
                <input
                  ref={inputRef} type="file" accept=".xlsx,.xls" className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); if (f) doInspect(f); }}
                />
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

              {/* انتخاب دوره مالی برای اسناد */}
              {mode === 'vouchers' && (
                <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-2 sm:items-center">
                  <label className="text-sm">دوره مالی <span className="text-[var(--danger)]">*</span></label>
                  <select
                    value={fiscalYearId}
                    onChange={(e) => setFiscalYearId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                  >
                    {fiscalYears.map((fy) => (
                      <option key={fy.id} value={fy.id}>{fy.name} {fy.status === 'open' ? '(فعال)' : ''}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* انتخاب نوع تفصیلی برای طرف‌حساب */}
              {mode === 'subs' && (
                <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-2 sm:items-center">
                  <label className="text-sm">نوع طرف‌حساب <span className="text-[var(--danger)]">*</span></label>
                  <select
                    value={dimTypeId}
                    onChange={(e) => setDimTypeId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                  >
                    {dimTypes.map((dt) => (
                      <option key={dt.id} value={dt.id}>{dt.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* انتخاب وضعیت نهایی اسناد هنگام بارگذاری */}
              {mode === 'vouchers' && (
                <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-2 sm:items-center">
                  <label className="text-sm">وضعیت اسناد پس از بارگذاری</label>
                  <div className="flex flex-wrap gap-2">
                    {([
                      { v: 'draft', label: 'پیش‌نویس' },
                      { v: 'temp', label: 'موقت' },
                      { v: 'final', label: 'نهایی (دائم)' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setVoucherStatus(opt.v)}
                        className={`px-3 py-1.5 rounded-lg text-sm border transition ${
                          voucherStatus === opt.v
                            ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)] font-medium'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-sm text-[var(--text-secondary)]">هر فیلد ریکار را به ستون متناظر در فایل خود نگاشت کنید:</p>

              <div className="space-y-2.5">
                {mode === 'accounts' && ACCOUNT_FIELDS.map((f) => (
                  <FieldRow key={f.key} field={f} headers={inspect.headers}
                    value={accMapping[f.key]}
                    onChange={(v) => setAccMapping((m) => ({ ...m, [f.key]: v }))} />
                ))}
                {mode === 'vouchers' && VOUCHER_FIELDS.map((f) => (
                  <FieldRow key={f.key} field={f} headers={inspect.headers}
                    value={vchMapping[f.key]}
                    onChange={(v) => setVchMapping((m) => ({ ...m, [f.key]: v }))} />
                ))}
                {mode === 'subs' && SUB_FIELDS.map((f) => (
                  <FieldRow key={f.key} field={f} headers={inspect.headers}
                    value={subMapping[f.key]}
                    onChange={(v) => setSubMapping((m) => ({ ...m, [f.key]: v }))} />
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
                <Button variant="secondary"
                  onClick={() => mode === 'accounts' ? runAccounts(true) : mode === 'vouchers' ? runVouchers(true) : runSubs(true)}
                  loading={pending && isDryRun} disabled={pending} iconStart={<Eye size={16} />}>
                  بررسی (پیش‌نمایش)
                </Button>
                <Button variant="primary"
                  onClick={() => mode === 'accounts' ? runAccounts(false) : mode === 'vouchers' ? runVouchers(false) : runSubs(false)}
                  loading={pending && !isDryRun} disabled={pending} iconStart={<Database size={16} />}>
                  تأیید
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
              {isVoucherResult(result) && <Stat label="تعداد اسناد" value={result.total_vouchers} color="var(--text-secondary)" />}
              {!isVoucherResult(result) && <Stat label="کل ردیف‌ها" value={result.total_rows} color="var(--text-secondary)" />}
              <Stat label={isDryRun ? 'قابل ساخت' : 'ساخته‌شده'} value={result.created} color="var(--success)" />
              <Stat label="رد شد" value={result.skipped} color="var(--text-tertiary)" />
              <Stat label="خطا" value={result.failed} color="var(--danger)" />
            </div>

            {isDryRun && result.failed === 0 && result.created > 0 && (
              <Alert variant="success">پیش‌نمایش موفق بود. برای اعمال واقعی، «تأیید» را بزنید.</Alert>
            )}
            {!isDryRun && (
              <Alert variant="success">
                بارگذاری با موفقیت انجام شد؛ {toFa(result.created)} {mode === 'accounts' ? 'سرفصل' : mode === 'vouchers' ? 'سند' : 'طرف‌حساب'} ثبت شد.
              </Alert>
            )}

            {/* حذف کل این بارگذاری — اگر نتیجه‌ی اسناد باشد و batch id داشته باشد */}
            {!isDryRun && isVoucherResult(result) && result.import_batch_id && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-3 flex-wrap">
                <div className="text-sm text-[var(--text-secondary)]">
                  اگر این بارگذاری اشتباه بود یا ناقص ماند، می‌توانید همهٔ اسناد آن را یکجا حذف کنید.
                </div>
                <Button
                  variant="danger"
                  size="sm"
                  iconStart={<Trash2 size={14} />}
                  loading={deletingBatch === result.import_batch_id}
                  disabled={pending}
                  onClick={() => deleteBatch(result.import_batch_id!)}
                >
                  حذف کل این بارگذاری
                </Button>
              </div>
            )}

            {result.errors.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-[var(--text-primary)]">ردیف‌های دارای خطا ({toFa(result.errors.length)}):</p>
                <div className="rounded-lg border border-[var(--danger-border)] overflow-x-auto max-h-64 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--danger-bg)] text-xs text-[var(--text-tertiary)] sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-start w-24">{mode === 'accounts' ? 'کد' : 'شماره سند'}</th>
                        <th className="px-3 py-2 text-start">{mode === 'accounts' ? 'عنوان' : 'شرح'}</th>
                        <th className="px-3 py-2 text-start">خطا</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.errors.map((e, i) => (
                        <tr key={i} className="border-t border-[var(--border-primary)]">
                          <td className="px-3 py-2 font-mono text-xs tabular-nums">{e.code || '—'}</td>
                          <td className="px-3 py-2">{e.title || '—'}</td>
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

      {importOutcome && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-outcome-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-primary)] px-5 py-4">
              <div className="flex items-center gap-2">
                {importOutcome.variant === 'success' ? (
                  <CheckCircle2 size={20} className="text-[var(--success)]" />
                ) : importOutcome.variant === 'warning' ? (
                  <AlertTriangle size={20} className="text-[var(--warning)]" />
                ) : (
                  <AlertTriangle size={20} className="text-[var(--danger)]" />
                )}
                <h2 id="import-outcome-title" className="text-base font-semibold text-[var(--text-primary)]">
                  {importOutcome.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setImportOutcome(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
                aria-label="بستن"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 px-5 py-4">
              <Alert variant={importOutcome.variant}>
                {importOutcome.message}
              </Alert>

              {importOutcome.result && (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-[var(--border-primary)] p-3">
                    <div className="text-lg font-bold tabular-nums text-[var(--success)]">{toFa(importOutcome.result.created)}</div>
                    <div className="mt-1 text-xs text-[var(--text-tertiary)]">ثبت‌شده</div>
                  </div>
                  <div className="rounded-lg border border-[var(--border-primary)] p-3">
                    <div className="text-lg font-bold tabular-nums text-[var(--text-tertiary)]">{toFa(importOutcome.result.skipped)}</div>
                    <div className="mt-1 text-xs text-[var(--text-tertiary)]">رد شده</div>
                  </div>
                  <div className="rounded-lg border border-[var(--border-primary)] p-3">
                    <div className="text-lg font-bold tabular-nums text-[var(--danger)]">{toFa(importOutcome.result.failed)}</div>
                    <div className="mt-1 text-xs text-[var(--text-tertiary)]">خطا</div>
                  </div>
                </div>
              )}

              {importOutcome.result?.errors?.[0] && (
                <p className="text-xs leading-6 text-[var(--text-tertiary)]">
                  اولین خطا: {importOutcome.result.errors[0].message}
                </p>
              )}
            </div>

            <div className="flex justify-end border-t border-[var(--border-primary)] px-5 py-3">
              <Button type="button" onClick={() => setImportOutcome(null)}>
                متوجه شدم
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* بارگذاری‌های اخیر اسناد — امکان حذف گروهی حتی اگر درخواست قبلی timeout خورده باشد */}
      {mode === 'vouchers' && batches.length > 0 && (
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-[var(--text-tertiary)]" />
              <h2 className="font-semibold text-[var(--text-primary)]">بارگذاری‌های اخیر اسناد</h2>
            </div>
            <p className="text-sm text-[var(--text-tertiary)]">
              اگر بارگذاری‌ای ناقص ماند یا اشتباه بود، کل اسناد آن را از اینجا حذف کنید. اسناد پیش‌نویس/موقت به سطل زباله می‌روند (قابل بازیابی)؛ اسناد نهایی حذف نمی‌شوند.
            </p>
            <div className="rounded-lg border border-[var(--border-primary)] overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-3 py-2 text-start">تاریخ</th>
                    <th className="px-3 py-2 text-start">شماره اسناد</th>
                    <th className="px-3 py-2 text-center">تعداد</th>
                    <th className="px-3 py-2 text-center">پیش‌نویس/موقت/نهایی</th>
                    <th className="px-3 py-2 text-end"></th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((b) => (
                    <tr key={b.batch_id} className="border-t border-[var(--border-primary)]">
                      <td className="px-3 py-2 whitespace-nowrap text-[var(--text-secondary)]">
                        {new Date(b.created_at).toLocaleDateString('fa-IR')}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap font-mono text-xs tabular-nums">
                        {toFa(b.min_document_number)} — {toFa(b.max_document_number)}
                      </td>
                      <td className="px-3 py-2 text-center tabular-nums">{toFa(b.total)}</td>
                      <td className="px-3 py-2 text-center tabular-nums text-xs text-[var(--text-tertiary)]">
                        {toFa(b.draft)} / {toFa(b.temp)} / {toFa(b.final)}
                      </td>
                      <td className="px-3 py-2 text-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          iconStart={<Trash2 size={14} />}
                          loading={deletingBatch === b.batch_id}
                          disabled={pending || (b.draft + b.temp === 0)}
                          onClick={() => deleteBatch(b.batch_id)}
                        >
                          حذف
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
      <label className="text-sm">
        {field.label}{field.required && <span className="text-[var(--danger)]"> *</span>}
      </label>
      <div>
        <select
          value={value ?? -1}
          onChange={(e) => { const v = Number(e.target.value); onChange(v < 0 ? undefined : v); }}
          className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
        >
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
