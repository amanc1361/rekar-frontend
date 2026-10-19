import type { CountLine } from './types';

/**
 * state جدول شمارش — هر مقدارِ در حال ویرایش متعلق به **شناسه‌ی ردیف** است.
 *
 * علت باگ قبلی: state با یک فیلد کسب‌وکار کلید می‌خورد که در پاسخ API وجود
 * نداشت؛ همه‌ی ردیف‌ها کلید `undefined` داشتند و یک مقدار مشترک. اینجا:
 *   • کلید فقط line.id (یکتا، از سرور)؛ ردیفِ بی‌شناسه رد می‌شود
 *   • هر به‌روزرسانی فقط همان ردیف را لمس می‌کند؛ هیچ آرایه یا شیء مشترکی mutate نمی‌شود
 *   • پاسخ سرور فقط همان ردیف را جایگزین می‌کند (بازنویسی کل جدول با داده‌ی کهنه نه)
 */
export type Draft = { qty: string; unitId: string | null };

export type GridState = {
  order: string[];                       // ترتیب نمایش (شناسه‌ها)
  lines: Record<string, CountLine>;      // آخرین نسخه‌ی سرور هر ردیف
  drafts: Record<string, Draft>;         // مقدار در حال ویرایش (ذخیره‌نشده)
  saving: Record<string, boolean>;
  errors: Record<string, string>;
};

export type GridAction =
  | { type: 'load'; lines: CountLine[] }
  | { type: 'edit'; id: string; qty?: string; unitId?: string | null }
  | { type: 'saving'; id: string }
  | { type: 'saved'; line: CountLine }
  | { type: 'failed'; id: string; message: string }
  | { type: 'discard'; id: string };

export const emptyGrid: GridState = { order: [], lines: {}, drafts: {}, saving: {}, errors: {} };

function without<T>(m: Record<string, T>, id: string): Record<string, T> {
  if (!(id in m)) return m;
  const next = { ...m };
  delete next[id];
  return next;
}

export function gridReducer(s: GridState, a: GridAction): GridState {
  switch (a.type) {
    case 'load': {
      const lines: Record<string, CountLine> = {};
      const order: string[] = [];
      for (const l of a.lines) {
        if (!l.id) throw new Error('ردیف انبارگردانی بدون شناسه');
        lines[l.id] = l;
        order.push(l.id);
      }
      // پیش‌نویس‌های ذخیره‌نشده‌ی ردیف‌های هنوز موجود حفظ می‌شوند
      const drafts: Record<string, Draft> = {};
      for (const id of order) if (s.drafts[id]) drafts[id] = s.drafts[id];
      return { order, lines, drafts, saving: {}, errors: {} };
    }
    case 'edit': {
      const line = s.lines[a.id];
      if (!line) return s;
      const prev = s.drafts[a.id] ?? { qty: line.counted_quantity ?? '', unitId: line.count_unit_id };
      const next: Draft = { qty: a.qty ?? prev.qty, unitId: a.unitId !== undefined ? a.unitId : prev.unitId };
      return { ...s, drafts: { ...s.drafts, [a.id]: next }, errors: without(s.errors, a.id) };
    }
    case 'saving':
      return { ...s, saving: { ...s.saving, [a.id]: true } };
    case 'saved': {
      if (!s.lines[a.line.id]) return s;
      return {
        ...s,
        lines: { ...s.lines, [a.line.id]: a.line },
        drafts: without(s.drafts, a.line.id),
        saving: without(s.saving, a.line.id),
        errors: without(s.errors, a.line.id),
      };
    }
    case 'failed':
      return { ...s, saving: without(s.saving, a.id), errors: { ...s.errors, [a.id]: a.message } };
    case 'discard':
      return { ...s, drafts: without(s.drafts, a.id), errors: without(s.errors, a.id) };
  }
}

/** مقدار نمایشی خانه‌ی شمارش: پیش‌نویس، وگرنه مقدار سرور، وگرنه خالی (نه صفر) */
export function cellValue(s: GridState, id: string): string {
  return s.drafts[id]?.qty ?? s.lines[id]?.counted_quantity ?? '';
}

export function cellUnit(s: GridState, id: string): string | null {
  const d = s.drafts[id];
  if (d) return d.unitId;
  return s.lines[id]?.count_unit_id ?? null;
}

/** آیا پیش‌نویس با مقدار سرور فرق دارد (نیاز به ذخیره)؟ */
export function isDirty(s: GridState, id: string): boolean {
  const d = s.drafts[id];
  const l = s.lines[id];
  if (!d || !l) return false;
  return d.qty.trim() !== (l.counted_quantity ?? '') || d.unitId !== l.count_unit_id;
}
