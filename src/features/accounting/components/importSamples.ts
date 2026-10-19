'use client';

import * as XLSXNs from 'xlsx';

// رفع مشکل تایپ ناقص بسته‌ی xlsx در محیط bundler
type XlsxLike = {
  utils: {
    aoa_to_sheet: (data: unknown[][]) => Record<string, unknown>;
    book_new: () => Record<string, unknown>;
    book_append_sheet: (wb: unknown, ws: unknown, name?: string) => void;
  };
  writeFile: (wb: unknown, filename: string) => void;
};
const XLSX = XLSXNs as unknown as XlsxLike;

// تولید و دانلود فایل‌های نمونه‌ی Excel برای بارگذاری

type SampleSpec = {
  fileName: string;
  sheetName: string;
  headers: string[];
  rows: (string | number)[][];
};

function downloadSample(spec: SampleSpec) {
  const data = [spec.headers, ...spec.rows];
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = spec.headers.map(() => ({ wch: 20 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, spec.sheetName);
  XLSX.writeFile(wb, spec.fileName);
}

// نمونه‌ی سرفصل‌ها (کدینگ حساب: کل → معین → تفصیلی)
export function downloadAccountsSample() {
  downloadSample({
    fileName: 'نمونه_سرفصل_حساب.xlsx',
    sheetName: 'سرفصل‌ها',
    // فقط دو ستون لازم است — والد و سطح خودکار از روی کد تشخیص داده می‌شوند
    headers: ['کد حساب', 'عنوان حساب'],
    rows: [
      ['1', 'دارایی‌ها'],
      ['10', 'دارایی‌های جاری'],
      ['101', 'موجودی نقد و بانک'],
      ['1011', 'صندوق'],
      ['1012', 'بانک ملت'],
      ['102', 'حساب‌های دریافتنی'],
      ['1021', 'بدهکاران تجاری'],
      ['2', 'بدهی‌ها'],
      ['20', 'بدهی‌های جاری'],
      ['201', 'حساب‌های پرداختنی'],
      ['4', 'درآمدها'],
      ['40', 'درآمد فروش'],
      ['401', 'فروش کالا'],
      ['5', 'هزینه‌ها'],
      ['50', 'بهای تمام‌شده'],
      ['501', 'بهای تمام‌شده کالای فروش‌رفته'],
    ],
  });
}

// نمونه‌ی اسناد حسابداری (هر ردیف یک آرتیکل؛ شماره سند تکراری = یک سند)
export function downloadVouchersSample() {
  downloadSample({
    fileName: 'نمونه_اسناد_حسابداری.xlsx',
    sheetName: 'اسناد',
    headers: ['شماره سند', 'تاریخ', 'شرح سند', 'کد حساب', 'شرح ردیف', 'بدهکار', 'بستانکار'],
    rows: [
      ['1001', '1404/01/15', 'خرید نقدی کالا', '1001', 'پرداخت از صندوق', 0, 5000000],
      ['1001', '1404/01/15', 'خرید نقدی کالا', '1031', 'خرید موجودی', 5000000, 0],
      ['1002', '1404/01/16', 'فروش نقدی', '1001', 'دریافت وجه', 3000000, 0],
      ['1002', '1404/01/16', 'فروش نقدی', '4001', 'فروش کالا', 0, 3000000],
    ],
  });
}

// نمونه‌ی طرف‌حساب‌ها (مشتری/تأمین‌کننده)
export function downloadSubsSample() {
  downloadSample({
    fileName: 'نمونه_طرف_حساب.xlsx',
    sheetName: 'طرف‌حساب‌ها',
    headers: ['کد', 'نام', 'توضیحات'],
    rows: [
      ['C001', 'فروشگاه آفتاب', 'مشتری عمده'],
      ['C002', 'شرکت پارس کالا', ''],
      ['C003', 'بازرگانی نور', 'مشتری ویژه'],
    ],
  });
}

// نمونه‌ی کالاها (موجودی انبار)
export function downloadProductsSample() {
  downloadSample({
    fileName: 'نمونه_کالاها.xlsx',
    sheetName: 'کالاها',
    headers: ['کد کالا', 'نام کالا', 'واحد', 'بارکد', 'توضیحات', 'گروه اصلی', 'زیرگروه'],
    rows: [
      ['P001', 'سیب قرمز درجه یک', 'کیلوگرم', '6260001112223', 'محصول باغ', 'مواد غذایی', 'میوه'],
      ['P002', 'سیب زرد', 'کیلوگرم', '6260001112224', '', 'مواد غذایی', 'میوه'],
      ['P003', 'جعبه بسته‌بندی', 'عدد', '', 'جعبه ۵ کیلویی', 'بسته‌بندی', 'جعبه'],
    ],
  });
}

// نمونه‌ی موجودی اولیه (کد کالا + تعداد + قیمت واحد)
export function downloadOpeningStockSample() {
  downloadSample({
    fileName: 'نمونه_موجودی_اولیه.xlsx',
    sheetName: 'موجودی اولیه',
    headers: ['کد کالا', 'تعداد', 'قیمت واحد'],
    rows: [
      ['P001', 100, 50000],
      ['P002', 80, 45000],
      ['P003', 200, 12000],
    ],
  });
}

export function downloadWarehouseDocSample() {
  downloadSample({
    fileName: 'نمونه_رسید_حواله_انبار.xlsx',
    sheetName: 'رسید-حواله',
    headers: ['شماره سند', 'تاریخ', 'کد کالا', 'تعداد', 'قیمت واحد', 'شرح'],
    rows: [
      ['100', '1404/01/15', '1001', 50, 30000, 'خرید مواد اولیه'],
      ['100', '1404/01/15', '1002', 20, 45000, 'خرید مواد اولیه'],
      ['101', '1404/01/18', '1001', 30, 31000, 'خرید دوم'],
    ],
  });
}
