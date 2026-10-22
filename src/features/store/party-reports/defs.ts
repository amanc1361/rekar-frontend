/** گزارش‌های طرف حساب و دسترسی هر کدام */
export const PARTY_REPORTS = [
  { key: 'debtors', title: 'اشخاص بدهکار', description: 'اشخاص دارای مانده‌ی بدهکار در دفتر حسابداری', perm: 'store:party_report:read' },
  { key: 'creditors', title: 'اشخاص بستانکار', description: 'اشخاص دارای مانده‌ی بستانکار در دفتر حسابداری', perm: 'store:party_report:read' },
  { key: 'receivables-aging', title: 'سررسید مطالبات', description: 'مانده باز فاکتورهای فروش بر اساس تاریخ سررسید', perm: 'store:party_report:read' },
  { key: 'payables-aging', title: 'سررسید بدهی‌ها', description: 'مانده باز فاکتورهای خرید بر اساس تاریخ سررسید', perm: 'store:party_report:read' },
  { key: 'zero', title: 'اشخاص بی‌حساب', description: 'اشخاصی که مانده‌ی تفصیلی‌شان صفر است (حتی با گردش)', perm: 'store:party_report:read' },
  { key: 'ledger', title: 'گردش حساب شخص', description: 'همه‌ی گردش تفصیلی شخص در دفتر با مانده‌ی جاری و سند منبع', perm: 'store:party_report:read' },
  { key: 'statement', title: 'صورت‌حساب شخص', description: 'نسخه‌ی رسمی برای چاپ و ارسال به طرف حساب (PDF)', perm: 'store:party_report:read' },
  { key: 'ranking', title: 'رده‌بندی مشتریان', description: 'رتبه‌ی مشتریان بر اساس شاخص انتخابی', perm: 'store:customer_analytics:read' },
  { key: 'last-transactions', title: 'آخرین معامله‌ی اشخاص', description: 'آخرین فروش، خرید، برگشت، دریافت یا پرداخت هر شخص', perm: 'store:party_report:read' },
  { key: 'performance', title: 'عملکرد مشتریان', description: 'فروش، برگشت، فروش خالص، میانگین و سود هر مشتری', perm: 'store:customer_analytics:read' },
] as const;
