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
import { useTenantShell } from '@/components/layout/TenantShellContext';
import { DraftRestoredBanner, DraftSavedIndicator } from '@/lib/drafts/DraftStatus';
import { useGridKeyboardNav } from '@/components/keyboard/useGridKeyboardNav';
import { useClaimLocalShortcuts } from '@/components/keyboard/localShortcuts';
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

import { PrintSheet } from '@/components/print/sheet/PrintSheet';
import { voucherSheetProps } from '@/app/(dashboard)/tenants/[tenantId]/accounting/journal/[entryId]/JournalVoucherPrintView';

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
  const { userId } = useTenantShell();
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

  // F2 ردیف جدید و F4 تراز خودکار، میان‌بر محلی این فرم‌اند؛ میان‌بر
  // سراسری (F4 = حذف) نباید روی آن‌ها عمل کند.
  useClaimLocalShortcuts(['F2', 'F4']);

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

  const [printing, setPrinting] = useState(false);
  const handlePrint = () => setPrinting(true);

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
    userId,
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
        <div className="journal-form-dock fixed bottom-24 left-0 z-50">
          <div className="relative flex w-full flex-col gap-2 px-3 sm:px-4 lg:px-6">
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

      <div className="journal-form-dock fixed bottom-0 left-0 z-40 border-t border-[var(--border-primary)] bg-[var(--bg-primary)]/95 backdrop-blur">
        <div className="w-full px-3 sm:px-4 lg:px-6">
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

    {printing && (() => {
      // سند فرم (حتی ثبت‌نشده) با همان قالب چاپ سند حسابداری
      const lines = rows.map((row, idx) => ({ ...printLines[idx], account_code: row.account?.code, account_name: row.account?.name })).filter((l, idx) => rows[idx].account);
      const entry = {
        ...(initialEntry ?? {}), source: initialEntry?.source ?? 'manual', document_number: initialEntry?.document_number ?? 0,
        entry_date: entryDate, reference_number: referenceNumber, description,
        total_debit: String(lines.reduce((s2, l) => s2 + (Number(l.debit) || 0), 0)), lines,
      } as unknown as JournalEntry;
      const status = initialEntry ? ({ draft: 'پیش‌نویس', temp: 'موقت', final: 'دائم', voided: 'لغوشده' } as Record<string, string>)[initialEntry.status] ?? '' : 'ثبت نشده';
      const base = voucherSheetProps(entry, tenant, {}, status);
      return <PrintSheet {...base} meta={initialEntry ? base.meta : [<>شماره سند: <b>ثبت نشده</b></>, base.meta[1], base.meta[2]]} onDone={() => setPrinting(false)} />;
    })()}
    </>
  );
}
