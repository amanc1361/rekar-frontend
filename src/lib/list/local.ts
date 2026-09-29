import type { ListPage, ListParams } from './params';

/**
 * localFetcher — همان قرارداد صفحه‌بندی، مرتب‌سازی و فیلتر listquery، ولی
 * روی داده‌ای که کامل از سرور آمده (گزارش‌ها). این‌طور همه‌ی لیست‌ها — چه
 * سمت سرور، چه محلی — با یک کامپوننت (ServerDataTable) کار می‌کنند.
 *
 * accessor مقدار خام هر ستون را می‌دهد (عدد برای ستون عددی، YYYY-MM-DD برای تاریخ).
 */
export function localFetcher<T>(
  rows: T[],
  accessor: (row: T, key: string) => unknown,
): (p: ListParams) => Promise<ListPage<T>> {
  return async (p) => {
    let out = rows;
    for (const [rawKey, rawVal] of Object.entries(p.filters)) {
      const val = rawVal.trim();
      if (!val) continue;
      const dot = rawKey.lastIndexOf('.');
      const op = dot > 0 ? rawKey.slice(dot + 1) : 'contains';
      const key = dot > 0 && ['min', 'max', 'in'].includes(op) ? rawKey.slice(0, dot) : rawKey;
      out = out.filter((r) => {
        const v = accessor(r, key);
        switch (op) {
          case 'min':
          case 'max': {
            const num = Number(val);
            const cmp = Number.isFinite(num) && typeof v !== 'string' ? Number(v) - num : String(v ?? '').localeCompare(val);
            return op === 'min' ? cmp >= 0 : cmp <= 0;
          }
          case 'in':
            return val.split(',').includes(String(v ?? ''));
          default:
            return String(v ?? '').toLowerCase().includes(val.toLowerCase());
        }
      });
    }
    const dir = p.dir === 'desc' ? -1 : 1;
    out = [...out].sort((a, b) => {
      const x = accessor(a, p.sort), y = accessor(b, p.sort);
      if (x === y) return 0;
      if (x === null || x === undefined || x === '') return 1; // خالی‌ها آخر
      if (y === null || y === undefined || y === '') return -1;
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
      return String(x).localeCompare(String(y), 'fa') * dir;
    });
    if (p.export) return { items: out, total: out.length };
    const start = (p.page - 1) * p.pageSize;
    return { items: out.slice(start, start + p.pageSize), total: out.length };
  };
}
