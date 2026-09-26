'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { accessibleTafsilisAction } from '../actions/tafsili';
import { fullTafsiliCode, type LineTafsili, type Tafsili } from '@/types/api';

const faDigits = (s: string) => s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

type Props = {
  tenantId: string;
  /** معین ردیف؛ بدون آن انتخابگر غیرفعال است */
  moenId: string | null;
  moenCode: string;
  value: LineTafsili[];
  onChange: (next: LineTafsili[]) => void;
  disabled?: boolean;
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
export function TafsiliPicker({ tenantId, moenId, moenCode, value, onChange, disabled }: Props) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Tafsili[]>([]);
  const [hi, setHi] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const place = useCallback(() => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.max(r.width, 260);
    const below = window.innerHeight - r.bottom > 240;
    setPos({ top: below ? r.bottom + 4 : r.top - 244, left: Math.max(8, r.right - width), width });
  }, []);

  // جست‌وجو با تأخیر کوتاه، فقط وقتی فهرست باز است
  useEffect(() => {
    if (!open || !moenId) return;
    const t = window.setTimeout(async () => {
      setLoading(true);
      const r = await accessibleTafsilisAction(tenantId, moenId, q.trim());
      setLoading(false);
      if (r.status === 'success') {
        const chosen = new Set(value.map((v) => v.id));
        setItems(r.data.filter((x) => !chosen.has(x.id)));
        setHi(0);
      }
    }, 180);
    return () => window.clearTimeout(t);
  }, [open, q, moenId, tenantId, value]);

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
      else setHi((h) => Math.min(h + 1, Math.max(items.length - 1, 0)));
    } else if (e.key === 'ArrowUp' && open) {
      stop();
      setHi((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter' && open && items[hi]) {
      stop();
      pick(items[hi]);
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
      className={`flex min-h-8 flex-wrap items-center gap-1 rounded-md border px-1.5 py-1 ${
        inactive
          ? 'border-transparent bg-[var(--bg-secondary)]/40'
          : 'border-[var(--border-primary)] bg-[var(--bg-primary)] focus-within:border-[var(--color-brand-600)]'
      }`}
      onClick={() => !inactive && inputRef.current?.focus()}
    >
      {value.map((t) => (
        <span
          key={t.id}
          title={`${fullTafsiliCode(moenCode, t.code)} ${t.name}`}
          className="inline-flex max-w-full items-center gap-0.5 rounded bg-[var(--color-brand-500)]/10 px-1 py-0.5 text-[11px] text-[var(--color-brand-600)]"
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
              className="rounded hover:bg-[var(--color-brand-500)]/20"
            >
              <X size={10} />
            </button>
          )}
        </span>
      ))}
      <input
        ref={inputRef}
        value={q}
        disabled={inactive}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(e.target.value.trim() !== '');
        }}
        onKeyDown={onKeyDown}
        placeholder={inactive ? '' : value.length ? '+' : 'تفصیلی…'}
        aria-label="افزودن تفصیلی"
        className="min-w-[3rem] flex-1 bg-transparent text-xs outline-none placeholder:text-[var(--text-tertiary)] disabled:cursor-not-allowed"
      />

      {open && pos && (
        <div
          className="fixed z-50 max-h-60 overflow-y-auto rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-lg"
          style={{ top: pos.top, left: pos.left, width: pos.width }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {loading && items.length === 0 ? (
            <div className="p-3 text-center text-xs text-[var(--text-tertiary)]">در حال جست‌وجو…</div>
          ) : items.length === 0 ? (
            <div className="p-3 text-center text-xs text-[var(--text-tertiary)]">
              تفصیلی مجازی برای این معین پیدا نشد
            </div>
          ) : (
            items.map((t, i) => (
              <button
                key={t.id}
                type="button"
                tabIndex={-1}
                onMouseEnter={() => setHi(i)}
                onClick={() => pick(t)}
                className={`flex w-full items-center gap-2 px-3 py-1.5 text-start text-xs ${
                  i === hi ? 'bg-[var(--interactive-hover)]' : ''
                }`}
              >
                <span className="shrink-0 font-mono tabular-nums text-[var(--text-tertiary)]">
                  {faDigits(fullTafsiliCode(moenCode, t.code))}
                </span>
                <span className="min-w-0 flex-1 truncate text-[var(--text-primary)]">{t.name}</span>
                <span className="shrink-0 text-[10px] text-[var(--text-tertiary)]">{t.type_name}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
