'use client';

import { useEffect, useReducer } from 'react';
import { Layers, Trash2 } from 'lucide-react';
import type { CountLine } from './types';
import { cellUnit, cellValue, emptyGrid, gridReducer, isDirty } from './gridState';

const toLatin = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[٬,]/g, '').trim();
const fmt = (s: string | null) => (s === null || s === '' ? '—' : Number(s).toLocaleString('fa-IR', { maximumFractionDigits: 4 }));

type SaveResult = { ok: true; line: CountLine } | { ok: false; message: string };

type Props = {
  lines: CountLine[];
  /** در حال شمارش: خانه‌ی شمارش فعال؛ پیش‌نویس: فقط حذف ردیف */
  mode: 'draft' | 'counting' | 'readonly';
  onSave: (line: CountLine, qty: string | null, unitId: string | null) => Promise<SaveResult>;
  onRemove?: (line: CountLine) => void;
  onTracking?: (line: CountLine) => void;
  onLineUpdated?: (line: CountLine) => void;
};

/**
 * جدول شمارش. هر خانه state مستقلِ متعلق به شناسه‌ی ردیف دارد (gridState):
 * کلید React = line.id، name ورودی = count-{line.id}، و ذخیره‌ی هر ردیف فقط
 * همان ردیف را از پاسخ سرور جایگزین می‌کند.
 */
export function CountGrid({ lines, mode, onSave, onRemove, onTracking, onLineUpdated }: Props) {
  const [s, dispatch] = useReducer(gridReducer, emptyGrid);
  useEffect(() => dispatch({ type: 'load', lines }), [lines]);

  const save = async (id: string) => {
    const line = s.lines[id];
    if (!line || !isDirty(s, id) || s.saving[id]) return;
    const raw = toLatin(cellValue(s, id));
    if (raw !== '' && (Number.isNaN(Number(raw)) || Number(raw) < 0)) {
      dispatch({ type: 'failed', id, message: 'عدد نامعتبر' });
      return;
    }
    dispatch({ type: 'saving', id });
    const r = await onSave(line, raw === '' ? null : raw, cellUnit(s, id));
    if (r.ok) {
      dispatch({ type: 'saved', line: r.line });
      onLineUpdated?.(r.line);
    } else dispatch({ type: 'failed', id, message: r.message });
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)]">
      <table className="w-full min-w-[860px] text-sm">
        <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
          <tr>
            {['کد کالا', 'نام کالا', 'گونه', 'واحد', 'موجودی سیستم', 'مقدار شمارش‌شده', 'مغایرت', 'وضعیت شمارش', ''].map((h, i) => (
              <th key={i} className="px-3 py-2 text-start font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {s.order.length === 0 && <tr><td colSpan={9} className="px-3 py-10 text-center text-[var(--text-tertiary)]">ردیفی نیست</td></tr>}
          {s.order.map((id) => {
            const l = s.lines[id];
            const tracked = l.tracking_type !== 'none';
            const diff = l.difference === null ? null : Number(l.difference);
            const unit = cellUnit(s, id) ?? l.units.find((u) => u.is_base)?.unit_id ?? '';
            return (
              <tr key={id} data-line-id={id} className={`border-t border-[var(--border-primary)] ${s.errors[id] ? 'bg-[var(--danger)]/5' : ''}`}>
                <td className="px-3 py-1.5 font-mono text-xs" dir="ltr">{l.product_code}</td>
                <td className="px-3 py-1.5">{l.product_name}</td>
                <td className="px-3 py-1.5 text-xs text-[var(--text-secondary)]">{l.variant_label || '—'}</td>
                <td className="px-3 py-1.5">
                  {mode === 'counting' && !tracked && l.units.length > 1 ? (
                    <select aria-label={`واحد ${l.product_code}`} className="h-8 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-1 text-xs"
                      value={unit} onChange={(e) => dispatch({ type: 'edit', id, unitId: e.target.value })} onBlur={() => save(id)}>
                      {l.units.map((u) => <option key={u.unit_id} value={u.unit_id}>{u.name}{u.is_base ? '' : ` (${fmt(u.factor)})`}</option>)}
                    </select>
                  ) : (l.count_unit_name || l.base_unit)}
                </td>
                <td className="px-3 py-1.5 tabular-nums">{fmt(l.system_quantity_snapshot)}</td>
                <td className="px-3 py-1.5">
                  {mode === 'counting' && !tracked ? (
                    <input
                      name={`count-${id}`}
                      aria-label={`مقدار شمارش‌شده ${l.product_code}`}
                      className="h-8 w-28 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 tabular-nums outline-none focus:border-[var(--color-brand-500)]"
                      dir="ltr" inputMode="decimal" placeholder="شمارش نشده"
                      value={cellValue(s, id)}
                      onChange={(e) => dispatch({ type: 'edit', id, qty: e.target.value })}
                      onBlur={() => save(id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); void save(id); }
                        if (e.key === 'Escape') dispatch({ type: 'discard', id });
                      }}
                    />
                  ) : tracked && mode !== 'draft' ? (
                    <button type="button" onClick={() => onTracking?.(l)} className="flex h-8 items-center gap-1 rounded border border-[var(--border-primary)] px-2 text-xs hover:bg-[var(--bg-secondary)]">
                      <Layers size={13} /> {l.tracking_type === 'batch' ? 'شمارش بچ‌ها' : 'شمارش سریال‌ها'}{l.counted_quantity !== null ? ` (${fmt(l.counted_quantity)})` : ''}
                    </button>
                  ) : <span className="tabular-nums">{fmt(l.counted_quantity)}</span>}
                  {s.errors[id] && <p className="mt-0.5 text-[10px] text-[var(--danger)]">{s.errors[id]}</p>}
                </td>
                <td className={`px-3 py-1.5 tabular-nums ${diff === null ? '' : diff < 0 ? 'text-[var(--danger)]' : diff > 0 ? 'text-[var(--success)]' : ''}`}>
                  {diff === null ? '—' : diff > 0 ? `+${fmt(l.difference)}` : fmt(l.difference)}
                </td>
                <td className="px-3 py-1.5 text-xs">
                  {s.saving[id] ? 'در حال ذخیره…' : isDirty(s, id) ? 'ذخیره‌نشده' : l.counted_quantity === null ? <span className="text-[var(--text-tertiary)]">شمارش‌نشده</span> : 'شمارش‌شده'}
                </td>
                <td className="px-1 py-1.5">
                  {mode === 'draft' && onRemove && (
                    <button type="button" aria-label="حذف ردیف" onClick={() => onRemove(l)} className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]">
                      <Trash2 size={14} />
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
