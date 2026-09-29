/**
 * قرارداد پارامترهای لیست سمت سرور — همان که پکیج listquery در backend
 * می‌فهمد. هم کامپوننت ServerDataTable و هم actionهای سرور از این استفاده
 * می‌کنند.
 *
 *   page, page_size, sort, dir, export=1
 *   f.<key>=متن        متن: «شامل»
 *   f.<key>.min/.max   عدد و تاریخ
 *   f.<key>.in=a,b     مقدار ثابت
 */
export type ListParams = {
  page: number;
  pageSize: number;
  sort: string;
  dir: 'asc' | 'desc';
  /** کلید ← مقدار؛ برای بازه: `<key>.min` و `<key>.max`؛ برای مقدار ثابت: `<key>.in` */
  filters: Record<string, string>;
  /** خروجی کامل برای چاپ و اکسل (بدون صفحه‌بندی، تا سقف سرور) */
  export?: boolean;
  /** پارامترهای مخصوص هر لیست (مثل warehouse_ids) */
  extra?: Record<string, string>;
};

export type ListPage<T> = { items: T[]; total: number };

export function listQueryString(p: ListParams): string {
  const q = new URLSearchParams();
  q.set('page', String(p.page));
  q.set('page_size', String(p.pageSize));
  q.set('sort', p.sort);
  q.set('dir', p.dir);
  if (p.export) q.set('export', '1');
  for (const [k, v] of Object.entries(p.filters)) if (v.trim() !== '') q.set(`f.${k}`, v.trim());
  for (const [k, v] of Object.entries(p.extra ?? {})) if (v !== '') q.set(k, v);
  return q.toString();
}
