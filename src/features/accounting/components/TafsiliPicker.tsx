'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Plus, Search, X } from 'lucide-react';
import {
  accessibleTafsilisAction,
  createTafsiliAction,
  getMoenTafsiliTypesAction,
  listTafsiliTypesAction,
} from '../actions/tafsili';
import { fullTafsiliCode, type LineTafsili, type Tafsili } from '@/types/api';
import { dropdownPlacement, type DropdownPos } from './dropdownPlacement';

// نام انواع تفصیلی ثابت است؛ یک‌بار در هر بارگذاری برنامه خوانده می‌شود
let typeNamesCache: Promise<Record<number, string>> | null = null;
function tafsiliTypeNames(tenantId: string): Promise<Record<number, string>> {
  if (!typeNamesCache) {
    typeNamesCache = listTafsiliTypesAction(tenantId).then((r) =>
      r.status === 'success' ? Object.fromEntries(r.data.map((t) => [t.id, t.name])) : {},
    );
  }
  return typeNamesCache;
}

type CreateOption = { typeId: number; label: string };

const faDigits = (s: string) => s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

type Props = {
  tenantId: string;
  /** معین ردیف؛ بدون آن انتخابگر غیرفعال است */
  moenId: string | null;
  moenCode: string;
  value: LineTafsili[];
  onChange: (next: LineTafsili[]) => void;
  disabled?: boolean;
  /** معین نوع تفصیلی دارد و هنوز تفصیلی‌ای از آن انواع انتخاب نشده */
  required?: boolean;
};

/**
 * TafsiliPicker — انتخاب تفصیلی برای ردیف سند.
 *
 * جمع‌وجور است چون بیشتر ردیف‌ها یک تفصیلی یا هیچ ندارند: هر تفصیلی یک
 * برچسب کوچک با کد است (نام در tooltip)، و یک ورودی کوچک برای افزودن.
 * بیش از یکی مجاز است ولی جای بیشتری نمی‌گیرد.
 *
 * فقط تفصیلی‌هایی نمایش داده می‌شوند که روی معین همین ردیف مجازند؛
 * سرور همین قاعده را دوباره بررسی می‌کند.
 *
 * صفحه‌کلید: تایپ = جست‌وجو، ↑↓ = حرکت، Enter = انتخاب، Backspace روی
 * ورودی خالی = حذف آخرین، Esc = بستن. Enter وقتی فهرست بسته است به فرم
 * می‌رسد و مثل بقیه‌ی خانه‌ها به خانه‌ی بعد می‌رود.
 */
export function TafsiliPicker({ tenantId, moenId, moenCode, value, onChange, disabled, required }: Props) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Tafsili[]>([]);
  // نتایج فعلی مال کدام متن‌اند — تا Enter وسط تأخیر جست‌وجو نتیجه‌ی کهنه را انتخاب یا چیزی تکراری نسازد
  const [itemsFor, setItemsFor] = useState<string | null>(null);
  const [hi, setHi] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pos, setPos] = useState<DropdownPos | null>(null);
  // ساخت سریع: انواع مجاز این معین + نام انواع
  const [allowed, setAllowed] = useState<{ moenId: string; types: number[]; names: Record<number, string> } | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const place = useCallback(() => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r) return;
    setPos(dropdownPlacement(r, 320));
  }, []);

  // جست‌وجو با تأخیر کوتاه، فقط وقتی فهرست باز است
  useEffect(() => {
    if (!open || !moenId) return;
    const t = window.setTimeout(async () => {
      setLoading(true);
      const r = await accessibleTafsilisAction(tenantId, moenId, q.trim());
      setLoading(false);
      if (r.status === 'success') {
        // حداکثر یکی از هر نوع: نوع‌هایی که در ردیف انتخاب شده‌اند پیشنهاد نمی‌شوند
        const chosenTypes = new Set(value.map((v) => v.type_id));
        setItems(r.data.filter((x) => !chosenTypes.has(x.type_id)));
        setItemsFor(q.trim());
        setHi(0);
      }
    }, 180);
    return () => window.clearTimeout(t);
  }, [open, q, moenId, tenantId, value]);

  useEffect(() => {
    if (!open || !moenId || allowed?.moenId === moenId) return;
    Promise.all([getMoenTafsiliTypesAction(tenantId, moenId), tafsiliTypeNames(tenantId)]).then(([r, names]) =>
      setAllowed({ moenId, types: r.status === 'success' ? r.data.type_ids : [], names }),
    );
  }, [open, moenId, tenantId, allowed?.moenId]);

  // گزینه‌های ساخت: هر نوع مجاز معین، و در آخر «وابسته به همین معین».
  // فقط وقتی چیزی تایپ شده و نتیجه‌ای با همین نام دقیق نیست.
  const text = q.trim();
  const createOptions: CreateOption[] =
    !text || !allowed || allowed.moenId !== moenId || itemsFor !== text || items.some((t) => t.name === text)
      ? []
      : [
          ...[...allowed.types]
            .filter((id) => !value.some((v) => v.type_id === id))
            .sort((a, b) => a - b)
            .map((id) => ({ typeId: id, label: allowed.names[id] ?? `نوع ${id}` })),
          ...(value.some((v) => v.type_id === 0) ? [] : [{ typeId: 0, label: 'وابسته به همین معین' }]),
        ];
  const total = items.length + createOptions.length;

  const create = async (opt: CreateOption) => {
    if (!moenId || creating) return;
    setCreating(true);
    setCreateError(null);
    const r = await createTafsiliAction(tenantId, {
      type_id: opt.typeId,
      moen_id: opt.typeId === 0 ? moenId : null,
      name: text,
    });
    setCreating(false);
    if (r.status === 'error') {
      setCreateError(r.message);
      return;
    }
    pick(r.data);
  };

  useEffect(() => {
    if (!open) return;
    place();
    const close = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', close);
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open, place]);

  const pick = (t: Tafsili) => {
    onChange([...value, { id: t.id, type_id: t.type_id, code: t.code, name: t.name }]);
    setQ('');
    setOpen(false);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const stop = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    if (e.key === 'ArrowDown') {
      stop();
      if (!open) setOpen(true);
      else setHi((h) => Math.min(h + 1, Math.max(total - 1, 0)));
    } else if (e.key === 'ArrowUp' && open) {
      stop();
      setHi((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter' && open && hi < total && itemsFor === q.trim()) {
      stop();
      if (hi < items.length) pick(items[hi]);
      else void create(createOptions[hi - items.length]);
    } else if (e.key === 'Escape' && open) {
      stop();
      setOpen(false);
    } else if (e.key === 'Backspace' && q === '' && value.length > 0) {
      stop();
      onChange(value.slice(0, -1));
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && q !== '') {
      // مکان‌نما داخل متن جست‌وجو حرکت کند، نه به خانه‌ی بعد
      e.stopPropagation();
    }
  };

  const inactive = disabled || !moenId;

  return (
    <div
      ref={boxRef}
      className={`flex h-10 flex-nowrap items-center gap-1 overflow-hidden rounded-md border px-2 text-sm transition-all duration-150 ${
        inactive
          ? 'cursor-not-allowed border-[var(--border-primary)] bg-[var(--bg-secondary)]/50'
          : required
            ? 'cursor-text border-[var(--warning)] bg-[var(--warning)]/5 focus-within:ring-2 focus-within:ring-[var(--warning)]/20'
            : 'cursor-text border-[var(--border-primary)] bg-[var(--bg-primary)] hover:border-[var(--border-secondary)] focus-within:border-[var(--color-brand-500)] focus-within:ring-2 focus-within:ring-[var(--color-brand-500)]/15'
      }`}
      onMouseDown={(e) => {
        if (inactive || (e.target as HTMLElement).closest('button')) return;
        // کلیک موس فهرست را باز می‌کند تا بدون تایپ هم بتوان مرور کرد؛
        // فوکوس با Tab بازش نمی‌کند تا Enter همچنان به خانه‌ی بعد برود.
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }}
    >
      {value.length === 0 && !inactive && (
        <Search size={15} className="shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
      )}
      {value.slice(0, 2).map((t) => (
        <span
          key={t.id}
          title={`${fullTafsiliCode(moenCode, t.code)} ${t.name}`}
          className="inline-flex min-w-0 max-w-[9rem] shrink items-center gap-1 rounded-md bg-[var(--color-brand-500)]/10 py-1 pe-1 ps-2 text-xs font-medium text-[var(--color-brand-600)]"
        >
          <span className="truncate">{t.name}</span>
          {!disabled && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={`حذف ${t.name}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange(value.filter((v) => v.id !== t.id));
              }}
              className="flex h-4 w-4 items-center justify-center rounded hover:bg-[var(--color-brand-500)]/20"
            >
              <X size={12} />
            </button>
          )}
        </span>
      ))}
      {value.length > 2 && (
        <span
          title={value.slice(2).map((t) => t.name).join('، ')}
          className="shrink-0 rounded-md bg-[var(--bg-secondary)] px-1.5 py-1 text-xs tabular-nums text-[var(--text-secondary)]"
        >
          +{faDigits(String(value.length - 2))}
        </span>
      )}
      <input
        ref={inputRef}
        value={q}
        disabled={inactive}
        onChange={(e) => {
          setQ(e.target.value);
          setCreateError(null);
          setOpen(e.target.value.trim() !== '');
        }}
        onKeyDown={onKeyDown}
        placeholder={inactive ? 'ابتدا معین' : value.length ? '' : required ? 'تفصیلی (الزامی)' : 'تفصیلی'}
        aria-label="جست‌وجو و افزودن تفصیلی"
        className="h-8 w-8 min-w-[2rem] flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)] disabled:cursor-not-allowed"
      />

      {open && pos && (
        <div
          className="fixed z-50 overflow-y-auto rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] py-1 shadow-lg"
          style={{ top: pos.top, bottom: pos.bottom, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {loading && items.length === 0 && createOptions.length === 0 ? (
            <div className="flex items-center justify-center gap-2 p-4 text-sm text-[var(--text-tertiary)]">
              <Loader2 size={15} className="animate-spin" /> در حال جست‌وجو…
            </div>
          ) : (
            <>
              {items.length === 0 && (
                <div className="px-3 py-2.5 text-sm text-[var(--text-tertiary)]">
                  {text ? 'تفصیلی‌ای با این عبارت پیدا نشد' : 'برای این معین تفصیلی مجازی تعریف نشده است'}
                </div>
              )}
              {items.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  tabIndex={-1}
                  onMouseEnter={() => setHi(i)}
                  onClick={() => pick(t)}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-start text-sm ${
                    i === hi ? 'bg-[var(--bg-secondary)]' : 'hover:bg-[var(--bg-secondary)]'
                  }`}
                >
                  <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                    {faDigits(fullTafsiliCode(moenCode, t.code))}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[var(--text-primary)]">{t.name}</span>
                  <span className="shrink-0 rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]">{t.type_name}</span>
                </button>
              ))}
              {createOptions.length > 0 && (
                <div className="mt-1 border-t border-[var(--border-primary)] pt-1">
                  <div className="px-3 pb-1 pt-1.5 text-[11px] text-[var(--text-tertiary)]">
                    ساخت تفصیلی جدید — کد خودکار
                  </div>
                  {createOptions.map((opt, k) => {
                    const i = items.length + k;
                    return (
                      <button
                        key={opt.typeId}
                        type="button"
                        tabIndex={-1}
                        disabled={creating}
                        onMouseEnter={() => setHi(i)}
                        onClick={() => void create(opt)}
                        className={`flex w-full items-center gap-2.5 px-3 py-2 text-start text-sm text-[var(--color-brand-600)] disabled:opacity-60 ${
                          i === hi ? 'bg-[var(--color-brand-500)]/10' : 'hover:bg-[var(--color-brand-500)]/10'
                        }`}
                      >
                        {creating && i === hi ? <Loader2 size={15} className="shrink-0 animate-spin" /> : <Plus size={15} className="shrink-0" />}
                        <span className="min-w-0 truncate">
                          ساخت «<span className="font-medium">{text}</span>»
                        </span>
                        <span className="ms-auto shrink-0 rounded bg-[var(--color-brand-500)]/10 px-1.5 py-0.5 text-[11px]">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              {createError && (
                <div className="mx-2 my-1.5 rounded-md bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">{createError}</div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
