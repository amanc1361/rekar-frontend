'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button, SearchableSelect, type SearchableOption } from '@/components/ui';
import { toEnglishDigits } from '@/lib/utils/jalali';
import { listAccountsAction, partyInfoAction, searchPartiesAction } from './actions';
import { KIND_LABEL, type AccountKind, type CashAccount, type PartyRef } from './types';

/** نمایش مبلغ با جداکننده‌ی هزارگان (ریال) */
export function money(v: string | number | null | undefined): string {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? Math.round(n).toLocaleString('fa-IR') : '۰';
}

/** مانده با ماهیت (بدهکار مثبت، بستانکار منفی) */
export function BalanceText({ value, className = '' }: { value: string | number; className?: string }) {
  const n = Number(value || 0);
  const nature = n > 0 ? 'بدهکار' : n < 0 ? 'بستانکار' : '';
  return (
    <span className={`${n < 0 ? 'text-[var(--danger)]' : ''} ${className}`}>
      {money(Math.abs(n))} {nature && <span className="text-xs text-[var(--text-tertiary)]">{nature}</span>}
    </span>
  );
}

/** فیلد مبلغ: رقم فارسی/لاتین، جداکننده‌ی هزارگان هنگام نمایش؛ مقدار ذخیره‌شده عدد ساده است.
 *  مکان‌نما پس از قالب‌بندی بر اساس «تعداد رقم پیش از مکان‌نما» حفظ می‌شود (جداکننده‌ها جابه‌جایش نکنند). */
export function AmountInput({ value, onChange, id, placeholder, disabled, ...aria }: {
  value: string; onChange: (v: string) => void; id?: string; placeholder?: string; disabled?: boolean; 'aria-label'?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const shown = value === '' ? '' : Number(value).toLocaleString('en-US');
  return (
    <input ref={ref} id={id} inputMode="numeric" dir="ltr" disabled={disabled} placeholder={placeholder} aria-label={aria['aria-label']}
      value={shown}
      onChange={(e) => {
        const el = e.target;
        const before = toEnglishDigits(el.value.slice(0, el.selectionStart ?? el.value.length)).replace(/[^\d]/g, '').length;
        const raw = toEnglishDigits(el.value).replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '');
        onChange(raw);
        window.requestAnimationFrame(() => {
          const input = ref.current;
          if (!input || document.activeElement !== input) return;
          let digits = 0;
          let pos = input.value.length;
          for (let i = 0; i < input.value.length; i++) {
            if (digits === before) { pos = i; break; }
            if (/\d/.test(input.value[i])) digits++;
          }
          input.setSelectionRange(pos, pos);
        });
      }}
      className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm outline-none focus:border-[var(--color-brand-500,#6366f1)] disabled:opacity-60" />
  );
}

/** انتخاب طرف حساب با جست‌وجو و نمایش مانده از Accounting */
export function PartyPicker({ tenantId, value, onChange, id }: {
  tenantId: string; value: string | null; onChange: (p: PartyRef | null) => void; id?: string;
}) {
  const [options, setOptions] = useState<SearchableOption[]>([]);
  const [found, setFound] = useState<Record<string, PartyRef>>({});
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const search = async (q: string) => {
    const n = ++seq.current;
    setLoading(true);
    const r = await searchPartiesAction(tenantId, q);
    if (n !== seq.current) return;
    setLoading(false);
    if (r.status !== 'success') return;
    setFound((f) => ({ ...f, ...Object.fromEntries(r.data.map((p) => [p.id, p])) }));
    setOptions(r.data.filter((p) => p.is_active).map((p) => ({ id: p.id, name: `${p.code} — ${p.name}`, hint: p.mobile })));
  };
  useEffect(() => {
    if (value && !found[value]) {
      partyInfoAction(tenantId, value).then((r) => {
        if (r.status === 'success') {
          setFound((f) => ({ ...f, [r.data.id]: r.data }));
          setLabel(`${r.data.code} — ${r.data.name}`);
        }
      });
    }
  }, [tenantId, value, found]);
  return (
    <SearchableSelect id={id} aria-label="طرف حساب" placeholder="جست‌وجوی نام، کد یا موبایل طرف حساب" options={options} value={value}
      loading={loading} selectedLabel={label} onSearch={search}
      onChange={(pid, o) => { setLabel(o?.name ?? ''); onChange(pid ? found[pid] ?? null : null); }} />
  );
}

/** انتخاب حساب نقدی فعال از نوع‌های مجاز، با مانده */
export function AccountSelect({ tenantId, kinds, value, onChange, id, exclude, label = 'حساب', showBalance = true }: {
  tenantId: string; kinds: AccountKind[]; value: string | null; onChange: (id: string | null, a: CashAccount | null) => void;
  id?: string; exclude?: string | null; label?: string;
  /** مانده‌ی حساب در گزینه‌ها (در فرم قبض نمایش داده نمی‌شود) */
  showBalance?: boolean;
}) {
  const [accounts, setAccounts] = useState<CashAccount[]>([]);
  useEffect(() => {
    listAccountsAction(tenantId, undefined, true).then((r) => r.status === 'success' && setAccounts(r.data));
  }, [tenantId]);
  const list = accounts.filter((a) => kinds.includes(a.kind) && a.id !== exclude);
  return (
    <select id={id} aria-label={label} value={value ?? ''}
      onChange={(e) => { const a = list.find((x) => x.id === e.target.value) ?? null; onChange(a?.id ?? null, a); }}
      className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
      <option value="">{list.length ? `انتخاب ${kinds.map((k) => KIND_LABEL[k]).join(' / ')}` : 'حسابی تعریف نشده'}</option>
      {list.map((a) => (
        <option key={a.id} value={a.id}>{a.title}{a.bank_name ? ` (${a.bank_name})` : ''}{showBalance ? ` — مانده ${money(a.balance)}` : ''}</option>
      ))}
    </select>
  );
}

/** پنجره‌ی ساده (هم‌شکل دیالوگ‌های پروژه) */
export function Dialog({ title, children, onClose, pending, wide }: { title: string; children: ReactNode; onClose: () => void; pending?: boolean; wide?: boolean }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !pending && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose, pending]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={() => !pending && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className={`max-h-[90vh] w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} overflow-y-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xl`}>
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-4">
          <h2 className="text-base font-semibold">{title}</h2>
          <button type="button" onClick={onClose} disabled={pending} aria-label="بستن" className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"><X size={18} /></button>
        </div>
        <div className="p-5 text-sm">{children}</div>
      </div>
    </div>
  );
}

/** دیالوگ دلیل (ابطال، برگشت عملیات، بازگشایی) — دلیل الزامی */
export function ReasonDialog({ title, description, actionLabel, pending, error, onConfirm, onClose }: {
  title: string; description?: ReactNode; actionLabel: string; pending?: boolean; error?: string | null; onConfirm: (reason: string) => void; onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  return (
    <Dialog title={title} onClose={onClose} pending={pending}>
      <div className="space-y-4">
        {description && <div className="leading-relaxed text-[var(--text-secondary)]">{description}</div>}
        <label className="block space-y-1.5">
          <span>دلیل</span>
          <textarea autoFocus rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] p-2 outline-none" />
        </label>
        {error && <p className="rounded-md bg-[var(--danger)]/10 px-3 py-2 text-[var(--danger)]">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-[var(--border-primary)] pt-4">
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>انصراف</Button>
          <Button type="button" variant="danger" disabled={!reason.trim()} loading={pending} onClick={() => onConfirm(reason.trim())}>{actionLabel}</Button>
        </div>
      </div>
    </Dialog>
  );
}

/** دانلود فایل base64 (خروجی Excel سرور) */
export function downloadBase64(data: string, filename: string, type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
