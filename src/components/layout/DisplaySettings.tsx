'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';

const defaults = { size: 'normal', density: 'auto', lines: 'normal' };
const controls = [
  { key: 'size', label: 'اندازهٔ متن و اعداد', options: [
    ['normal', '۱۰۰٪ (معمولی)'], ['slightly-large', '۱۰۶٪'], ['large', '۱۱۲٫۵٪'],
    ['larger', '۱۲۵٪'], ['extra-large', '۱۳۷٫۵٪'], ['largest', '۱۵۰٪'],
  ] },
  { key: 'density', label: 'فاصلهٔ ردیف‌ها و فیلدها', options: [['auto', 'خودکار'], ['compact', 'فشرده'], ['comfortable', 'راحت']] },
  { key: 'lines', label: 'وضوح خطوط', options: [
    ['normal', 'معمولی'], ['medium', 'متوسط'], ['strong', 'پررنگ'],
    ['very-strong', 'خیلی پررنگ'], ['maximum', 'بیشترین وضوح'],
  ] },
] as const;

export function DisplaySettings({ userId }: { userId: string }) {
  const storageKey = 'rekar:display:' + userId;
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [prefs, setPrefs] = useState(defaults);

  useEffect(() => {
    const next = { ...defaults };
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      for (const { key, options } of controls) {
        if (options.some(([value]) => value === saved?.[key])) next[key] = saved[key];
      }
    } catch { /* Browser storage is optional. */ }
    setPrefs(next);
    return () => {
      for (const { key } of controls) document.documentElement.removeAttribute('data-display-' + key);
    };
  }, [storageKey]);

  useEffect(() => {
    for (const { key } of controls) document.documentElement.setAttribute('data-display-' + key, prefs[key]);
  }, [prefs]);

  function apply(next: typeof defaults) {
    setPrefs(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep the session preference. */ }
  }

  return (
    <>
      <button type="button" title="تنظیمات نمایش" aria-label="تنظیمات نمایش" aria-haspopup="dialog"
        className="rounded-md p-2 text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
        onClick={() => dialog.current?.showModal()}>
        <SlidersHorizontal size={18} />
      </button>
      <dialog ref={dialog} aria-labelledby={title}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        className="fixed inset-0 m-auto max-h-[85dvh] w-[min(25rem,94vw)] overflow-auto rounded-xl border bg-[var(--bg-elevated)] p-0 text-[var(--text-primary)] shadow-xl backdrop:bg-black/35">
        <div className="space-y-4 p-4">
          <div className="flex items-center justify-between">
            <h2 id={title} className="font-bold">تنظیمات نمایش</h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="بستن" className="rounded p-2"><X size={18} /></button>
          </div>
          {controls.map(({key, label, options}) => (
            <label key={key} className="flex items-center justify-between gap-2 text-sm">
              {label}
              <select value={prefs[key]} onChange={event => apply({...prefs, [key]: event.target.value})}
                className="rounded-md border bg-[var(--bg-primary)] px-3 py-2">
                {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </label>
          ))}
          <table className="display-preview w-full text-start text-sm">
            <caption className="pb-1 text-start text-xs">پیش‌نمایش ردیف فاکتور</caption>
            <thead><tr>{['کالا', 'تعداد', 'مبلغ (ریال)'].map(label => <th key={label} className="border p-2 text-start">{label}</th>)}</tr></thead>
            <tbody><tr>{['روغن مایع', '۲', '۱٬۴۵۰٬۰۰۰'].map(value => <td key={value} className="border p-2">{value}</td>)}</tr></tbody>
          </table>
          <button type="button" className="rounded px-1 py-2 text-sm text-[var(--text-secondary)]" onClick={() => apply({...defaults})}>بازگشت به پیش‌فرض</button>
        </div>
      </dialog>
    </>
  );
}
