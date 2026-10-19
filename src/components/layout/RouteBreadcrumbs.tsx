"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type RouteBreadcrumbsProps = {
  tenantId: string;
  labels?: Record<string, string>;
  overridePathname?: string;
};

type Crumb = {
  href: string;
  label: string;
};

export const rootLabels: Record<string, string> = {
  accounting: "حسابداری",
  inventory: "انبار",
  sales: "فروشگاه",
  purchases: "فروشگاه", // خرید بخشی از فروشگاه است
  treasury: "خزانه‌داری",
  manufacturing: "تولید",
  payroll: "حقوق و دستمزد",
  "fixed-assets": "دارایی‌های ثابت",
  ticketing: "پشتیبانی و تیکت",
  members: "اعضا",
  roles: "نقش‌ها",
  subscription: "اشتراک",
  settings: "تنظیمات",
  "permission-matrix": "ماتریس دسترسی",
  notifications: "اعلان‌ها",
  store: "فروشگاه",
  storefront: "فروشگاه و صندوق",
  "activity-log": "گزارش فعالیت",
  tax: "سامانه مالیاتی",
};

export const labelsBySection: Record<string, Record<string, string>> = {
  ticketing: {
    tickets: "تیکت‌ها",
    reports: "گزارش عملکرد",
    settings: "تنظیمات پشتیبانی",
  },
  accounting: {
    "adjusting-entries": "تعدیلات پایان دوره",
    "bank-accounts": "حساب‌های بانکی",
    "bank-statements": "صورت‌حساب‌های بانکی",
    budgets: "بودجه‌بندی",
    coa: "سرفصل های حسابداری",
    "cost-centers": "مراکز هزینه",
    currencies: "ارزها و نرخ تبدیل",
    dashboard: "پیشخوان مدیریتی",
    deleted: "اسناد حذف‌شده",
    "fiscal-years": "دوره های مالی",
    "floating-subs": "تفصیلی شناور",
    fx: "تجدید ارزیابی ارز",
    journal: "اسناد حسابداری",
    numbering: "قالب‌های سند",
    projects: "پروژه‌ها",
    recurring: "اسناد دوره‌ای",
    revaluations: "تجدید ارزیابی",
    reports: "گزارش‌های مالی",
    templates: "قالب‌های سند",
    import: "بارگذاری از اکسل",
    "posting-settings": "حساب‌های سند خودکار",
  },
  inventory: {
    categories: "دسته‌بندی کالاها",
    documents: "اسناد انبار",
    products: "کالاها",
    reports: "گزارش‌های انبار",
    settings: "تنظیمات انبار",
    stock: "موجودی فعلی",
    warehouses: "انبارها",
    alerts: "هشدارهای موجودی",
    import: "ورود از اکسل",
    setup: "تعاریف اولیه",
    "stock-counts": "انبارگردانی",
    "accounting-reports": "گزارش‌های حسابداری انبار",
    "wa-stock-card": "کارت حسابداری موجودی کالا (میانگین موزون)",
    "wa-kardex": "گردش مقدار و کاردکس کالاها (میانگین موزون)",
    "fifo-stock-card": "کارت حسابداری موجودی کالا (FIFO)",
    "fifo-kardex": "گردش مقدار و کاردکس کالاها (FIFO)",
  },
  sales: {
    agents: "ویزیتورها",
    attributions: "ارجاع فروش",
    commissions: "پورسانت‌ها",
    customers: "مشتریان",
    documents: "اسناد فروش",
    list: "لیست ویزیتورها",
    moadian: "مودیان",
    payments: "دریافت‌ها",
    pricing: "قیمت‌گذاری",
    reports: "گزارش‌های فروش",
    settings: "تنظیمات فروش",
    visits: "ویزیت‌ها",
    dashboard: "پیشخوان فروش",
  },
  purchases: {
    suppliers: "تأمین‌کنندگان",
    documents: "اسناد خرید",
    payments: "پرداخت‌ها",
    reports: "گزارش‌های خرید",
    settings: "تنظیمات خرید",
  },
  treasury: {
    dashboard: "داشبورد خزانه‌داری",
    accounts: "حساب‌های نقدی",
    vouchers: "مدیریت قبض‌ها",
    receipts: "قبض دریافت",
    payments: "قبض پرداخت",
    receipt: "قبض دریافت",
    payment: "قبض پرداخت",
    new: "جدید",
    cheques: "چک‌ها",
    received: "چک‌های دریافتی",
    issued: "چک‌های صادره",
    "internal-transfers": "انتقال وجه داخلی",
    reconciliation: "تطبیق بانکی",
    reports: "گزارش‌ها",
    devices: "دستگاه‌ها",
    pos: "پایانه‌های فروش",
    settlements: "تسویه‌ها",
  },
  manufacturing: {
    boms: "فرمول‌های ساخت",
    orders: "سفارش‌های تولید",
    "material-issues": "حواله‌های مصرف",
    receipts: "رسیدهای تولید",
    reports: "گزارش‌های تولید",
  },
  payroll: {
    employees: "پرسنل",
    departments: "دپارتمان‌ها",
    positions: "سمت‌ها",
    contracts: "احکام استخدام",
    calculator: "محاسبه‌گر فیش حقوقی",
    periods: "دوره‌های حقوقی",
    slips: "فیش‌های حقوقی",
    loans: "وام‌ها",
    settings: "تنظیمات حقوق و دستمزد",
    reports: "گزارش‌های حقوق",
  },
  subscription: {
    payments: "پرداخت‌ها",
    callback: "نتیجه پرداخت",
    modules: "خرید ماژول",
  },
  notifications: {
    rules: "قوانین اعلان",
  },
  settings: {
    backup: "پشتیبان‌گیری",
    messaging: "پیامک و ایمیل",
  },
  "fixed-assets": {
    assets: "دارایی‌ها",
    categories: "گروه‌های دارایی",
    locations: "محل‌ها و تحویل‌گیرندگان",
    depreciation: "استهلاک",
    counts: "شمارش فیزیکی",
    reports: "گزارش‌های دارایی ثابت",
  },
  store: {
    "print-templates": "قالب‌های چاپ",
    parties: "طرف حساب‌ها",
    services: "فهرست خدمات",
    invoices: "مدیریت فاکتورها",
    purchase: "فاکتور خرید",
    sale: "فاکتور فروش",
    proforma: "پیش‌فاکتور",
    returns: "برگشت‌ها",
    dashboard: "پیشخوان",
    settings: "تنظیمات",
    accounting: "حسابداری",
    "purchase-return": "برگشت از خرید",
    "sale-return": "برگشت از فروش",
    "party-reports": "گزارش‌های طرف حساب",
    "sales-reports": "گزارش‌های فروش",
    "sale-invoices": "صورت فاکتورهای فروش",
    suppliers: "صورت فروشندگان کالا",
    "sold-products": "صورت کالاهای فروخته‌شده",
    "sold-products-detail": "صورت کالاهای فروخته‌شده با جزئیات",
    buyers: "صورت خریداران کالا",
    "buyers-detail": "صورت خریداران کالا با جزئیات",
    "services-performed": "صورت خدمات انجام‌شده",
    "party-services": "صورت خدمات ارائه‌شده به یک شخص",
    "employee-services": "خدمات انجام‌شده توسط کارکن",
    "purchase-invoices": "صورت فاکتورهای خرید",
    "purchased-products": "صورت کالاهای خریداری‌شده از اشخاص",
    "purchased-products-detail": "صورت کالاهای خریداری‌شده با جزئیات",
    "suppliers-detail": "صورت فروشندگان کالا با جزئیات",
    "profit-summary": "سود/زیان کلی کالای فروش‌رفته",
    "profit-detail": "سود/زیان موردی کالای فروش‌رفته",
    "product-sales-volume": "میزان فروش کالا",
    "service-recipients": "صورت دریافت‌کنندگان یک نوع خدمت",
    "service-lines": "جزئیات خدمات",
    debtors: "اشخاص بدهکار",
    creditors: "اشخاص بستانکار",
    zero: "اشخاص بی‌حساب",
    ledger: "گردش حساب شخص",
    statement: "صورت‌حساب شخص",
    ranking: "رده‌بندی مشتریان",
    "last-transactions": "آخرین معامله‌ی اشخاص",
    performance: "عملکرد مشتریان",
  },
  storefront: {
    "sales-report": "گزارش فروش صندوق",
    products: "کالاهای فروشگاه",
    pos: "صندوق فروش",
    shifts: "گزارش شیفت‌ها",
    orders: "سفارش‌ها",
    "payment-gateways": "درگاه‌های پرداخت",
    registers: "صندوق‌های فروشگاه",
    shipping: "روش‌های ارسال",
    stages: "مراحل کار",
  },
  tax: {
    moadian: "سامانه مودیان مالیاتی",
    settings: "تنظیمات سامانه مودیان",
    "commercial-books": "گزارش دفاتر تجاری",
  },
};

const reportLabels: Record<string, string> = {
  "account-browse": "مرور حساب‌ها",
  "balance-sheet": "ترازنامه",
  "cash-flow": "جریان وجوه نقد",
  "dimensional-pnl": "سود و زیان ابعادی",
  "financial-statements": "صورت‌های مالی",
  "floating-sub-ledger": "کارت حساب تفصیل",
  "general-ledger": "دفتر کل",
  "journal-ledger": "دفتر روزنامه",
  "profit-loss": "صورت سود و زیان",
  "subsidiary-ledger": "دفتر معین",
  "trial-balance": "تراز آزمایشی",
  variance: "گزارش انحراف",
  kardex: "کاردکس کالا",
  "low-stock": "هشدار کمبود موجودی",
  valuation: "ارزش موجودی",
};

const reportLabelsBySection: Record<string, Record<string, string>> = {
  sales: {
    aging: "تحلیل سنی دریافتنی‌ها",
    "by-period": "فروش ماهیانه",
    "top-customers": "مشتریان برتر",
    "top-products": "کالاهای پرفروش",
  },
  purchases: {
    aging: "تحلیل سنی پرداختنی‌ها",
    "by-period": "خرید دوره‌ای",
    "top-products": "کالاهای پرخرید",
    "top-suppliers": "تأمین‌کنندگان برتر",
  },
  manufacturing: {
    "production-cost": "بهای تمام‌شده محصولات",
    wastage: "تحلیل ضایعات",
    "material-consumption": "مصرف مواد در دوره",
    "in-progress": "سفارش‌های در جریان",
  },
  payroll: {
    annual: "خلاصه سالانه",
    insurance: "لیست بیمه ماهانه",
    tax: "لیست مالیات ماهانه",
    "bank-payment": "فایل پرداخت بانکی",
  },
  "fixed-assets": {
    register: "دفتر دارایی‌ها",
    "by_category": "به تفکیک گروه",
    "by_location": "به تفکیک محل",
    "by_custodian": "به تفکیک تحویل‌گیرنده",
    "by_cost_center": "به تفکیک مرکز هزینه",
    "fully_depreciated": "کاملاً مستهلک‌شده",
    cip: "در جریان تکمیل",
    acquisitions: "خرید و تحصیل",
    improvements: "افزایش بها",
    transfers: "انتقال‌ها",
    revaluations: "تجدید ارزیابی",
    impairments: "کاهش ارزش",
    sales: "فروش",
    disposals: "اسقاط و خروج",
    "gain_loss": "سود و زیان واگذاری",
    "depreciation_period": "استهلاک دوره",
    "asset_depreciation": "استهلاک هر دارایی",
    "accumulated_depreciation": "استهلاک انباشته",
    "count_variances": "مغایرت شمارش",
    reconciliation: "تطبیق با حسابداری",
  },
  accounting: {
    aging: "سن مطالبات و بدهی‌ها",
    "floating-trial-balance": "تراز تفصیلی",
  },
  inventory: {
    "goods-movement": "گردش کالا",
    "reorder-suggestions": "پیشنهاد سفارش خرید",
  },
};

const segmentLabels: Record<string, string> = {
  calendar: "تقویم",
  callback: "نتیجه پرداخت",
  close: "بستن دوره",
  credentials: "اطلاعات ورود",
  coupons: "کدهای تخفیف",
  edit: "ویرایش",
  lists: "لیست‌های قیمت",
  print: "چاپ",
  rules: "قوانین",
  statement: "صورت‌حساب",
  "visits-map": "نقشه ویزیت‌ها",
};

function isLikelyDynamicSegment(segment: string) {
  return /^\d+$/.test(segment) || /^[0-9a-f-]{12,}$/i.test(segment);
}

function getNewLabel(previous: string, section: string) {
  if (section === "purchases" && previous === "payments") return "ثبت پرداخت";

  if (section === "ticketing" && previous === "tickets") return "تیکت جدید";

  switch (previous) {
    case "coa":
      return "افزودن سرفصل";
    case "templates":
      return "قالب سند جدید";
    case "journal":
      return "سند جدید";
    case "documents":
      return "سند جدید";
    case "agents":
      return "ویزیتور جدید";
    case "visits":
      return "ویزیت جدید";
    case "coupons":
      return "کد تخفیف جدید";
    case "lists":
      return "لیست قیمت جدید";
    case "products":
      return "کالای جدید";
    case "payments":
      return "ثبت دریافت";
    case "moadian":
      return "صورتحساب جدید";
    case "customers":
      return "مشتری جدید";
    case "suppliers":
      return "تأمین‌کننده جدید";
    case "cheques":
      return "چک جدید";
    case "transactions":
      return "تراکنش جدید";
    case "transfers":
      return "انتقال جدید";
    case "reconciliation":
      return "تطبیق جدید";
    case "roles":
      return "نقش جدید";
    default:
      return "افزودن";
  }
}

function getEditLabel(previous: string, beforePrevious: string) {
  if (beforePrevious === "coa") return "ویرایش سرفصل";
  if (beforePrevious === "journal") return "ویرایش سند حسابداری";
  if (beforePrevious === "documents") return "ویرایش سند";
  if (beforePrevious === "agents") return "ویرایش ویزیتور";
  if (beforePrevious === "coupons") return "ویرایش کد تخفیف";
  if (beforePrevious === "lists") return "ویرایش لیست قیمت";
  if (beforePrevious === "products") return "ویرایش کالا";
  if (previous) return "ویرایش";

  return "ویرایش";
}

function getDetailLabel(previous: string, section: string) {
  if (section === "purchases" && previous === "payments") return "جزئیات پرداخت";
  if (section === "subscription" && previous === "payments") return "جزئیات پرداخت";
  if (section === "ticketing" && previous === "tickets") return "جزئیات تیکت";

  switch (previous) {
    case "coa":
      return "جزئیات سرفصل";
    case "journal":
      return "جزئیات سند حسابداری";
    case "documents":
      return "جزئیات سند";
    case "agents":
      return "جزئیات ویزیتور";
    case "coupons":
      return "جزئیات کد تخفیف";
    case "lists":
      return "جزئیات لیست قیمت";
    case "products":
      return "جزئیات کالا";
    case "payments":
      return "جزئیات دریافت";
    case "customers":
      return "جزئیات مشتری";
    case "suppliers":
      return "جزئیات تأمین‌کننده";
    case "cheques":
      return "جزئیات چک";
    case "reconciliation":
      return "جزئیات تطبیق";
    case "moadian":
      return "جزئیات ارسال مودیان";
    case "roles":
      return "جزئیات نقش";
    default:
      return "جزئیات";
  }
}

function getContextLabel(segments: string[], index: number) {
  const section = segments[0];
  const segment = segments[index];
  const previous = segments[index - 1];
  const beforePrevious = segments[index - 2];

  if (index === 0) return rootLabels[segment] ?? segment;
  if (segment === "reports")
    return labelsBySection[section]?.reports ?? "گزارش‌ها";
  if (previous === "reports")
    return reportLabelsBySection[section]?.[segment] ?? reportLabels[segment] ?? segment;
  if (segment === "new") return getNewLabel(previous, section);
  if (segment === "edit") return getEditLabel(previous, beforePrevious);
  if (isLikelyDynamicSegment(segment)) return getDetailLabel(previous, section);

  return (
    labelsBySection[section]?.[segment] ??
    rootLabels[segment] ??
    segmentLabels[segment] ??
    segment
  );
}

function buildCrumbs(
  pathname: string,
  tenantId: string,
  labels: Record<string, string>,
) {
  const tenantRoot = `/tenants/${tenantId}`;
  const routePart = pathname.split(tenantRoot)[1] ?? "";
  const segments = routePart.split("/").filter(Boolean);
  const crumbs: Crumb[] = [
    { href: tenantRoot, label: labels[tenantRoot] ?? "خانه" },
  ];

  let href = tenantRoot;
  segments.forEach((segment, index) => {
    href += `/${segment}`;
    crumbs.push({
      href,
      label:
        labels[href] ?? labels[segment] ?? getContextLabel(segments, index),
    });
  });

  return crumbs;
}

export function RouteBreadcrumbs({
  tenantId,
  labels = {},
  overridePathname,
}: RouteBreadcrumbsProps) {
  const pathname = usePathname();
  const crumbs = buildCrumbs(overridePathname ?? pathname, tenantId, labels);

  if (crumbs.length <= 1) return null;

  return (
    <nav aria-label="مسیر صفحه" className="route-breadcrumbs">
      <ol>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;

          return (
            <li key={crumb.href}>
              {index > 0 && (
                <span className="route-breadcrumb-separator">/</span>
              )}
              {isLast ? (
                <span aria-current="page" className="route-breadcrumb-current">
                  {crumb.label}
                </span>
              ) : (
                <Link href={crumb.href} className="route-breadcrumb-link">
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
