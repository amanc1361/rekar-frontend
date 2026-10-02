'use client';

import { autoVoucherWarning } from '@/features/accounting/components/autoVoucher';
import { useState, useTransition, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Plus, Printer, Trash2, X, Scale } from 'lucide-react';
import {
  Button, FormField, Input, Alert,
} from '@/components/ui';
import { amountToPersianWords, cn, formatNumber, toFa } from '@/lib/utils';
import { useFormDraft } from '@/lib/drafts/useFormDraft';
import { DraftRestoredBanner, DraftSavedIndicator } from '@/lib/drafts/DraftStatus';
import { useGridKeyboardNav } from '@/components/keyboard/useGridKeyboardNav';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { KolPicker, MoenPicker, useChartIndex } from './ChartPickers';
import { QuickAccountDialog } from './QuickAccountDialog';
import { JournalAttachments, uploadJournalAttachment } from './JournalAttachments';
import { getMoenTafsiliTypesAction } from '../actions/tafsili';
import { TafsiliPicker } from './TafsiliPicker';
import { MoneyInput } from './MoneyInput';
import { createJournalAction, updateJournalAction } from '../actions';
import type {
  LedgerAccount, JournalEntry, FiscalYearAccounting, Tenant, JournalLine, LineTafsili,
} from '@/types/api';
import { fullTafsiliCode } from '@/types/api';
import { JalaliDateInput } from './JalaliCalender';
import { formatJalali, isoToJalali } from '@/lib/utils/jalali';
import { useActiveFiscalYear } from '../hooks/active_fiscal_year';

import { buildJournalVoucherPagesFromRanges } from '@/lib/print/journalVoucherPagination';
import { useMeasuredPagination } from '@/lib/print/useMeasuredPagination';

type LineRow = {
  // local state
  rowKey: string;
  /** کل انتخاب‌شده — معین فقط از میان معین‌های همین کل */
  kolId: string | null;
  account: LedgerAccount | null;
  description: string;
  debit: string;
  credit: string;
  /** تفصیلی‌ها — اختیاری، بیش از یکی مجاز */
  tafsilis: LineTafsili[];
};

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenant?: Tenant | null;
  initialEntry?: JournalEntry;
  initialAccountsByID: Record<string, LedgerAccount>; // برای ویرایش، sub را پیدا کنیم
};

const newRow = (): LineRow => ({
  rowKey: Math.random().toString(36).slice(2),
  kolId: null,
  account: null,
  description: '',
  debit: '',
  credit: '',
  tafsilis: [],
});

/**
 * JournalEntryForm — فرم ساخت/ویرایش سند حسابداری
 *
 * ویژگی‌ها:
 *  - چندین ردیف debit/credit
 *  - autocomplete سرفصل
 *  - TafsiliPicker برای هر ردیف (چند تفصیلی، جمع‌وجور)
 *  - validation موازنه در real-time
 *  - افزودن/حذف ردیف dynamic
 *  - submit با Server Action
 */
export function JournalEntryForm({
  tenantId, fiscalYears, tenant = null, initialEntry, initialAccountsByID,
}: Props) {
  const router = useRouter();
  const isEdit = !!initialEntry;
  const { fiscalYear: activeFiscalYear } = useActiveFiscalYear();
  const defaultFiscalYear =
    (initialEntry ? fiscalYears.find((f) => f.id === initialEntry.fiscal_year_id) : null) ??
    activeFiscalYear ??
    fiscalYears.find((f) => f.status === 'open') ??
    fiscalYears[0] ??
    null;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // کدینگ برای سه ورودی کل ← معین ← تفصیلی (یک‌بار، بدون درخواست برای هر حرف)
  const chart = useChartIndex(tenantId);
  // انواع تفصیلی مجاز هر معینِ استفاده‌شده — برای «تفصیلی الزامی»
  const [moenTypes, setMoenTypes] = useState<Record<string, number[]>>({});
  const [createMoen, setCreateMoen] = useState<{ rowIdx: number; name: string; kolId: string | null } | null>(null);
  // پیوست‌های سند تازه — بلافاصله بعد از ذخیره‌ی سند آپلود می‌شوند
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [isBannerDismissed, setIsBannerDismissed] = useState(false);
  const [bannerVersion, setBannerVersion] = useState(0);

  // form state
  const [fiscalYearId, setFiscalYearId] = useState<string>(
    initialEntry?.fiscal_year_id ?? defaultFiscalYear?.id ?? ''
  );
  const [entryDate, setEntryDate] = useState<string>(() => {
    if (initialEntry) return initialEntry.entry_date;
    // پیش‌فرض هوشمند: اگر امروز در محدوده‌ی دوره مالی فعال است، امروز را استفاده کن
    // در غیر این صورت، اولین روز دوره مالی فعال
    const todayStr = new Date().toISOString().slice(0, 10);
    const activeFY = defaultFiscalYear;
    if (!activeFY) return todayStr;
    if (todayStr >= activeFY.start_date && todayStr <= activeFY.end_date) {
      return todayStr;
    }
    return activeFY.start_date;
  });
  const [description, setDescription] = useState<string>(initialEntry?.description ?? '');
  const [referenceNumber, setReferenceNumber] = useState<string>(
    initialEntry?.reference_number ?? ''
  );
  const [printDate, setPrintDate] = useState('');
  const tenantName = tenant?.name?.trim() || 'ریکار';
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficialName = tenant?.legal_name?.trim() || 'نام رسمی ثبت نشده';
  const tenantIdentifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ].filter(Boolean).join(' · ');

  const [rows, setRows] = useState<LineRow[]>(() => {
    if (!initialEntry) return [newRow(), newRow()];
    return initialEntry.lines.map((l) => ({
      rowKey: l.id,
      account: initialAccountsByID[l.account_id] ?? null,
      kolId: initialAccountsByID[l.account_id]?.parent_id ?? null,
      description: l.description,
      debit: l.debit === '0' ? '' : l.debit,
      credit: l.credit === '0' ? '' : l.credit,
      tafsilis: l.tafsilis ?? [],
    }));
  });

  const totalDebit = rows.reduce((sum, r) => sum + (Number(r.debit) || 0), 0);
  const totalCredit = rows.reduce((sum, r) => sum + (Number(r.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.0001 && totalDebit > 0;
  const diff = totalDebit - totalCredit;
  const hasBalanceWarning = !isBalanced && totalDebit > 0;

  /**
   * balanceLastRow — اختلاف بدهکار/بستانکار را در یک ردیف می‌گذارد.
   * ردیف هدف: اولین ردیفِ دارای حساب که هنوز مبلغ ندارد، وگرنه ردیف آخر.
   * سند دو ردیفی — که اکثریت سندهاست — با این نصف زمان می‌گیرد.
   */
  const balanceLastRow = useCallback(() => {
    const d = rows.reduce((sum, r) => sum + (Number(r.debit) || 0), 0);
    const c = rows.reduce((sum, r) => sum + (Number(r.credit) || 0), 0);
    const gap = d - c;
    if (Math.abs(gap) < 0.0001) return;

    setRows((prev) => {
      let target = prev.findIndex((r) => r.account && !r.debit && !r.credit);
      if (target < 0) target = prev.length - 1;
      if (target < 0) return prev;
      return prev.map((r, i) =>
        i === target
          ? gap > 0
            ? { ...r, credit: String(Math.abs(gap)), debit: '' }
            : { ...r, debit: String(Math.abs(gap)), credit: '' }
          : r,
      );
    });
  }, [rows]);

  /** duplicateRow — ردیف را با همان حساب و تفصیل، بدون مبلغ، زیرش کپی می‌کند */
  const duplicateRow = useCallback((idx: number) => {
    setRows((prev) => {
      const src = prev[idx];
      if (!src) return prev;
      const copy = { ...newRow(), kolId: src.kolId, account: src.account, tafsilis: [...src.tafsilis], description: src.description };
      return [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)];
    });
  }, []);
  const bannerKey = `${error ?? ''}|${hasBalanceWarning ? Math.abs(diff) : ''}|${bannerVersion}`;
  const effectiveFiscalYear = useMemo(
    () =>
      (!isEdit ? activeFiscalYear : null) ??
      fiscalYears.find((f) => f.id === fiscalYearId) ??
      defaultFiscalYear,
    [activeFiscalYear, defaultFiscalYear, fiscalYearId, fiscalYears, isEdit],
  );

  const formatFiscalDate = (isoDate: string) => {
    const jalaliDate = isoToJalali(isoDate);
    return jalaliDate ? formatJalali(jalaliDate) : toFa(isoDate);
  };

  useEffect(() => {
    setIsBannerDismissed(false);
  }, [bannerKey]);

  useEffect(() => {
    if (isEdit || !activeFiscalYear) return;

    setFiscalYearId(activeFiscalYear.id);
    setEntryDate((current) => {
      if (current >= activeFiscalYear.start_date && current <= activeFiscalYear.end_date) {
        return current;
      }
      return activeFiscalYear.start_date;
    });
  }, [activeFiscalYear, isEdit]);
  const printDocumentNumber = initialEntry
    ? `SV-${toFa(initialEntry.document_number)}`
    : 'ثبت نشده';
  const printEntryDate = (() => {
    const jalaliDate = isoToJalali(entryDate);
    return jalaliDate ? formatJalali(jalaliDate) : toFa(entryDate || '—');
  })();
  const printLines: JournalLine[] = useMemo(() => rows.map((row, idx) => ({
    id: row.rowKey,
    line_no: idx + 1,
    account_id: row.account?.id ?? row.rowKey,
    description: row.description,
    debit: row.debit || '0',
    credit: row.credit || '0',
    currency_code: 'IRR',
    fc_amount: '0',
    exchange_rate: '1',
    tafsilis: row.tafsilis,
  })), [rows]);
  const { measureRef: printMeasureRef, pages: printRanges, ready: printReady } =
    useMeasuredPagination(printLines.length, {
      firstBodyHeight: 470,
      middleBodyHeight: 590,
      lastBodyHeight: 590,
      carryRowHeight: 32,
      footerRowsHeight: 64,
    });
  const printPages = useMemo(
    () => buildJournalVoucherPagesFromRanges(printLines, printRanges),
    [printLines, printRanges],
  );

  // انواع تفصیلی معین‌های تازه‌ی ردیف‌ها
  const usedMoenIds = rows.map((r) => r.account?.id).filter((x): x is string => !!x);
  const usedMoenKey = Array.from(new Set(usedMoenIds)).sort().join(',');
  useEffect(() => {
    const missing = Array.from(new Set(usedMoenIds)).filter((id) => !(id in moenTypes));
    if (missing.length === 0) return;
    Promise.all(missing.map((id) => getMoenTafsiliTypesAction(tenantId, id).then((r) => [id, r.status === 'success' ? r.data.type_ids : []] as const)))
      .then((pairs) => setMoenTypes((prev) => ({ ...prev, ...Object.fromEntries(pairs) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usedMoenKey, tenantId]);

  /** معین نوع تفصیلی دارد و تفصیلی‌ای از همان انواع انتخاب نشده */
  const tafsiliMissing = (r: LineRow) => {
    const types = r.account ? moenTypes[r.account.id] : undefined;
    return !!types && types.length > 0 && !r.tafsilis.some((t) => types.includes(t.type_id));
  };

  const focusCell = (idx: number, col: number) =>
    window.setTimeout(
      () => document.querySelector<HTMLElement>(`[data-journal-row="${idx}"][data-journal-col="${col}"] input`)?.focus(),
      0,
    );

  const updateRow = (idx: number, patch: Partial<LineRow>) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const renderPrintDimensionSubtitle = (row: LineRow) => {
    if (row.tafsilis.length === 0) return '';
    // کد کامل تفصیلی: «کد معین-کد تفصیلی»
    return row.tafsilis
      .map((t) => `${fullTafsiliCode(row.account?.code ?? '', t.code)} ${t.name}`)
      .join('، ');
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, newRow()]);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === 'F2') {
        event.preventDefault();
        setRows((prev) => [...prev, newRow()]);
        return;
      }
      // F4 — مانده را در ردیف خالی بگذار (تراز خودکار)
      if (event.key === 'F4') {
        event.preventDefault();
        balanceLastRow();
      }
    };

    // Ctrl+D — کپی ردیفی که فوکوس داخلش است
    const handleCtrl = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'd') return;
      const cell = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-journal-row]');
      const idx = cell ? Number(cell.dataset.journalRow) : NaN;
      if (Number.isNaN(idx)) return;
      event.preventDefault();
      duplicateRow(idx);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keydown', handleCtrl);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keydown', handleCtrl);
    };
  }, [balanceLastRow, duplicateRow]);

  const printRequested = useRef(false);
  useEffect(() => {
    if (printRequested.current && printReady) {
      printRequested.current = false;
      window.setTimeout(() => window.print(), 60);
    }
  }, [printReady]);

  const handlePrint = () => {
    setPrintDate(new Date().toLocaleDateString('fa-IR'));
    printRequested.current = true;
    if (printReady) {
      printRequested.current = false;
      window.setTimeout(() => window.print(), 60);
    }
  };

  const handleDuplicateRow = (idx: number) => {
    setRows((prev) => {
      const row = prev[idx];
      if (!row) return prev;

      const duplicate: LineRow = {
        ...row,
        rowKey: Math.random().toString(36).slice(2),
        tafsilis: row.tafsilis.map((t) => ({ ...t })),
      };

      return [...prev.slice(0, idx + 1), duplicate, ...prev.slice(idx + 1)];
    });
  };

  const handleDeleteRow = (idx: number) => {
    if (rows.length <= 2) return; // حداقل ۲ ردیف
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleFormKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if (event.defaultPrevented || event.shiftKey) return;

    const target = event.target as HTMLElement;
    if (target.tagName === 'TEXTAREA') return;

    const focusableSelector =
      'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const visibleFocusable = (root: ParentNode) =>
      Array.from(root.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (element) => element.offsetParent !== null
      );
    const focusInCell = (rowIndex: number, colIndex: number) => {
      const cell = event.currentTarget.querySelector<HTMLElement>(
        `[data-journal-row="${rowIndex}"][data-journal-col="${colIndex}"]`
      );
      if (!cell) return false;
      const next = visibleFocusable(cell).at(0);
      const row = cell.closest<HTMLElement>('tr');
      const scrollArea = event.currentTarget.querySelector<HTMLElement>('[data-journal-lines-scroll]');
      if (row && scrollArea) {
        const rowRect = row.getBoundingClientRect();
        const scrollRect = scrollArea.getBoundingClientRect();
        const headerHeight =
          scrollArea.querySelector<HTMLElement>('thead')?.getBoundingClientRect().height ?? 0;
        const footerHeight =
          scrollArea.querySelector<HTMLElement>('tfoot')?.getBoundingClientRect().height ?? 0;
        const visibleTop = scrollRect.top + headerHeight;
        const visibleBottom = scrollRect.bottom - footerHeight;

        if (rowRect.bottom > visibleBottom) {
          scrollArea.scrollTop += rowRect.bottom - visibleBottom + 8;
        } else if (rowRect.top < visibleTop) {
          scrollArea.scrollTop -= visibleTop - rowRect.top + 8;
        }
      }
      next?.focus();
      return Boolean(next);
    };

    if (event.key === 'Enter') {
      if (target.tagName === 'BUTTON') return;

      event.preventDefault();

      const currentCell = target.closest<HTMLElement>('[data-journal-row][data-journal-col]');
      if (currentCell) {
        const rowIndex = Number(currentCell.dataset.journalRow);
        const colIndex = Number(currentCell.dataset.journalCol);
        if (!Number.isFinite(rowIndex) || !Number.isFinite(colIndex)) return;

        if (colIndex < 5) {
          focusInCell(rowIndex, colIndex + 1);
          return;
        }

        focusInCell(rowIndex + 1, 0);
        return;
      }

      const focusable = visibleFocusable(event.currentTarget);
      const currentIndex = focusable.indexOf(target);
      const next = focusable[currentIndex + 1];

      next?.focus();
      return;
    }

    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;

    const currentCell = target.closest<HTMLElement>('[data-journal-row][data-journal-col]');
    if (!currentCell) return;

    event.preventDefault();

    const rowIndex = Number(currentCell.dataset.journalRow);
    const colIndex = Number(currentCell.dataset.journalCol);
    if (!Number.isFinite(rowIndex) || !Number.isFinite(colIndex)) return;

    if (event.key === 'ArrowUp') {
      focusInCell(rowIndex - 1, colIndex);
      return;
    }

    if (event.key === 'ArrowDown') {
      focusInCell(rowIndex + 1, colIndex);
      return;
    }

    focusInCell(rowIndex, event.key === 'ArrowLeft' ? colIndex + 1 : colIndex - 1);
  };

  /**
   * شرح نزدیک‌ترین ردیفِ بالاتر را که شرح دارد در این ردیف می‌گذارد؛
   * برای ردیف اول (یا وقتی هیچ ردیف بالاتری شرح ندارد) از شرح سند استفاده می‌کند.
   */
  const copyPrevDescription = (idx: number) => {
    let source = '';
    for (let i = idx - 1; i >= 0; i--) {
      if (rows[i].description.trim()) { source = rows[i].description; break; }
    }
    if (!source) source = description;
    if (!source.trim()) return;
    updateRow(idx, { description: source });
    // مکان‌نما در همان فیلد بماند تا کاربر در صورت نیاز ادامه‌اش را بنویسد
    requestAnimationFrame(() => {
      document.querySelector<HTMLInputElement>(`[data-journal-row-description="${idx}"]`)?.focus();
    });
  };

  // ── پیش‌نویس خودکار ─────────────────────────────────────────────
  // سند حسابداری طولانی‌ترین فرم سیستم است؛ از دست دادن ده ردیف زده‌شده
  // به‌خاطر رفتن به صفحه‌ی دیگر، بدترین تجربه‌ی ممکن است.
  const journalDraftEnabled = !isEdit || initialEntry?.status === 'draft';
  const journalDraft = useFormDraft({
    tenantId,
    kind: 'journal-entry',
    docId: initialEntry?.id ?? null,
    baseVersion:
      (initialEntry as { updated_at?: string } | undefined)?.updated_at ?? initialEntry?.created_at ?? null,
    value: { fiscalYearId, entryDate, description, referenceNumber, rows },
    enabled: journalDraftEnabled,
    label: initialEntry ? `سند ${initialEntry.document_number}` : 'سند حسابداری جدید',
    href: initialEntry
      ? `/tenants/${tenantId}/accounting/journal/${initialEntry.id}/edit`
      : `/tenants/${tenantId}/accounting/journal/new`,
    onRestore: (d) => {
      setFiscalYearId(d.fiscalYearId);
      setEntryDate(d.entryDate);
      setDescription(d.description);
      setReferenceNumber(d.referenceNumber);
      if (Array.isArray(d.rows) && d.rows.length > 0) {
        // پیش‌نویس‌های قبل از تفصیلی جدید شکل قدیم دارند (dimensions)؛
        // بدون این، row.tafsilis خالی می‌ماند و فرم هنگام ذخیره می‌شکست.
        setRows(
          d.rows.map((r) => {
            const { dimensions: _legacy, ...rest } = r as LineRow & { dimensions?: unknown };
            void _legacy;
            return {
              ...rest,
              tafsilis: Array.isArray(rest.tafsilis) ? rest.tafsilis : [],
              kolId: rest.kolId ?? rest.account?.parent_id ?? null,
            };
          }),
        );
      }
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const showValidationError = (message: string) => {
      setError(message);
      setIsBannerDismissed(false);
      setBannerVersion((version) => version + 1);
    };

    setError(null);
    setIsBannerDismissed(false);
    setBannerVersion((version) => version + 1);

    // اعتبارسنجی
    if (!fiscalYearId) {
      showValidationError('دوره مالی را انتخاب کنید');
      return;
    }
    if (!entryDate || !/^\d{4}-\d{2}-\d{2}$/.test(entryDate)) {
      showValidationError('تاریخ سند نامعتبر است');
      return;
    }
    if (!effectiveFiscalYear) {
      showValidationError('دوره مالی فعال برای ثبت سند پیدا نشد');
      return;
    }
    if (entryDate < effectiveFiscalYear.start_date || entryDate > effectiveFiscalYear.end_date) {
      showValidationError(
        `تاریخ سند باید در بازه دوره مالی فعال باشد (${formatFiscalDate(effectiveFiscalYear.start_date)} تا ${formatFiscalDate(effectiveFiscalYear.end_date)})`
      );
      return;
    }
    if (!description.trim()) {
      showValidationError('شرح سند الزامی است');
      return;
    }
    for (const [idx, r] of rows.entries()) {
      if (!r.account) {
        showValidationError(`ردیف ${toFa(idx + 1)}: ${r.kolId ? 'معین' : 'کل و معین'} را انتخاب کنید`);
        return;
      }
      if (tafsiliMissing(r)) {
        showValidationError(`ردیف ${toFa(idx + 1)}: این معین تفصیلی دارد؛ انتخاب تفصیلی الزامی است`);
        focusCell(idx, 2);
        return;
      }
      const debit = Number(r.debit) || 0;
      const credit = Number(r.credit) || 0;
      if (debit === 0 && credit === 0) {
        showValidationError(`ردیف ${toFa(idx + 1)}: مقدار بدهکار یا بستانکار را وارد کنید`);
        return;
      }
      if (debit > 0 && credit > 0) {
        showValidationError(`ردیف ${toFa(idx + 1)}: نمی‌تواند هم بدهکار و هم بستانکار باشد`);
        return;
      }

    }

    // سند ناتراز رد نمی‌شود: به‌صورت پیش‌نویس ذخیره می‌شود تا کاربر کار نیمه‌تمام
    // را از دست ندهد. بک‌اند هم پیش‌نویس ناتراز را می‌پذیرد و فقط هنگام «موقت»
    // یا «قطعی» کردن، تراز را اجبار می‌کند — پس سند ناتراز هیچ‌وقت وارد دفاتر نمی‌شود.
    if (!isBalanced) {
      const ok = await confirmAction(
        `این سند تراز نیست: جمع بدهکار و بستانکار ${formatNumber(Math.abs(diff))} ریال اختلاف دارد.\n` +
        'می‌توانید آن را به‌صورت پیش‌نویس ذخیره کنید و بعداً اصلاح کنید؛ ' +
        'تا وقتی تراز نشود، موقت یا قطعی نمی‌شود و در گزارش‌ها اثری ندارد.',
        { title: 'سند ناتراز', confirmLabel: 'ذخیره به‌عنوان پیش‌نویس ناتراز', cancelLabel: 'بازگشت و اصلاح' },
      );
      if (!ok) return;
    }

    // ساخت input
    const input = {
      fiscal_year_id: isEdit ? fiscalYearId : (effectiveFiscalYear?.id ?? fiscalYearId),
      entry_date: entryDate,
      description: description.trim(),
      reference_number: referenceNumber.trim() || undefined,
      lines: rows.map((r) => ({
        account_id: r.account!.id,
        description: r.description || undefined,
        debit: r.debit || '0',
        credit: r.credit || '0',
        tafsili_ids: r.tafsilis.length ? r.tafsilis.map((t) => t.id) : undefined,
      })),
    };

    startTransition(async () => {
      const result = isEdit && initialEntry
        ? await updateJournalAction(tenantId, initialEntry.id, input, !!initialEntry.posting_source)
        : await createJournalAction(tenantId, input);

      if (result.ok && result.data) {
        journalDraft.clear();
        const id = isEdit ? initialEntry?.id : (result.data.id as string);
        if (!isEdit && id && queuedFiles.length > 0) {
          const failed: string[] = [];
          for (const file of queuedFiles) {
            const e = await uploadJournalAttachment(tenantId, id, file);
            if (e) failed.push(e);
          }
          if (failed.length > 0) {
            window.alert(`سند ذخیره شد، ولی بارگذاری بعضی پیوست‌ها ناموفق بود:\n${failed.join('\n')}\n\nمی‌توانید از صفحه‌ی سند دوباره اضافه‌شان کنید.`);
          }
        }
        router.push(`/tenants/${tenantId}/accounting/journal/${id}?saved=1`);
      } else {
        showValidationError(result.message ?? 'خطا در ذخیره سند');
      }
    });
  };

  return (
    <>
    <style>{`
      .journal-entry-print { display: none; }

      @media print {
        body * { visibility: hidden !important; }
        .journal-entry-print, .journal-entry-print * { visibility: visible !important; }

        @page { size: A4; margin: 0; }

        body {
          background: #fff !important;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .journal-entry-print {
          --ink: #1f2937;
          --ink2: #4b5563;
          --ink3: #9ca3af;
          --line: #e5e7eb;
          --line2: #f3f4f6;
          --accent: #2451a8;
          --soft: #f7f9fc;
          --debit: #2451a8;
          --credit: #15803d;
          --stamp: #b04135;
          display: block !important;
          position: absolute;
          inset: 0;
          background: #fff;
          color: var(--ink);
          direction: rtl;
          font-family: Vazirmatn, Tahoma, Arial, sans-serif;
        }

        .print-sheet {
          width: 210mm;
          height: 297mm;
          margin: 0;
          padding: 14mm 12mm 12mm;
          display: grid;
          grid-template-rows: auto auto 1fr auto auto;
          background: #fff;
          page-break-after: always;
          break-after: page;
          box-sizing: border-box;
          overflow: hidden;
        }
        .print-sheet:last-child { page-break-after: auto; break-after: auto; }
        .print-head { grid-row: 1; }
        .print-top-extras { grid-row: 2; }
        .print-body { grid-row: 3; min-height: 0; overflow: hidden; padding-top: 14px; padding-bottom: 16px; }
        .print-bottom-block { grid-row: 4; padding-top: 14px; }
        .print-foot-wrap { grid-row: 5; }

        .print-head {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          gap: 16px;
          padding-bottom: 14px;
          border-bottom: 1px solid var(--line);
        }

        .print-brand { display: flex; align-items: center; gap: 12px; }
        .print-logo {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          background: var(--ink);
          color: #fff;
          display: grid;
          place-items: center;
          font-size: 22px;
          font-weight: 900;
        }
        .print-brand-name { font-size: 18px; font-weight: 800; color: var(--ink); }
        .print-brand-sub { font-size: 10.5px; color: var(--ink3); margin-top: 3px; font-weight: 500; }
        .print-title { text-align: center; padding: 4px 18px; }
        .print-title h1 { font-size: 22px; font-weight: 800; color: var(--ink); line-height: 1.1; margin: 0; }
        .print-corner { text-align: left; direction: ltr; font-feature-settings: "tnum"; }
        .print-corner .lbl { font-size: 10px; color: var(--ink3); font-weight: 600; }
        .print-corner .val { font-size: 20px; font-weight: 800; color: var(--accent); line-height: 1; margin-top: 3px; }

        .print-meta {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          padding-top: 16px;
        }
        .print-meta-cell { padding: 8px 14px; border-left: 1px solid var(--line); }
        .print-meta-cell:last-child { border-left: none; padding-left: 0; }
        .print-meta-cell:first-child { padding-right: 0; }
        .print-meta-cell .k { font-size: 10.5px; color: var(--ink3); font-weight: 600; margin-bottom: 4px; }
        .print-meta-cell .v { font-size: 13px; font-weight: 700; color: var(--ink); }
        .print-pill {
          display: inline-block;
          padding: 1px 9px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
          background: #dcfce7;
          color: #15803d;
        }

        .print-narration {
          margin-top: 14px;
          padding: 10px 0;
          display: flex;
          gap: 10px;
          align-items: baseline;
          border-top: 1px solid var(--line);
          border-bottom: 1px solid var(--line);
        }
        .print-narration .k { font-size: 11px; color: var(--ink3); font-weight: 700; flex-shrink: 0; }
        .print-narration .v { font-size: 12.5px; color: var(--ink); line-height: 1.7; }

        .print-entries {
          width: 100%;
          border-collapse: collapse;
          font-size: 12px;
        }
        .print-entries tr { page-break-inside: avoid; break-inside: avoid; }
        .print-entries th {
          background: var(--soft);
          color: var(--ink2);
          font-weight: 700;
          font-size: 11px;
          padding: 9px 8px;
          text-align: center;
          border-top: 1px solid var(--ink);
          border-bottom: 1px solid var(--ink);
        }
        .print-entries td {
          padding: 10px 8px;
          border-bottom: 1px solid var(--line2);
          vertical-align: middle;
          color: var(--ink);
        }
        .print-entries .num { text-align: center; color: var(--ink3); font-weight: 600; width: 32px; }
        .print-entries .code { text-align: center; color: var(--ink2); width: 70px; font-weight: 600; font-feature-settings: "tnum"; }
        .print-entries .acc { font-weight: 700; width: 26%; }
        .print-entries .sub-acc { font-size: 10.5px; color: var(--ink3); font-weight: 500; margin-top: 2px; }
        .print-entries .desc { color: var(--ink2); font-size: 11.5px; }
        .print-entries .amt { text-align: left; font-weight: 700; width: 90px; padding-left: 12px; font-feature-settings: "tnum"; }
        .print-entries .amt.d { color: var(--debit); }
        .print-entries .amt.c { color: var(--credit); }
        .print-entries .amt.zero { color: var(--ink3); font-weight: 400; }
        .print-entries .carry-from td {
          background: #fff7ed;
          border-top: 1px solid var(--ink2);
          border-bottom: 1px dashed var(--line);
          padding: 8px 8px;
          font-weight: 700;
          font-size: 11.5px;
          color: var(--ink);
        }
        .print-entries .carry-from .lbl { text-align: right; padding-right: 12px; color: var(--ink2); }
        .print-entries .page-subtotal td {
          background: var(--soft);
          border-top: 1px dashed var(--ink2);
          padding: 8px 8px;
          font-weight: 700;
          font-size: 11.5px;
          color: var(--ink2);
        }
        .print-entries .page-subtotal .lbl { text-align: right; padding-right: 12px; }
        .print-entries .carry-to td {
          background: #f0f9ff;
          border-top: 1px dashed var(--line);
          border-bottom: 1px solid var(--ink2);
          padding: 8px 8px;
          font-weight: 800;
          font-size: 12px;
          color: var(--ink);
        }
        .print-entries .carry-to .lbl { text-align: right; padding-right: 12px; color: var(--ink2); }
        .print-entries .grand-total td {
          border-top: 1px solid var(--ink);
          border-bottom: 1px solid var(--ink);
          background: var(--soft);
          padding: 11px 8px;
          font-weight: 800;
          font-size: 13px;
        }
        .print-entries .grand-total .lbl { text-align: right; padding-right: 12px; }

        .print-words {
          margin-top: 14px;
          display: flex;
          gap: 12px;
          align-items: baseline;
          padding: 8px 0;
        }
        .print-words .k { font-size: 11px; font-weight: 700; color: var(--ink3); flex-shrink: 0; }
        .print-words .v {
          font-size: 13.5px;
          font-weight: 700;
          color: var(--ink);
          padding: 4px 14px;
          border: 1px dashed var(--ink2);
          border-radius: 6px;
          flex: 1;
        }

        .print-signatures {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 24px;
          padding-top: 14px;
          break-inside: avoid;
          page-break-inside: avoid;
        }
        .print-sig { text-align: center; position: relative; }
        .print-sig .role { font-size: 11px; color: var(--ink2); font-weight: 700; margin-bottom: 50px; }
        .print-sig .name { font-size: 11px; color: var(--ink2); font-weight: 600; margin-bottom: 4px; min-height: 14px; }
        .print-sig .line { border-top: 1px solid var(--ink2); padding-top: 6px; font-size: 10.5px; color: var(--ink3); font-weight: 500; }
        .print-foot {
          padding-top: 10px;
          border-top: 1px solid var(--line);
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 10px;
          color: var(--ink3);
          font-weight: 500;
        }
        .print-foot .left { display: flex; gap: 14px; }
        .print-foot b { color: var(--ink2); font-weight: 700; }
        .print-cont-note {
          margin-top: 10px;
          margin-bottom: 12px;
          font-size: 11px;
          color: var(--ink3);
          font-weight: 700;
          text-align: center;
          padding: 6px;
          border: 1px dashed var(--line);
          border-radius: 6px;
        }
      }
    `}</style>

    {initialEntry?.posting_source && (

      <Alert variant="warning" className="mb-4">{autoVoucherWarning('ویرایش')} ثبت مجدد مدرک مبدأ («{initialEntry.posting_source.document_type_title}») این تغییرات را بازنویسی می‌کند.</Alert>

    )}

    <form
      // پیام‌های فارسی خود فرم به‌جای پیام انگلیسی مرورگر (Please fill out this field)
      noValidate
      onSubmit={handleSubmit}
      onKeyDown={handleFormKeyDown}
      className="flex flex-col gap-6 overflow-visible pb-44"
    >
      <DraftRestoredBanner draft={journalDraft} />
      {/* Header fields */}
      <div className="grid shrink-0 grid-cols-1 md:grid-cols-4 gap-4">
        <FormField label="شرح سند" required htmlFor="description" className="md:col-span-2">
          <Input
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </FormField>

        <FormField label="تاریخ سند" required htmlFor="entry_date">
              <JalaliDateInput
                id="entry_date"
                value={entryDate}
                onChange={setEntryDate}
                min={effectiveFiscalYear?.start_date}
                max={effectiveFiscalYear?.end_date}
                required
              />
            </FormField>

        <FormField label="شماره عطف" htmlFor="reference_number" >
          <Input
            id="reference_number"
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
          />
        </FormField>
      </div>

      {/* Lines table */}
      <div className="flex flex-col space-y-2">
        <div className="flex shrink-0 items-center justify-between">
          <h3 className="text-sm font-medium text-[var(--text-primary)]">
            ردیف‌های سند
          </h3>
          <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
            {toFa(rows.length)} ردیف
          </span>
        </div>

        <div
          className="overflow-x-auto rounded-lg border border-[var(--border-primary)]"
          data-journal-lines-scroll
        >
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead className="sticky top-0 z-10 bg-[var(--bg-secondary)] text-xs font-medium text-[var(--text-secondary)]">
              <tr>
                <th className="border-b border-[var(--border-primary)] px-3 py-2.5 text-center w-12">ردیف</th>
                <th className="border-b border-[var(--border-primary)] px-3 py-2.5 text-start w-[15%]">کل</th>
                <th className="border-b border-[var(--border-primary)] px-3 py-2.5 text-start w-[18%]">معین</th>
                <th className="border-b border-[var(--border-primary)] px-3 py-2.5 text-start w-[17%]">تفصیلی</th>
                <th className="border-b border-[var(--border-primary)] px-3 py-2.5 text-start">شرح ردیف</th>
                <th className="border-b border-[var(--border-primary)] px-3 py-2.5 text-end w-36">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
                    بدهکار
                  </span>
                </th>
                <th className="border-b border-[var(--border-primary)] px-3 py-2.5 text-end w-36">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[var(--brand-primary)]" />
                    بستانکار
                  </span>
                </th>
                <th className="border-b border-[var(--border-primary)] px-2 py-2.5 w-20"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const isDebit = Number(row.debit) > 0;
                const isCredit = Number(row.credit) > 0;
                return (
                <tr
                  key={row.rowKey}
                  className={cn(
                    'group transition-colors',
                    idx % 2 === 1 && 'bg-[var(--bg-secondary)]/40',
                    'hover:bg-[var(--interactive-hover)]/60 focus-within:bg-[var(--interactive-hover)]/70'
                  )}
                >
                  <td className="border-b border-[var(--border-primary)]/60 px-3 py-2.5 align-middle text-center">
                    <span className={cn(
                      'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium tabular-nums',
                      isDebit && 'bg-[var(--success)]/15 text-[var(--success)]',
                      isCredit && 'bg-[var(--brand-primary)]/15 text-[var(--brand-primary)]',
                      !isDebit && !isCredit && 'bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]'
                    )}>
                      {toFa(idx + 1)}
                    </span>
                  </td>
                  <td className="border-b border-[var(--border-primary)]/60 px-2 py-2.5 align-middle" data-journal-row={idx} data-journal-col={0}>
                    <KolPicker
                      index={chart}
                      value={row.kolId}
                      onChange={(kolId) =>
                        // کل عوض شد: معین و تفصیلی‌های کلِ قبلی دیگر معتبر نیستند
                        updateRow(idx, kolId === row.kolId ? {} : { kolId, account: null, tafsilis: [] })
                      }
                      onMoenShortcut={(m) => {
                        updateRow(idx, { kolId: m.parent_id ?? null, account: m, tafsilis: m.id === row.account?.id ? row.tafsilis : [] });
                        focusCell(idx, 2);
                      }}
                      onSelectComplete={() => focusCell(idx, 1)}
                    />
                  </td>
                  <td className="border-b border-[var(--border-primary)]/60 px-2 py-2.5 align-middle" data-journal-row={idx} data-journal-col={1}>
                    <MoenPicker
                      index={chart}
                      kolId={row.kolId}
                      value={row.account?.id ?? null}
                      onChange={(m) =>
                        // تفصیلی‌های مجاز به معین بسته‌اند؛ با عوض شدن معین پاک می‌شوند
                        updateRow(idx, { account: m, tafsilis: m.id === row.account?.id ? row.tafsilis : [] })
                      }
                      onSelectComplete={() => focusCell(idx, 2)}
                      onCreate={(name) => setCreateMoen({ rowIdx: idx, name, kolId: row.kolId })}
                    />
                  </td>
                  <td className="border-b border-[var(--border-primary)]/60 px-2 py-2.5 align-middle" data-journal-row={idx} data-journal-col={2}>
                    <TafsiliPicker
                      tenantId={tenantId}
                      moenId={row.account?.is_postable ? row.account.id : null}
                      moenCode={row.account?.code ?? ''}
                      value={row.tafsilis}
                      onChange={(next) => updateRow(idx, { tafsilis: next })}
                      required={tafsiliMissing(row)}
                    />
                  </td>
                  <td className="border-b border-[var(--border-primary)]/60 px-2 py-2.5 align-middle" data-journal-row={idx} data-journal-col={3}>
                    <Input
                      value={row.description}
                      onChange={(e) => updateRow(idx, { description: e.target.value })}
                      placeholder="شرح..."
                      data-journal-row-description={idx}
                      iconEnd={
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => copyPrevDescription(idx)}
                          title="کپی شرح ردیف قبلی (برای ردیف اول: شرح سند)"
                          aria-label="کپی شرح ردیف قبلی"
                          className="flex h-7 w-7 items-center justify-center rounded text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
                        >
                          <Copy size={13} />
                        </button>
                      }
                    />
                  </td>
                  <td className="border-b border-[var(--border-primary)]/60 px-2 py-2.5 align-middle" data-journal-row={idx} data-journal-col={4}>
                    <MoneyInput
                      value={row.debit}
                      onChange={(v) => updateRow(idx, { debit: v, credit: v ? '' : row.credit })}
                    />
                  </td>
                  <td className="border-b border-[var(--border-primary)]/60 px-2 py-2.5 align-middle" data-journal-row={idx} data-journal-col={5}>
                    <MoneyInput
                      value={row.credit}
                      onChange={(v) => updateRow(idx, { credit: v, debit: v ? '' : row.debit })}
                    />
                  </td>
                  <td className="border-b border-[var(--border-primary)]/60 px-2 py-2.5 align-middle">
                    <div className="flex items-center justify-end gap-0.5 opacity-50 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={() => handleDuplicateRow(idx)}
                        className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
                        aria-label="کپی ردیف"
                        title="کپی ردیف"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(idx)}
                        disabled={rows.length <= 2}
                        className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--danger)] disabled:opacity-30 disabled:cursor-not-allowed"
                        aria-label="حذف ردیف"
                        title="حذف ردیف"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
              {/* ردیف افزودن سریع */}
              <tr>
                <td colSpan={7} className="px-2 py-2">
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-[var(--border-primary)] py-2.5 text-xs font-medium text-[var(--text-tertiary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                  >
                    <Plus size={14} />
                    افزودن ردیف جدید
                    <kbd className="rounded bg-[var(--bg-tertiary)] px-1.5 py-0.5 text-[10px] text-[var(--text-tertiary)]">F2</kbd>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>

      {initialEntry ? (
        <JournalAttachments tenantId={tenantId} entryId={initialEntry.id} />
      ) : (
        <JournalAttachments tenantId={tenantId} entryId={null} queued={queuedFiles} onQueuedChange={setQueuedFiles} />
      )}

      {error && !isBannerDismissed && (
        <div className="fixed bottom-24 left-0 right-64 z-50">
          <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setIsBannerDismissed(true)}
              className="absolute end-6 top-2 z-10 flex h-7 w-7 items-center justify-center rounded text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)] sm:end-8 lg:end-10"
              aria-label="بستن پیام"
              title="بستن"
            >
              <X size={14} />
            </button>

            {error && (
            <Alert variant="danger" title="خطا" className="shadow-lg">
              {error}
            </Alert>
            )}
          </div>
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-64 z-40 border-t border-[var(--border-primary)] bg-[var(--bg-primary)]/95 backdrop-blur">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* ردیف جمع و موازنه */}
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-[var(--border-primary)] py-2.5">
            <div className="flex items-center gap-5">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-tertiary)]">جمع بدهکار</span>
                <span className="font-semibold tabular-nums text-[var(--success)]">
                  {totalDebit > 0 ? formatNumber(totalDebit) : '۰'}
                </span>
              </div>
              <div className="h-6 w-px bg-[var(--border-primary)]" />
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-tertiary)]">جمع بستانکار</span>
                <span className="font-semibold tabular-nums text-[var(--brand-primary)]">
                  {totalCredit > 0 ? formatNumber(totalCredit) : '۰'}
                </span>
              </div>
              {isBalanced && totalDebit > 0 && (
                <>
                  <div className="hidden h-6 w-px bg-[var(--border-primary)] lg:block" />
                  <div className="hidden items-center gap-2 lg:flex">
                    <span className="text-xs text-[var(--text-tertiary)]">به حروف:</span>
                    <span className="max-w-md truncate text-xs font-medium text-[var(--text-primary)]" title={amountToPersianWords(totalDebit)}>
                      {amountToPersianWords(totalDebit)}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div>
              {totalDebit === 0 && totalCredit === 0 ? (
                <span className="text-xs text-[var(--text-tertiary)]">مبلغی وارد نشده</span>
              ) : isBalanced ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success)]/15 px-3 py-1 text-xs font-medium text-[var(--success)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
                  سند موازنه است
                </span>
              ) : (
                <span className="inline-flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--danger)]/15 px-3 py-1 text-xs font-medium text-[var(--danger)]">
                    <span className="h-2 w-2 rounded-full bg-[var(--danger)]" />
                    اختلاف: <span className="tabular-nums">{formatNumber(Math.abs(diff))}</span>
                  </span>
                  <button
                    type="button"
                    onClick={balanceLastRow}
                    title="مانده را در ردیف خالی بگذار (F4)"
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--color-brand-600)] px-2.5 py-1 text-xs font-medium text-[var(--color-brand-600)] transition-colors hover:bg-[var(--color-brand-600)] hover:text-white"
                  >
                    <Scale size={12} />
                    تراز کن
                    <kbd className="font-mono text-[10px] opacity-70">F4</kbd>
                  </button>
                </span>
              )}
            </div>
          </div>

          {/* راهنمای میانبرها — همیشه در دید، بدون اشغال فضا */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-[11px] text-[var(--text-tertiary)]" data-no-print>
            <span className="inline-flex items-center gap-1"><kbd className="rounded border border-[var(--border-primary)] px-1 font-mono">F2</kbd> ردیف جدید</span>
            <span className="inline-flex items-center gap-1"><kbd className="rounded border border-[var(--border-primary)] px-1 font-mono">F4</kbd> تراز خودکار</span>
            <span className="inline-flex items-center gap-1"><kbd className="rounded border border-[var(--border-primary)] px-1 font-mono">Ctrl+D</kbd> کپی ردیف</span>
            <span className="inline-flex items-center gap-1"><kbd className="rounded border border-[var(--border-primary)] px-1 font-mono">Enter</kbd> فیلد بعدی</span>
            <span className="inline-flex items-center gap-1"><kbd className="rounded border border-[var(--border-primary)] px-1 font-mono">↑ ↓</kbd> بین ردیف‌ها</span>
          </div>

          {/* مبلغ به حروف برای صفحه‌های کوچک */}
          {isBalanced && totalDebit > 0 && (
            <div className="flex items-start gap-2 border-b border-[var(--border-primary)] py-2 lg:hidden">
              <span className="shrink-0 text-[11px] text-[var(--text-tertiary)]">به حروف:</span>
              <span className="text-xs font-medium leading-5 text-[var(--text-primary)]">
                {amountToPersianWords(totalDebit)}
              </span>
            </div>
          )}

          {/* دکمه‌ها */}
          <div className="flex items-center justify-between gap-3 py-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              iconStart={<Printer size={14} />}
              onClick={handlePrint}
            >
              چاپ
            </Button>

            <div className="flex items-center gap-2">
              <DraftSavedIndicator draft={journalDraft} />
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.back()}
                disabled={pending}
              >
                انصراف
              </Button>
              <Button type="submit" variant="primary" loading={pending}>
                {pending ? 'در حال ذخیره...' : isEdit ? 'به‌روزرسانی سند' : 'ذخیره به عنوان پیش‌نویس'}
              </Button>
            </div>
          </div>
        </div>
      </div>
      {/* ساخت سریع معین از ورودی معین ردیف — کلِ همان ردیف از پیش انتخاب‌شده */}
      <QuickAccountDialog
        tenantId={tenantId}
        open={createMoen !== null}
        initialName={createMoen?.name ?? ''}
        initialKolId={createMoen?.kolId ?? null}
        onClose={() => setCreateMoen(null)}
        onCreated={(acc) => {
          const idx = createMoen?.rowIdx ?? 0;
          chart.reload();
          updateRow(idx, { kolId: acc.parent_id ?? null, account: acc, tafsilis: [] });
          focusCell(idx, 2);
        }}
      />
    </form>

    {/* Measure pass: اندازه‌گیری ارتفاع واقعی سطرها برای صفحه‌بندی دقیق */}
    <table
      aria-hidden="true"
      className="voucher-entries"
      style={{ position: 'fixed', top: 0, left: '-99999px', width: '186mm', borderCollapse: 'collapse', fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif', pointerEvents: 'none', zIndex: -1 }}
    >
      <colgroup>
        <col style={{ width: '4%' }} />
        <col style={{ width: '9%' }} />
        <col style={{ width: '24%' }} />
        <col style={{ width: '27%' }} />
        <col style={{ width: '18%' }} />
        <col style={{ width: '18%' }} />
      </colgroup>
      <tbody ref={printMeasureRef}>
        {printLines.map((line) => {
          const row = rows[line.line_no - 1];
          return (
            <tr key={`m-jf-${line.id}`} data-measure-row>
              <td className="num">{toFa(line.line_no)}</td>
              <td className="code">{row?.account ? toFa(row.account.code) : '—'}</td>
              <td className="acc">
                {row?.account?.name ?? '—'}
                {row && renderPrintDimensionSubtitle(row) && (
                  <div className="sub-acc">{renderPrintDimensionSubtitle(row)}</div>
                )}
              </td>
              <td className="desc">{line.description.trim() || '—'}</td>
              <td className="amt d">{Number(line.debit) > 0 ? formatNumber(line.debit) : '—'}</td>
              <td className="amt c">{Number(line.credit) > 0 ? formatNumber(line.credit) : '—'}</td>
            </tr>
          );
        })}
      </tbody>
    </table>

    <section className="journal-entry-print" aria-hidden="true">
      {printReady && printPages.map((page, pageIdx) => {
        const totalPages = printPages.length;
        return (
          <div className="print-sheet" key={`journal-entry-print-page-${page.startIndex}`}>
            <div className="print-head">
              <div className="print-brand">
                <div className="print-logo">{tenantInitial}</div>
                <div>
                  <div className="print-brand-name">{tenantName}</div>
                  <div className="print-brand-sub">
                    {tenantOfficialName}
                    {tenantIdentifiers ? ` · ${tenantIdentifiers}` : ''}
                  </div>
                </div>
              </div>

              <div className="print-title">
                <h1>سند حسابداری</h1>
              </div>

              <div className="print-corner">
                <div className="lbl">شماره سند</div>
                <div className="val">{printDocumentNumber}</div>
              </div>
            </div>

            <div className="print-top-extras">
              {page.isFirst && (
                <>
                  <div className="print-meta">
                    <div className="print-meta-cell">
                      <div className="k">تاریخ ثبت</div>
                      <div className="v">{printEntryDate}</div>
                    </div>
                    <div className="print-meta-cell">
                      <div className="k">شماره عطف</div>
                      <div className="v">{referenceNumber.trim() || '—'}</div>
                    </div>
                    <div className="print-meta-cell">
                      <div className="k">وضعیت سند</div>
                      <div className="v"><span className="print-pill">{isBalanced ? 'موازن' : 'نامتوازن'}</span></div>
                    </div>
                  </div>

                  <div className="print-narration">
                    <span className="k">شرح کلی:</span>
                    <span className="v">{description.trim() || '—'}</span>
                  </div>
                </>
              )}
            </div>

            <div className="print-body">
              <table className="print-entries">
                <colgroup>
                  <col style={{ width: '4%' }} />
                  <col style={{ width: '9%' }} />
                  <col style={{ width: '24%' }} />
                  <col style={{ width: '27%' }} />
                  <col style={{ width: '18%' }} />
                  <col style={{ width: '18%' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>ردیف</th>
                    <th>کد حساب</th>
                    <th>نام حساب</th>
                    <th>شرح ردیف</th>
                    <th>بدهکار (ریال)</th>
                    <th>بستانکار (ریال)</th>
                  </tr>
                </thead>
                <tbody>
                  {!page.isFirst && (
                    <tr className="carry-from">
                      <td colSpan={4} className="lbl">نقل از صفحه قبل</td>
                      <td className="amt d">{formatNumber(page.carryFromPrev.debit)}</td>
                      <td className="amt c">{formatNumber(page.carryFromPrev.credit)}</td>
                    </tr>
                  )}

                  {page.rows.map((line) => {
                    const row = rows[line.line_no - 1];
                    return (
                      <tr key={line.id}>
                        <td className="num">{toFa(line.line_no)}</td>
                        <td className="code">{row?.account ? toFa(row.account.code) : '—'}</td>
                        <td className="acc">
                          {row?.account?.name ?? '—'}
                          {row && renderPrintDimensionSubtitle(row) && (
                            <div className="sub-acc">{renderPrintDimensionSubtitle(row)}</div>
                          )}
                        </td>
                        <td className="desc">{line.description.trim() || '—'}</td>
                        <td className={Number(line.debit) > 0 ? 'amt d' : 'amt zero'}>
                          {Number(line.debit) > 0 ? formatNumber(line.debit) : '—'}
                        </td>
                        <td className={Number(line.credit) > 0 ? 'amt c' : 'amt zero'}>
                          {Number(line.credit) > 0 ? formatNumber(line.credit) : '—'}
                        </td>
                      </tr>
                    );
                  })}

                  {!page.isLast && (
                    <>
                      <tr className="page-subtotal">
                        <td colSpan={4} className="lbl">جمع این صفحه</td>
                        <td className="amt d">{formatNumber(page.pageTotals.debit)}</td>
                        <td className="amt c">{formatNumber(page.pageTotals.credit)}</td>
                      </tr>
                      <tr className="carry-to">
                        <td colSpan={4} className="lbl">نقل به صفحه بعد</td>
                        <td className="amt d">{formatNumber(page.carryToNext.debit)}</td>
                        <td className="amt c">{formatNumber(page.carryToNext.credit)}</td>
                      </tr>
                    </>
                  )}

                  {page.isLast && (
                    <tr className="grand-total">
                      <td colSpan={4} className="lbl">جمع کل سند</td>
                      <td className="amt d">{totalDebit > 0 ? formatNumber(totalDebit) : '—'}</td>
                      <td className="amt c">{totalCredit > 0 ? formatNumber(totalCredit) : '—'}</td>
                    </tr>
                  )}
                </tbody>
              </table>

              {!page.isLast && (
                <div className="print-cont-note">ادامه دارد ←</div>
              )}

              {page.isLast && (
                <div className="print-words">
                  <span className="k">مبلغ به حروف:</span>
                  <span className="v">{amountToPersianWords(totalDebit)}</span>
                </div>
              )}
            </div>

            <div className="print-bottom-block">
              <div className="print-signatures">
                <div className="print-sig">
                  <div className="role">تنظیم کننده</div>
                  <div className="name">&nbsp;</div>
                  <div className="line">امضاء و تاریخ</div>
                </div>
                <div className="print-sig">
                  <div className="role">مدیر مالی</div>
                  <div className="name">&nbsp;</div>
                  <div className="line">امضاء و تاریخ</div>
                </div>
                <div className="print-sig">
                  <div className="role">مدیرعامل</div>
                  <div className="name">&nbsp;</div>
                  <div className="line">امضاء و تاریخ</div>
                </div>
              </div>
            </div>

            <div className="print-foot-wrap">
              <div className="print-foot">
                <div className="left">
                  <span><b>شماره سند:</b> {printDocumentNumber}</span>
                  <span><b>چاپ:</b> {toFa(printDate || '—')}</span>
                  {totalPages > 1 && (
                    <span><b>صفحه:</b> {toFa(pageIdx + 1)} از {toFa(totalPages)}</span>
                  )}
                </div>
                <div>ریکار · نرم افزار جامع حسابداری</div>
              </div>
            </div>
          </div>
        );
      })}
    </section>
    </>
  );
}
