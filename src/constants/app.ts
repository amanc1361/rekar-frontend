import {
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  FileText,
  FolderTree,
  LayoutDashboard,
  ListChecks,
  Package,
  Plus,
  Receipt,
  Repeat,
  Settings,
  Shield,
  ShoppingCart,
  Sparkles,
  TrendingDown,
  TrendingUp,
  User,
  Users,
  Warehouse,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export type AppNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  children?: AppNavItem[];
};

export type AppNavSection = {
  label?: string;
  items: AppNavItem[];
};

export type HubSection = {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  variant?: 'default' | 'muted';
};

export const APP_BRAND = {
  name: 'ریکار',
  mark: 'ر',
  logoSrc: '/images/logo_reekar.png',
  tagline: 'حسابداری حرفه‌ای',
} as const;

export const APP_METADATA = {
  title: {
    default: 'ریکار — نرم‌افزار حسابداری ابری',
    template: '%s | ریکار',
  },
  description: 'سیستم حسابداری ابری حرفه‌ای، ساده و امن برای کسب‌وکارهای ایرانی',
} as const;

export const LOGO_SIZE_CLASSES = {
  sm: { box: 'h-8', text: 'text-lg' },
  md: { box: 'h-10', text: 'text-xl' },
  lg: { box: 'h-12', text: 'text-3xl' },
} as const;

export const GLOBAL_NAV_ITEMS: AppNavItem[] = [
  { href: '/dashboard', label: 'داشبورد', icon: LayoutDashboard },
  { href: '/tenants', label: 'شرکت‌ها', icon: Building2 },
  { href: '/profile', label: 'پروفایل', icon: User },
];

export function getTenantNavSections(tenantId: string): AppNavSection[] {
  return [
    {
      items: [
        { href: `/tenants/${tenantId}`, label: 'صفحه شرکت', icon: LayoutDashboard },
      ],
    },
    {
      items: [
        {
          href: `/tenants/${tenantId}/accounting`,
          label: 'حسابداری',
          icon: BookOpen,
          children: getAccountingHubSections(tenantId).map(({ href, icon, title }) => ({
            href,
            icon,
            label: title,
          })),
        },
        {
          href: `/tenants/${tenantId}/inventory`,
          label: 'انبار',
          icon: Package,
          children: getInventoryHubSections(tenantId).map(({ href, icon, title }) => ({
            href,
            icon,
            label: title,
          })),
        },
        {
          href: `/tenants/${tenantId}/sales`,
          label: 'فروش',
          icon: Receipt,
          children: getSalesHubSections(tenantId).map(({ href, icon, title }) => ({
            href,
            icon,
            label: title,
          })),
        },
      ],
    },
    {
      label: 'مدیریت',
      items: [
        { href: `/tenants/${tenantId}/members`, label: 'اعضا', icon: Users },
        { href: `/tenants/${tenantId}/roles`, label: 'نقش‌ها', icon: Shield },
        { href: `/tenants/${tenantId}/settings`, label: 'تنظیمات', icon: Settings },
      ],
    },
  ];
}

export const DASHBOARD_COPY = {
  title: 'داشبورد',
  intro: 'از اینجا می‌توانید شرکت‌های خود را مدیریت کنید.',
  recentTenants: 'شرکت‌های اخیر',
  allTenants: 'همه شرکت‌ها',
  emptyTitle: 'به ریکار خوش آمدید!',
  emptyDescription: 'برای شروع، اولین شرکت خود را بسازید.',
  emptyAction: 'ساخت اولین شرکت',
  ownerBadge: 'مالک',
} as const;

export const DASHBOARD_GREETINGS = {
  morning: 'صبح بخیر',
  afternoon: 'بعدازظهر بخیر',
  evening: 'شب بخیر',
} as const;

export function getDashboardQuickActions(tenantCount: number): HubSection[] {
  return [
    {
      href: '/tenants',
      icon: Building2,
      title: 'مدیریت شرکت‌ها',
      description: `${tenantCount} شرکت`,
    },
    {
      href: '/tenants/new',
      icon: Plus,
      title: 'شرکت جدید',
      description: 'اضافه کردن شرکت دیگر',
    },
    {
      href: '/profile',
      icon: Users,
      title: 'پروفایل',
      description: 'مدیریت حساب کاربری',
    },
  ];
}

export const TENANTS_COPY = {
  title: 'شرکت‌های من',
  description: 'انتخاب شرکت برای مدیریت حسابداری، انبار و فروش',
  newTenant: 'شرکت جدید',
  emptyTitle: 'به ریکار خوش آمدید!',
  emptyDescription: 'برای شروع، اولین شرکت خود را بسازید. می‌توانید چند شرکت داشته باشید و هر کدام را جداگانه مدیریت کنید.',
  emptyAction: 'ساخت اولین شرکت',
  enter: 'ورود',
  ownerBadge: 'مالک',
} as const;

export const PROFILE_COPY = {
  title: 'پروفایل',
  description: 'اطلاعات حساب کاربری شما',
  verified: 'تایید شده',
  unverified: 'تایید نشده',
  email: 'ایمیل',
  missing: 'ثبت نشده',
  registeredAt: 'تاریخ ثبت‌نام',
} as const;

export const SHELL_COPY = {
  profile: 'پروفایل من',
  dashboard: 'داشبورد',
  login: 'ورود',
  startFree: 'شروع رایگان',
  logout: 'خروج از حساب',
  home: 'صفحه اصلی',
  copyright: '© ۱۴۰۳ ریکار',
  marketingCopyright: '© ۱۴۰۳ ریکار. تمام حقوق محفوظ است.',
  tenantList: 'لیست شرکت‌ها',
  darkMode: 'تغییر به حالت تاریک',
  lightMode: 'تغییر به حالت روشن',
} as const;

export const ERROR_PAGE_COPY = {
  notFoundCode: '۴۰۴',
  notFoundMessage: 'صفحه‌ای که می‌خواستید پیدا نشد',
  backHome: 'بازگشت به صفحه اصلی',
  errorTitle: 'خطایی رخ داد',
  errorDescription: 'متأسفیم — مشکلی در نمایش این صفحه به‌وجود آمد. می‌توانید دوباره تلاش کنید.',
  retry: 'تلاش مجدد',
} as const;

export const TENANT_DETAIL_COPY = {
  metadataTitle: 'جزئیات شرکت',
  breadcrumbsRoot: 'شرکت‌ها',
  ownerBadge: 'مالک',
  activeFiscalYear: 'سال مالی فعال',
  noActiveFiscalYear: 'سال مالی فعالی نیست',
  manageFiscalYears: 'مدیریت سال‌های مالی',
  noFiscalYearTitle: 'سال مالی فعالی ندارید',
  noFiscalYearDescription: 'برای شروع کار باید یک سال مالی ایجاد کنید',
  create: 'ایجاد →',
  modulesTitle: 'ماژول‌های اصلی',
  managementTitle: 'مدیریت',
  language: 'زبان',
} as const;

export function getTenantModuleSections(tenantId: string): HubSection[] {
  return [
    {
      href: `/tenants/${tenantId}/accounting`,
      icon: BookOpen,
      title: 'حسابداری',
      description: 'سرفصل‌ها، اسناد، گزارش‌ها',
    },
    {
      href: `/tenants/${tenantId}/inventory`,
      icon: Package,
      title: 'انبار',
      description: 'کالاها، رسید و حواله، موجودی',
    },
    {
      href: `/tenants/${tenantId}/sales`,
      icon: Receipt,
      title: 'فروش',
      description: 'مشتریان، فاکتورها، دریافت‌ها',
    },
  ];
}

export function getTenantManagementSections(tenantId: string, language: string): HubSection[] {
  return [
    {
      href: `/tenants/${tenantId}/members`,
      icon: Users,
      title: 'اعضا',
      description: 'مدیریت اعضای شرکت',
      variant: 'muted',
    },
    {
      href: `/tenants/${tenantId}/roles`,
      icon: Shield,
      title: 'نقش‌ها',
      description: 'تنظیم دسترسی‌ها',
      variant: 'muted',
    },
    {
      href: `/tenants/${tenantId}/settings`,
      icon: Settings,
      title: 'تنظیمات',
      description: `${TENANT_DETAIL_COPY.language}: ${language === 'fa' ? 'فارسی' : 'English'}`,
      variant: 'muted',
    },
  ];
}

export const ACCOUNTING_HUB_COPY = {
  title: 'حسابداری',
  description: 'مدیریت سرفصل‌ها، اسناد و گزارش‌های مالی',
} as const;

export function getAccountingHubSections(tenantId: string): HubSection[] {
  return [
    {
      href: `/tenants/${tenantId}/accounting/coa`,
      icon: BookOpen,
      title: 'سرفصل های حسابداری',
      description: 'مدیریت سرفصل‌های حسابداری به صورت درختی',
    },
    {
      href: `/tenants/${tenantId}/accounting/floating-subs`,
      icon: Users,
      title: 'تفصیلی شناور',
      description: 'مشتریان، تأمین‌کنندگان، مراکز هزینه و ...',
    },
    {
      href: `/tenants/${tenantId}/accounting/journal`,
      icon: FileText,
      title: 'اسناد حسابداری',
      description: 'ثبت، ویرایش، کپی، معکوس، ادغام اسناد',
    },
    {
      href: `/tenants/${tenantId}/accounting/templates`,
      icon: Sparkles,
      title: 'قالب‌های سند',
      description: 'قالب آماده برای ثبت سریع اسناد تکراری',
    },
    {
      href: `/tenants/${tenantId}/accounting/recurring`,
      icon: Repeat,
      title: 'اسناد دوره‌ای',
      description: 'اجرای خودکار قالب در روزهای مشخص',
    },
    {
      href: `/tenants/${tenantId}/accounting/reports`,
      icon: BarChart3,
      title: 'گزارش‌های مالی',
      description: 'تراز، دفاتر، ترازنامه، سود و زیان — با خروجی Excel',
    },
    {
      href: `/tenants/${tenantId}/accounting/fiscal-years`,
      icon: Calendar,
      title: 'سال‌های مالی',
      description: 'تعریف، ویرایش، بستن و بازکردن سال‌های مالی',
    },
  ];
}

export const INVENTORY_HUB_COPY = {
  title: 'انبار',
  description: 'مدیریت کالاها، انبارها، رسید و حواله، موجودی و گزارش‌ها',
} as const;

export function getInventoryHubSections(tenantId: string): HubSection[] {
  return [
    {
      href: `/tenants/${tenantId}/inventory/products`,
      icon: Package,
      title: 'کالاها',
      description: 'تعریف، ویرایش، دسته‌بندی کالاها و خدمات',
    },
    {
      href: `/tenants/${tenantId}/inventory/categories`,
      icon: FolderTree,
      title: 'دسته‌بندی‌ها',
      description: 'سازماندهی درختی کالاها',
    },
    {
      href: `/tenants/${tenantId}/inventory/warehouses`,
      icon: Warehouse,
      title: 'انبارها',
      description: 'مدیریت انبارها و انبار پیش‌فرض',
    },
    {
      href: `/tenants/${tenantId}/inventory/documents`,
      icon: FileText,
      title: 'اسناد انبار',
      description: 'رسید، حواله، انتقال، تعدیل، برگشتی',
    },
    {
      href: `/tenants/${tenantId}/inventory/stock`,
      icon: ListChecks,
      title: 'موجودی فعلی',
      description: 'مشاهده موجودی همه کالاها در همه انبارها',
    },
    {
      href: `/tenants/${tenantId}/inventory/reports/kardex`,
      icon: FileText,
      title: 'کاردکس',
      description: 'گردش یک کالا در یک انبار',
    },
    {
      href: `/tenants/${tenantId}/inventory/reports/low-stock`,
      icon: TrendingDown,
      title: 'هشدار کمبود',
      description: 'کالاهایی که به نقطه‌ی سفارش رسیده‌اند',
    },
    {
      href: `/tenants/${tenantId}/inventory/reports/valuation`,
      icon: TrendingUp,
      title: 'ارزش موجودی',
      description: 'ارزش‌گذاری موجودی به تفکیک انبار',
    },
    {
      href: `/tenants/${tenantId}/inventory/settings`,
      icon: Settings,
      title: 'تنظیمات حسابداری',
      description: 'حساب‌های پیش‌فرض برای اتصال خودکار سند به حسابداری',
    },
  ];
}

export const SALES_HUB_COPY = {
  title: 'فروش',
  description: 'مدیریت مشتریان، فاکتور فروش، دریافت‌ها — با اتصال خودکار به انبار و حسابداری',
  activeFiscalYearWarning: 'برای آمار فروش، یک سال مالی فعال داشته باشید.',
  totalSales: 'فروش کل',
  invoice: 'فاکتور',
  received: 'دریافت‌شده',
  fromAllInvoices: 'از کل فاکتورها',
  receivable: 'دریافتنی فعلی',
  receivableDescription: 'مانده طلب از مشتریان',
  overdue: 'معوقات',
  overdueInvoice: 'فاکتور معوق',
  topCustomer: 'برترین مشتری',
  topCustomerAmount: 'جمع خریدها',
  quickAccess: 'دسترسی سریع',
  draftInvoices: 'فاکتورهای پیش‌نویس',
  quotes: 'پیش‌فاکتورها',
  newInvoice: '+ فاکتور جدید',
  newPayment: '+ ثبت دریافت',
} as const;

export function getSalesHubSections(tenantId: string): HubSection[] {
  return [
    { href: `/tenants/${tenantId}/sales/customers`, icon: Users, title: 'مشتریان', description: 'مدیریت مشتریان، اطلاعات تماس، اعتبار' },
    { href: `/tenants/${tenantId}/sales/documents?type=quote`, icon: FileText, title: 'پیش‌فاکتورها', description: 'ارائه قیمت بدون اثر مالی یا انباری' },
    { href: `/tenants/${tenantId}/sales/documents?type=order`, icon: ShoppingCart, title: 'سفارش‌های فروش', description: 'تعهد فروش بدون تحویل' },
    { href: `/tenants/${tenantId}/sales/documents?type=invoice`, icon: Receipt, title: 'فاکتورهای فروش', description: 'فاکتور قطعی — کاهش موجودی + سند مالی' },
    { href: `/tenants/${tenantId}/sales/payments`, icon: Wallet, title: 'دریافت‌ها', description: 'دریافت پرداختی از مشتریان' },
    { href: `/tenants/${tenantId}/sales/reports`, icon: BarChart3, title: 'گزارش‌ها', description: 'فروش ماهیانه، رتبه‌بندی، تحلیل سنی دریافتنی' },
    { href: `/tenants/${tenantId}/sales/settings`, icon: Settings, title: 'تنظیمات حسابداری', description: 'حساب‌های پیش‌فرض، نرخ مالیات، اتصال خودکار' },
  ];
}

export const LANDING_PAGE_COPY = {
  badge: 'نسخه ۱.۰ منتشر شد',
  headingTop: 'حسابداری ابری',
  headingAccent: 'ساده و حرفه‌ای',
  description: 'ریکار به شما کمک می‌کند کسب‌وکارتان را بدون پیچیدگی مدیریت کنید. حسابداری چندشرکتی، گزارش‌های لحظه‌ای و امنیت بانکی.',
  primaryAction: 'شروع رایگان',
  secondaryAction: 'مشاهده ویژگی‌ها',
  trialNote: 'بدون نیاز به کارت بانکی · ۱۴ روز رایگان',
  featuresTitle: 'همه چیزی که نیاز دارید',
  featuresDescription: 'از مدیریت حساب‌ها تا گزارش‌های پیشرفته — همه در یک جا',
  pricingTitle: 'قیمت‌گذاری شفاف',
  pricingDescription: 'بدون هزینه پنهان — همان چیزی که می‌بینید پرداخت می‌کنید',
  pricingNote: 'قیمت‌گذاری نسخه حرفه‌ای به‌زودی اعلام می‌شود',
  ctaTitle: 'همین حالا شروع کنید',
  ctaDescription: 'بدون نیاز به نصب، بدون پیچیدگی. در کمتر از ۲ دقیقه حساب بسازید و آغاز کنید.',
  ctaAction: 'ساخت حساب رایگان',
} as const;

export const LANDING_FEATURES = [
  {
    icon: Building2,
    title: 'چندشرکتی',
    description: 'بدون محدودیت چند شرکت بسازید و هر یک تنظیمات و کاربران مخصوص خود را داشته باشد.',
  },
  {
    icon: Shield,
    title: 'امنیت بانکی',
    description: 'تایید موبایل با OTP، رمزگذاری استاندارد، و سیستم نقش و دسترسی پیشرفته.',
  },
  {
    icon: Zap,
    title: 'سرعت بالا',
    description: 'با تکنولوژی روز ساخته شده — هر کلیک سریع، هر گزارش لحظه‌ای.',
  },
  {
    icon: BarChart3,
    title: 'گزارش‌های جامع',
    description: 'تراز، سود و زیان، گردش حساب — همه قابل خروجی و چاپ.',
  },
  {
    icon: Users,
    title: 'مدیریت تیم',
    description: 'دعوت همکاران، تعریف نقش‌های سفارشی و کنترل دقیق دسترسی‌ها.',
  },
  {
    icon: CheckCircle2,
    title: 'استاندارد ایرانی',
    description: 'تقویم شمسی، تومان، سال مالی شمسی — با عادت‌های شما هماهنگ.',
  },
] as const;

export const LANDING_PRICING_PLANS = [
  {
    name: 'پایه',
    price: 'رایگان',
    period: '',
    description: 'برای آشنایی با محصول',
    features: ['۱ شرکت', 'تا ۲ کاربر', '۱۴ روز رایگان', 'پشتیبانی پایه'],
    highlighted: false,
  },
  {
    name: 'حرفه‌ای',
    price: '—',
    period: 'در ماه',
    description: 'مناسب کسب‌وکارهای رشدیافته',
    features: ['شرکت نامحدود', 'کاربر نامحدود', 'گزارش‌های پیشرفته', 'پشتیبانی اولویت‌دار'],
    highlighted: true,
  },
] as const;
