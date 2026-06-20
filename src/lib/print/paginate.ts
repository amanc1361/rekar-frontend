/**
 * صفحه‌بندی استاندارد برای چاپ سندهای حسابداری و گزارش‌ها
 *
 * مفهوم: هر سطر یک «هزینه» (cost) دارد. سطرهای معمولی هزینه ۱، سطرهای
 * گروه (group header) هزینه ۲، سطرهای دو خطی هزینه ۱.۵ و... . صفحه‌بندی
 * بر اساس مجموع هزینه‌ها انجام می‌شود نه تعداد سطر، چون مثلاً اگر شرح سطر
 * طولانی باشد فضای بیشتری می‌گیرد.
 *
 * صفحه اول معمولاً ظرفیت کمتری دارد چون header اصلی + meta اضافه می‌گیرند.
 * صفحه آخر هم ظرفیت کمتری دارد چون امضاها + footer می‌گیرند (در حالت سند).
 */
export type PaginateOptions<T> = {
  /** هزینه هر سطر؛ پیش‌فرض: ۱ */
  rowCost?: (row: T, index: number) => number;
  /** ظرفیت صفحه اول (پس از header اصلی) */
  firstPageCapacity: number;
  /** ظرفیت صفحات میانی */
  middlePageCapacity: number;
  /** ظرفیت صفحه آخر (پس از کم کردن فضای signature) */
  lastPageCapacity?: number;
};

export type PaginatedPage<T> = {
  rows: T[];
  /** اندیس مطلق اولین سطر این صفحه در آرایه اصلی */
  startIndex: number;
};

/**
 * صفحه‌بندی عمومی. توجه: اگر فقط یک صفحه دارد، آن صفحه ظرفیت first را دارد.
 * اگر بیش از یک صفحه، آخرین صفحه با ظرفیت last محاسبه می‌شود (در صورت تعریف).
 */
export function paginate<T>(rows: T[], opts: PaginateOptions<T>): PaginatedPage<T>[] {
  if (rows.length === 0) return [{ rows: [], startIndex: 0 }];

  const cost = opts.rowCost ?? (() => 1);
  const pages: PaginatedPage<T>[] = [];
  let cursor = 0;

  while (cursor < rows.length) {
    // پیش‌بینی: آیا این صفحه آخرین خواهد بود؟ — تخمین حدی
    // ساده: ابتدا با ظرفیت middle بستیم، اگر تمام شد ظرفیت last را اعمال می‌کنیم
    const isFirst = pages.length === 0;
    const baseCapacity = isFirst
      ? opts.firstPageCapacity
      : opts.middlePageCapacity;

    const pageRows: T[] = [];
    let used = 0;
    let startIndex = cursor;

    while (cursor < rows.length) {
      const c = cost(rows[cursor], cursor);
      if (pageRows.length > 0 && used + c > baseCapacity) break;
      pageRows.push(rows[cursor]);
      used += c;
      cursor++;
    }

    pages.push({ rows: pageRows, startIndex });
  }

  // تنظیم صفحه آخر: اگر چندصفحه و lastPageCapacity تعریف شده باشد و سطرهای آخر
  // فراتر از ظرفیت last باشند، چند سطر را به صفحه‌ی اضافه‌ای ببریم.
  if (pages.length > 1 && opts.lastPageCapacity !== undefined) {
    const lastPage = pages[pages.length - 1];
    const lastCost = lastPage.rows.reduce((s, r, i) => s + cost(r, lastPage.startIndex + i), 0);

    if (lastCost > opts.lastPageCapacity) {
      // چند سطر آخر را به صفحه اضافه ببر
      let extraCost = lastCost - opts.lastPageCapacity;
      const movedRows: T[] = [];
      while (extraCost > 0 && lastPage.rows.length > 1) {
        const removed = lastPage.rows.pop()!;
        movedRows.unshift(removed);
        const removedCost = cost(removed, lastPage.startIndex + lastPage.rows.length);
        extraCost -= removedCost;
      }
      if (movedRows.length > 0) {
        pages.push({ rows: movedRows, startIndex: lastPage.startIndex + lastPage.rows.length });
      }
    }
  }

  return pages;
}
