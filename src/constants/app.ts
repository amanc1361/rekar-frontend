import {
  Settings2,
  PlusCircle,
  Inbox,
  LifeBuoy,
  ArrowDownUp,
  ArrowLeftRight,
  BadgeDollarSign,
  BarChart3,
  BookOpen,
  Briefcase,
  CalendarClock,
  Coins,
  Globe,
  Building2,
  Building,
  Boxes,
  Calculator,
  Calendar,
  ClipboardList,
  History,
  ClipboardCheck,
  LineChart,
  MinusCircle,
  Wrench,
  FileSpreadsheet,
  FileSignature,
  CreditCard,
  Factory,
  FileCheck,
  FileText,
  FolderTree,
  Landmark,
  LayoutDashboard,
  ListChecks,
  Package,
  PackageCheck,
  Plus,
  Receipt,
  Repeat,
  Settings,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Tags,
  Award,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Truck,
  User,
  Users,
  Warehouse,
  Wallet,
  Zap,
  type LucideIcon,
  Workflow,
  FolderCog,
  Send, ArrowDownToLine, ArrowUpFromLine, Files, FileBarChart, Printer } from 'lucide-react';

export type AppNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  children?: AppNavItem[];
  moduleCode?: string; // کد ماژول برای فیلتر دسترسی
  featureCode?: string; // کد زیرمجموعه برای فیلتر دسترسی (entitlements)
  accentKey?: ModuleAccentKey;
  /** گزینه‌ی غیرفعال (هنوز پیاده نشده): نمایش بدون پیوند با برچسب «به‌زودی» */
  disabled?: boolean;
  /** دسترسی لازم برای نمایش در منو (RBAC)؛ تا تأیید دسترسی پنهان می‌ماند */
  perm?: string;
  /** فقط مالک شرکت */
  ownerOnly?: boolean;
};

export type AppNavSection = {
  label?: string;
  items: AppNavItem[];
  kind?: 'primary' | 'modules' | 'management';
};

export type ModuleAccentKey =
  | 'home'
  | 'accounting'
  | 'inventory'
  | 'sales'
  | 'treasury'
  | 'tax'
  | 'manufacturing'
  | 'payroll'
  | 'fixed-assets'
  | 'ticketing'
  | 'storefront'
  | 'visitor-portal'
  | 'management';

export type ModuleAccentDefinition = {
  label: string;
  icon: LucideIcon;
  color: string;
};

export const MODULE_ACCENTS: Record<ModuleAccentKey, ModuleAccentDefinition> = {
  home: { label: 'پیشخوان', icon: LayoutDashboard, color: 'var(--module-home)' },
  accounting: { label: 'حسابداری', icon: BookOpen, color: 'var(--module-accounting)' },
  inventory: { label: 'انبارداری', icon: Package, color: 'var(--module-inventory)' },
  sales: { label: 'فروش', icon: Receipt, color: 'var(--module-sales)' },
  treasury: { label: 'خزانه‌داری', icon: Wallet, color: 'var(--module-treasury)' },
  tax: { label: 'سامانه مالیاتی', icon: Landmark, color: 'var(--module-tax)' },
  manufacturing: { label: 'تولید', icon: Factory, color: 'var(--module-manufacturing)' },
  payroll: { label: 'حقوق و دستمزد', icon: BadgeDollarSign, color: 'var(--module-payroll)' },
  'fixed-assets': { label: 'دارایی ثابت', icon: Building, color: 'var(--module-fixed-assets)' },
  ticketing: { label: 'پشتیبانی و تیکت', icon: LifeBuoy, color: 'var(--module-ticketing)' },
  storefront: { label: 'ویترین فروش', icon: Globe, color: 'var(--module-storefront)' },
  'visitor-portal': { label: 'پرتال بازدیدکننده', icon: Users, color: 'var(--module-visitor-portal)' },
  management: { label: 'مدیریت و تنظیمات', icon: Settings, color: 'var(--module-management)' },
};

export function getModuleAccentKeyFromPath(pathname: string): ModuleAccentKey {
  if (pathname.includes('/accounting')) return 'accounting';
  if (pathname.includes('/inventory')) return 'inventory';
  if (pathname.includes('/tax/')) return 'tax';
  if (pathname.includes('/store/') || pathname.includes('/sales')) return 'sales';
  if (pathname.includes('/purchases')) return 'sales'; // خرید بخشی از فروشگاه است
  if (pathname.includes('/treasury')) return 'treasury';
  if (pathname.includes('/manufacturing')) return 'manufacturing';
  if (pathname.includes('/payroll')) return 'payroll';
  if (pathname.includes('/fixed-assets')) return 'fixed-assets';
  if (pathname.includes('/ticketing')) return 'ticketing';
  if (pathname.includes('/storefront')) return 'storefront';
  if (pathname.startsWith('/v/')) return 'visitor-portal';
  if (
    pathname === '/profile' ||
    pathname === '/tenants' ||
    pathname.startsWith('/platform-admin')
  ) {
    return 'management';
  }
  if (
    ['/members', '/roles', '/activity-log', '/subscription', '/settings'].some(
      (segment) => pathname.includes(segment),
    )
  ) {
    return 'management';
  }

  return 'home';
}

export type HubSection = {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  variant?: 'default' | 'muted';
  moduleCode?: string; // کد ماژول برای فیلتر دسترسی (entitlements)
  featureCode?: string; // کد زیرمجموعه برای فیلتر دسترسی (entitlements)
  perm?: string; // دسترسی لازم برای نمایش در صفحه‌ی ماژول (RBAC)
  /** دسترسی لازم برای نمایش در منوی کناری؛ «a|b» = هرکدام */
  navPerm?: string;
  disabled?: boolean; // هنوز پیاده نشده (غیرفعال، بدون پیوند)
};

export const APP_BRAND = {
  name: 'ریکار',
  mark: 'ر',
  logoSrc: '/brand/logo-mark-128.png',
  logoDarkSrc: '/brand/logo-mark-white-512.png',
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
  { href: '/dashboard', label: 'پیشخوان', icon: LayoutDashboard, accentKey: 'home' },
  { href: '/tenants', label: 'شرکت‌ها', icon: Building2, accentKey: 'management' },
  { href: '/profile', label: 'پروفایل', icon: User, accentKey: 'management' },
];

export function getTenantNavSections(tenantId: string): AppNavSection[] {
  return [
    {
      label: 'شرکت',
      kind: 'primary',
      items: [
        {
          href: `/tenants/${tenantId}`,
          label: 'صفحه شرکت',
          icon: LayoutDashboard,
          accentKey: 'home',
        },
      ],
    },
    {
      label: '',
      kind: 'modules',
      items: [
        {
          href: `/retail/${tenantId}`,
          label: 'نسخه فروشگاهی',
          moduleCode: 'RETAIL',
          icon: ShoppingBag,
          accentKey: 'sales',
        },
        {
          href: `/tenants/${tenantId}/accounting`,
          label: 'حسابداری',
          moduleCode: 'ACC',
          icon: BookOpen,
          accentKey: 'accounting',
          children: getAccountingHubSections(tenantId).map(({ href, icon, title, featureCode }) => ({
            href,
            icon,
            label: title,
            featureCode,
          })),
        },
        {
          href: `/tenants/${tenantId}/inventory`,
          label: 'انبار',
          moduleCode: 'INV',
          icon: Package,
          accentKey: 'inventory',
          children: getInventoryHubSections(tenantId).map(({ href, icon, title, featureCode, perm }) => ({
            href,
            icon,
            label: title,
            featureCode,
            perm,
          })),
        },
        {
          href: `/tenants/${tenantId}/store/dashboard`,
          label: 'فروش',
          moduleCode: 'SAL',
          icon: Receipt,
          accentKey: 'sales',
          children: getSalesHubSections(tenantId).map(({ href, icon, title, featureCode, disabled, navPerm, perm }) => ({
            href,
            icon,
            label: title,
            featureCode,
            disabled,
            perm: navPerm ?? perm,
          })),
        },
        {
          href: `/tenants/${tenantId}/treasury`,
          label: 'خزانه‌داری',
          moduleCode: 'TREASURY',
          icon: Wallet,
          accentKey: 'treasury',
          children: getTreasuryHubSections(tenantId).map(({ href, icon, title, featureCode }) => ({
            href,
            icon,
            label: title,
            featureCode,
          })),
        },
        {
          href: `/tenants/${tenantId}/tax/moadian`,
          label: 'سامانه مالیاتی',
          moduleCode: 'MOADIAN',
          icon: Landmark,
          accentKey: 'tax',
          children: getTaxHubSections(tenantId).map(({ href, icon, title, featureCode }) => ({ href, icon, label: title, featureCode })),
        },
        {
          href: `/tenants/${tenantId}/manufacturing`,
          label: 'تولید',
          moduleCode: 'PRD',
          icon: Factory,
          accentKey: 'manufacturing',
          children: getManufacturingHubSections(tenantId).map(({ href, icon, title, featureCode }) => ({
            href,
            icon,
            label: title,
            featureCode,
          })),
        },
        {
          href: `/tenants/${tenantId}/payroll`,
          label: 'حقوق و دستمزد',
          moduleCode: 'PAY',
          icon: BadgeDollarSign,
          accentKey: 'payroll',
          children: getPayrollHubSections(tenantId).map(({ href, icon, title, featureCode }) => ({
            href,
            icon,
            label: title,
            featureCode,
          })),
        },
        {
          href: `/tenants/${tenantId}/fixed-assets`,
          label: 'دارایی‌های ثابت',
          moduleCode: 'FA',
          icon: Building,
          accentKey: 'fixed-assets',
          children: getFixedAssetsHubSections(tenantId).map(({ href, icon, title, featureCode }) => ({
            href,
            icon,
            label: title,
            featureCode,
          })),
        },
        {
          href: `/tenants/${tenantId}/ticketing`,
          label: 'پشتیبانی و تیکت',
          moduleCode: 'TICKET',
          icon: LifeBuoy,
          accentKey: 'ticketing',
          children: getTicketingHubSections(tenantId).map(({ href, icon, title, featureCode }) => ({
            href,
            icon,
            label: title,
            featureCode,
          })),
        },
        {
          href: `/tenants/${tenantId}/storefront`,
          label: 'فروشگاه آنلاین',
          moduleCode: 'SHOP',
          icon: Globe,
          accentKey: 'storefront',
          children: [
            {
              href: `/tenants/${tenantId}/storefront`,
              icon: Globe,
              label: 'تنظیمات',
              featureCode: 'sto.settings',
            },
            {
              href: `/tenants/${tenantId}/storefront/products`,
              icon: Package,
              label: 'کالاهای فروشگاه',
              featureCode: 'sto.orders',
            },
            {
              href: `/tenants/${tenantId}/storefront/orders`,
              icon: ClipboardList,
              label: 'سفارش‌ها',
              featureCode: 'sto.orders',
            },
            {
              href: `/tenants/${tenantId}/storefront/shipping`,
              icon: Truck,
              label: 'روش‌های ارسال',
              featureCode: 'sto.shipping',
            },
            {
              href: `/tenants/${tenantId}/storefront/payment-gateways`,
              icon: CreditCard,
              label: 'درگاه‌های پرداخت',
              featureCode: 'sto.gateways',
            },
          ],
        },
        {
          href: `/tenants/${tenantId}/storefront/pos`,
          label: 'صندوق فروشگاهی',
          moduleCode: 'STOREFRONT',
          icon: Wallet,
          accentKey: 'storefront',
          children: [
            {
              href: `/tenants/${tenantId}/storefront/pos`,
              icon: Wallet,
              label: 'صندوق فروش',
              featureCode: 'sto.registers',
            },
            {
              href: `/tenants/${tenantId}/storefront/shifts`,
              icon: ClipboardList,
              label: 'گزارش شیفت‌ها',
              featureCode: 'sto.registers',
            },
            {
              href: `/tenants/${tenantId}/storefront/sales-report`,
              icon: TrendingUp,
              label: 'گزارش فروش صندوق',
              featureCode: 'sto.registers',
            },
            {
              href: `/tenants/${tenantId}/storefront/registers`,
              icon: Wallet,
              label: 'صندوق‌ها',
              featureCode: 'sto.registers',
            },
          ],
        },
      ],
    },
    {
      label: 'مدیریت و تنظیمات',
      kind: 'management',
      items: [
        {
          href: `/tenants/${tenantId}/members`,
          label: 'تعریف کاربر',
          perm: 'tenant:member:read',
          icon: Users,
          accentKey: 'management',
        },
        {
          href: `/tenants/${tenantId}/roles`,
          label: 'نقش‌ها',
          perm: 'tenant:role:read',
          icon: Shield,
          accentKey: 'management',
        },
        {
          href: `/tenants/${tenantId}/activity-log`,
          label: 'گزارش فعالیت',
          ownerOnly: true,
          icon: History,
          accentKey: 'management',
        },
        {
          href: `/tenants/${tenantId}/subscription`,
          label: 'اشتراک',
          perm: 'subscription:read|subscription:buy',
          icon: CreditCard,
          accentKey: 'management',
        },
        {
          href: `/tenants/${tenantId}/settings`,
          label: 'تنظیمات',
          perm: 'tenant:settings:read|tenant:settings:update',
          icon: Settings,
          accentKey: 'management',
        },
      ],
    },
  ];
}

export const DASHBOARD_COPY = {
  title: 'پیشخوان',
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
  dashboard: 'پیشخوان',
  login: 'ورود',
  startFree: 'شروع رایگان',
  logout: 'خروج از حساب',
  home: 'صفحه اصلی',
  copyright: '© ۱۴۰۵ ریکار',
  marketingCopyright: '© ۱۴۰۵ ریکار، محصول گروه نرم‌افزاری Double Intelligence؛ تمام حقوق محفوظ است.',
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
  metadataTitle: 'میز کار شرکت',
  breadcrumbsRoot: 'شرکت‌ها',
  ownerBadge: 'مالک',
  activeFiscalYear: 'دوره مالی فعال',
  noActiveFiscalYear: 'دوره مالی فعالی نیست',
  manageFiscalYears: 'مدیریت دوره های مالی',
  noFiscalYearTitle: 'دوره مالی فعالی ندارید',
  noFiscalYearDescription: 'برای شروع کار باید یک دوره مالی ایجاد کنید',
  create: 'ایجاد →',
  modulesTitle: 'ماژول‌های اصلی',
  managementTitle: 'مدیریت',
  language: 'زبان',
} as const;

export function getTenantModuleSections(tenantId: string): HubSection[] {
  return [
    {
      href: `/retail/${tenantId}`,
      icon: ShoppingBag,
      title: 'نسخه فروشگاهی',
      description: 'محیط ساده فروش، صندوق، کالا و حساب طرف‌ها',
      moduleCode: 'RETAIL',
    },
    {
      href: `/tenants/${tenantId}/accounting`,
      icon: BookOpen,
      title: 'حسابداری',
      description: 'سرفصل‌ها، اسناد، گزارش‌ها',
      moduleCode: 'ACC',
    },
    {
      href: `/tenants/${tenantId}/inventory`,
      icon: Package,
      title: 'انبار',
      description: 'کالاها، رسید و حواله، موجودی',
      moduleCode: 'INV',
    },
    {
      href: `/tenants/${tenantId}/store/dashboard`,
      icon: Receipt,
      title: 'فروش',
      description: 'خرید، فروش، طرف حساب‌ها، دریافت و پرداخت',
      moduleCode: 'SAL',
    },
    {
      href: `/tenants/${tenantId}/treasury`,
      icon: Wallet,
      title: 'خزانه‌داری',
      description: 'صندوق، بانک، چک و تراکنش‌ها',
      moduleCode: 'TREASURY',
    },
    {
      href: `/tenants/${tenantId}/manufacturing`,
      icon: Factory,
      title: 'تولید',
      description: 'فرمول ساخت، سفارش تولید، حواله مصرف و رسید تولید',
      moduleCode: 'PRD',
    },
    {
      href: `/tenants/${tenantId}/payroll`,
      icon: BadgeDollarSign,
      title: 'حقوق و دستمزد',
      description: 'پرسنل، احکام، فیش حقوقی، بیمه و مالیات',
      moduleCode: 'PAY',
    },
    {
      href: `/tenants/${tenantId}/fixed-assets`,
      icon: Building,
      title: 'دارایی‌های ثابت',
      description: 'مدیریت دارایی، استهلاک، تعمیرات و واگذاری',
      moduleCode: 'FA',
    },
    {
      href: `/tenants/${tenantId}/ticketing`,
      icon: LifeBuoy,
      title: 'پشتیبانی و تیکت',
      description: 'تیکت، ارجاع بین کارشناسان، درخواست داخلی و SLA',
      moduleCode: 'TICKET',
    },
  ];
}

export function getTenantManagementSections(tenantId: string, language: string): HubSection[] {
  return [
    {
      href: `/tenants/${tenantId}/members`,
      icon: Users,
      title: 'تعریف کاربر',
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
    }
  ];
}

export const ACCOUNTING_HUB_COPY = {
  title: 'حسابداری',
  description: 'مدیریت سرفصل‌ها، اسناد و گزارش‌های مالی',
} as const;

export function getAccountingHubSections(tenantId: string): HubSection[] {
  return [
    {
      href: `/tenants/${tenantId}/accounting/dashboard`,
      icon: LayoutDashboard,
      title: 'پیشخوان حسابداری',
      description: 'KPIs، نمودارها، هشدارها و دید کلی از وضعیت مالی',
      featureCode: 'acc.dashboard',
    },
    {
      href: `/tenants/${tenantId}/accounting/coa`,
      icon: BookOpen,
      title: 'سرفصل‌های حسابداری',
      description: 'مدیریت سرفصل‌های حسابداری به صورت درختی',
      featureCode: 'acc.coa',
    },
    {
      href: `/tenants/${tenantId}/accounting/journal`,
      icon: FileText,
      title: 'اسناد حسابداری',
      description: 'ثبت، ویرایش، کپی، معکوس، ادغام اسناد',
      featureCode: 'acc.journal',
    },
    {
      href: `/tenants/${tenantId}/accounting/reports`,
      icon: BarChart3,
      title: 'گزارش‌های مالی',
      description: 'تراز، دفاتر، ترازنامه، سود و زیان — با خروجی Excel',
      featureCode: 'acc.reports',
    },
    {
      href: `/tenants/${tenantId}/accounting/templates`,
      icon: Sparkles,
      title: 'قالب سند',
      description: 'قالب آماده برای ثبت سریع اسناد تکراری',
      featureCode: 'acc.templates',
    },
    {
      href: `/tenants/${tenantId}/accounting/recurring`,
      icon: Repeat,
      title: 'اسناد دوره‌ای',
      description: 'اجرای خودکار قالب در روزهای مشخص',
      featureCode: 'acc.recurring',
    },
    {
      href: `/tenants/${tenantId}/accounting/cost-centers`,
      icon: Building2,
      title: 'مراکز هزینه',
      description: 'مدیریت شعبه‌ها، بخش‌ها، تیم‌ها — ساختار درختی',
      featureCode: 'acc.cost_centers',
    },
    {
      href: `/tenants/${tenantId}/accounting/currencies`,
      icon: Coins,
      title: 'ارزها و نرخ تبدیل',
      description: 'مدیریت ارزها و ثبت نرخ روزانه',
      featureCode: 'acc.currencies',
    },
    {
      href: `/tenants/${tenantId}/accounting/budgets`,
      icon: Wallet,
      title: 'بودجه‌بندی',
      description: 'تعریف بودجه per حساب + گزارش انحراف از عملکرد واقعی',
      featureCode: 'acc.budgets',
    },
    {
      href: `/tenants/${tenantId}/accounting/import`,
      icon: FileSpreadsheet,
      title: 'بارگذاری از اکسل',
      description: 'وارد کردن سرفصل‌ها از خروجی Excel هر نرم‌افزاری (سپیدار، محک، هلو، راهکاران)',
      featureCode: 'acc.import',
    },
    {
      href: `/tenants/${tenantId}/accounting/posting-settings`,
      icon: Workflow,
      title: 'حساب‌های سند خودکار',
      featureCode: 'acc.posting',
      description: 'حسابی که عملیات هر ماژول با آن سند حسابداری می‌زند — پیش‌فرض سامانه یا تنظیم شرکت',
    },
    {
      href: `/tenants/${tenantId}/accounting/fiscal-years`,
      icon: Calendar,
      title: 'سال‌های مالی',
      description: 'تعریف، ویرایش، بستن و بازکردن دوره های مالی',
      featureCode: 'acc.fiscal_year',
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
      featureCode: 'inv.products',
    },
    {
      href: `/tenants/${tenantId}/inventory/documents`,
      icon: FileText,
      title: 'اسناد انبار',
      description: 'رسید، حواله، انتقال، تعدیل، برگشتی',
      featureCode: 'inv.documents',
    },
    {
      href: `/tenants/${tenantId}/inventory/reports`,
      icon: BarChart3,
      title: 'گزارش‌های انبار',
      description: 'موجودی کالا، کاردکس، گردش کالا، نقطه سفارش و پیشنهاد سفارش (مقداری)',
      featureCode: 'inv.reports',
    },
    {
      href: `/tenants/${tenantId}/inventory/accounting-reports`,
      icon: Wallet,
      title: 'گزارش‌های حسابداری انبار',
      description: 'کارت حسابداری و کاردکس کالا با فی و مبلغ — میانگین موزون و FIFO',
      featureCode: 'inv.reports',
      perm: 'inv:accounting_report:read',
    },
    {
      href: `/tenants/${tenantId}/inventory/stock-counts`,
      icon: ClipboardCheck,
      title: 'انبارگردانی',
      description: 'شمارش فیزیکی موجودی و ثبت خودکار سند تعدیل',
      featureCode: 'inv.stock_counts',
    },
    {
      href: `/tenants/${tenantId}/inventory/setup`,
      icon: FolderCog,
      title: 'تعاریف اولیه',
      featureCode: 'inv.setup',
      description: 'انبارها، دسته‌بندی کالا، و بارگذاری از اکسل',
    },
    {
      href: `/tenants/${tenantId}/inventory/settings`,
      icon: Settings,
      title: 'تنظیمات حسابداری',
      description: 'حساب‌های پیش‌فرض برای اتصال خودکار سند به حسابداری',
      featureCode: 'inv.settings',
    },
  ];
}

export const SALES_HUB_COPY = {
  title: 'فروشگاه',
  description: 'خرید، فروش، طرف حساب‌ها، دریافت و پرداخت — با اتصال خودکار به انبار و حسابداری',
  activeFiscalYearWarning: 'برای آمار فروش، یک دوره مالی فعال داشته باشید.',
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
    { href: `/tenants/${tenantId}/store/dashboard`, icon: LayoutDashboard, title: 'پیشخوان', description: 'فروش و خرید امروز و ماه، پرفروش‌ها و آخرین فاکتورها', featureCode: 'sal.dashboard', perm: 'store:sale:read' },
    { href: `/tenants/${tenantId}/store/invoices`, icon: Receipt, title: 'مدیریت فاکتورها', description: 'فاکتورهای خرید و فروش، پیش‌فاکتور و برگشتی‌ها', featureCode: 'sal.invoices', perm: 'store:sale:read' },
    { href: `/tenants/${tenantId}/store/parties`, icon: Users, title: 'طرف حساب‌ها', description: 'خریدار / فروشنده، بازاریاب و کارکن', featureCode: 'sal.customers', perm: 'store:party:read' },
    { href: `/tenants/${tenantId}/store/sales-reports`, icon: TrendingUp, title: 'گزارش‌های فروش', description: 'فروش، خرید، خدمات، خدمات کارکنان و سود/زیان کالای فروش‌رفته', featureCode: 'sal.reports', navPerm: 'store:sales_report:read|store:purchase_report:read|store:service_report:read|store:profit_report:read' },
    { href: `/tenants/${tenantId}/store/party-reports`, icon: FileBarChart, title: 'گزارش‌های طرف حساب', description: 'بدهکاران، بستانکاران، گردش و صورت‌حساب شخص، عملکرد و رده‌بندی مشتریان', featureCode: 'sal.customers', perm: 'store:party:read' },
    { href: `/tenants/${tenantId}/store/print-templates`, icon: Printer, title: 'قالب‌های چاپ', description: 'طراحی فاکتور و اسناد با لوگو، رنگ، ستون‌ها و بلوک‌های دلخواه', featureCode: 'sal.invoices', perm: 'store:print_template:manage' },
    { href: `/tenants/${tenantId}/store/services`, icon: Wrench, title: 'فهرست خدمات', description: 'خدمات قابل خرید و فروش (بدون موجودی انبار)', featureCode: 'sal.services', perm: 'store:service:read' },
    { href: `/tenants/${tenantId}/store/pricing`, icon: Tags, title: 'قیمت‌گذاری و تخفیفات دوره‌ای', description: 'به‌زودی', featureCode: 'sal.pricing', disabled: true },
    { href: `/tenants/${tenantId}/store/visitors`, icon: Award, title: 'ویزیتور', description: 'به‌زودی', featureCode: 'sal.agents', disabled: true },
    { href: `/tenants/${tenantId}/store/settings/accounting`, icon: Settings, title: 'تنظیمات حسابداری', description: 'حساب‌های سند خودکار اسناد فروشگاه', featureCode: 'sal.settings', perm: 'acc:posting:read' },
  ];
}

export function getTreasuryHubSections(tenantId: string): HubSection[] {
  const b = `/tenants/${tenantId}/treasury`;
  return [
    { href: `${b}/dashboard`, icon: LayoutDashboard, title: 'داشبورد خزانه‌داری', description: 'مانده‌ی حساب‌های نقدی، چک‌های نزدیک سررسید و تطبیق‌های باز', featureCode: 'tre.dashboard' },
    { href: `${b}/receipts/new`, icon: ArrowDownToLine, title: 'قبض دریافت', description: 'دریافت نقدی، کارت‌خوان، حواله و چک — ترکیبی', featureCode: 'tre.receipts' },
    { href: `${b}/payments/new`, icon: ArrowUpFromLine, title: 'قبض پرداخت', description: 'پرداخت بانکی، نقدی، تنخواه، صدور و خرج چک — ترکیبی', featureCode: 'tre.payments' },
    { href: `${b}/vouchers`, icon: Files, title: 'مدیریت قبض‌ها', description: 'جست‌وجو، مشاهده، چاپ و ابطال قبض‌ها', featureCode: 'tre.vouchers' },
    { href: `${b}/cheques?tab=issued`, icon: FileSignature, title: 'چک‌های صادره', description: 'وصول و برگشت چک‌های صادره', featureCode: 'tre.cheques' },
    { href: `${b}/cheques?tab=received`, icon: FileSignature, title: 'چک‌های وارده', description: 'واگذاری، وصول، برگشت و پیامک سررسید', featureCode: 'tre.cheques' },
    { href: `${b}/reports/cheques-status`, icon: ClipboardList, title: 'مدیریت چک‌ها', description: 'وضعیت جاری و سررسید همه‌ی چک‌ها', featureCode: 'tre.cheques' },
    { href: `${b}/reports`, icon: FileBarChart, title: 'گزارش‌های خزانه‌داری', description: 'گزارش‌های چک، قبض، انتقال، گردش و نقدینگی', featureCode: 'tre.reports' },
    { href: `${b}/internal-transfers`, icon: ArrowLeftRight, title: 'انتقال وجه داخلی', description: 'جابه‌جایی وجه بین حساب‌های نقدی شرکت', featureCode: 'tre.transfers' },
    { href: `${b}/accounts`, icon: Landmark, title: 'حساب‌های نقدی', description: 'حساب‌های بانکی، صندوق‌ها و تنخواه‌ها با مانده از دفتر', featureCode: 'tre.accounts' },
    { href: `${b}/reconciliation`, icon: ClipboardCheck, title: 'تطبیق بانکی', description: 'تطبیق صورتحساب بانک با دفتر و مغایرت‌ها', featureCode: 'tre.reconcile' },
  ];
}


export function getManufacturingHubSections(tenantId: string): HubSection[] {
  return [
    {
      href: `/tenants/${tenantId}/manufacturing/boms`,
      icon: Package,
      title: 'فرمول‌های ساخت',
      description: 'تعریف ترکیب مواد اولیه برای ساخت محصولات',
      featureCode: 'prd.bom',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/orders`,
      icon: ClipboardList,
      title: 'سفارش‌های تولید',
      description: 'برنامه‌ریزی و پیگیری سفارش‌های تولید',
      featureCode: 'prd.orders',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/material-issues`,
      icon: ArrowLeftRight,
      title: 'حواله‌های مصرف',
      description: 'حواله‌های صادر‌شده برای برداشت مواد اولیه',
      featureCode: 'prd.material_issues',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/receipts`,
      icon: PackageCheck,
      title: 'رسیدهای تولید',
      description: 'رسیدهای ثبت‌شده برای محصولات تولیدی',
      featureCode: 'prd.receipts',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/reports`,
      icon: BarChart3,
      title: 'گزارش‌های تولید',
      description: 'بهای تمام‌شده، تحلیل ضایعات، مصرف مواد، پیشرفت سفارش‌ها',
      featureCode: 'prd.reports',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/settings`,
      icon: Settings,
      title: 'تنظیمات تولید',
      description: 'نرخ پیش‌فرض سربار و دستمزد برای محاسبه‌ی بهای تمام‌شده',
      featureCode: 'prd.settings',
    },
  ];
}

export function getPayrollHubSections(tenantId: string): HubSection[] {
  return [
    {
      href: `/tenants/${tenantId}/payroll/employees`,
      icon: Users,
      title: 'پرسنل',
      description: 'مدیریت کارمندان، اطلاعات شخصی، بانکی و بیمه',
      featureCode: 'pay.employees',
    },
    {
      href: `/tenants/${tenantId}/payroll/contracts`,
      icon: FileText,
      title: 'احکام استخدام',
      description: 'صدور و مدیریت احکام پرسنل، حقوق پایه و مزایا',
      featureCode: 'pay.contracts',
    },
    {
      href: `/tenants/${tenantId}/payroll/calculator`,
      icon: Calculator,
      title: 'محاسبه‌گر فیش حقوقی',
      description: 'پیش‌نمایش محاسبه فیش بدون ذخیره',
      featureCode: 'pay.calculator',
    },
    {
      href: `/tenants/${tenantId}/payroll/periods`,
      icon: ClipboardList,
      title: 'دوره‌های حقوقی',
      description: 'محاسبه و دائم‌سازی حقوق ماهانه',
      featureCode: 'pay.periods',
    },
    {
      href: `/tenants/${tenantId}/payroll/slips`,
      icon: BadgeDollarSign,
      title: 'فیش‌های حقوقی',
      description: 'مشاهده، ویرایش، چاپ و پرداخت فیش‌ها',
      featureCode: 'pay.slips',
    },
    {
      href: `/tenants/${tenantId}/payroll/loans`,
      icon: Wallet,
      title: 'وام‌ها',
      description: 'مدیریت وام پرسنل و اقساط',
      featureCode: 'pay.loans',
    },
    {
      href: `/tenants/${tenantId}/payroll/reports`,
      icon: BarChart3,
      title: 'گزارش‌های حقوق',
      description: 'خلاصه ماهانه/سالانه، خروجی بیمه DSK، مالیات و فایل بانکی',
      featureCode: 'pay.reports',
    },
    {
      href: `/tenants/${tenantId}/payroll/departments`,
      icon: Building2,
      title: 'دپارتمان‌ها',
      description: 'تعریف بخش‌های سازمانی',
      featureCode: 'pay.organization',
    },
    {
      href: `/tenants/${tenantId}/payroll/positions`,
      icon: Briefcase,
      title: 'سمت‌ها',
      description: 'تعریف عناوین شغلی',
      featureCode: 'pay.organization',
    },
    {
      href: `/tenants/${tenantId}/payroll/settings`,
      icon: Settings,
      title: 'تنظیمات حقوق و دستمزد',
      description: 'نرخ بیمه و مالیات، پلکان مالیاتی، حداقل حقوق سالانه',
      featureCode: 'pay.settings',
    },
  ];
}

export function getFixedAssetsHubSections(tenantId: string): HubSection[] {
  return [
    { href: `/tenants/${tenantId}/fixed-assets/assets`, icon: Building, title: 'دارایی‌ها', description: 'کارت دارایی، تحصیل، انتقال، تجدید ارزیابی، فروش و اسقاط', featureCode: 'fa.assets' },
    { href: `/tenants/${tenantId}/fixed-assets/categories`, icon: Boxes, title: 'گروه‌های دارایی', description: 'پیش‌فرض‌های عمر و روش استهلاک', featureCode: 'fa.categories' },
    { href: `/tenants/${tenantId}/fixed-assets/locations`, icon: Boxes, title: 'محل‌ها و تحویل‌گیرندگان', description: 'محل استقرار و مسئول دارایی‌ها', featureCode: 'fa.assets' },
    { href: `/tenants/${tenantId}/fixed-assets/depreciation`, icon: ClipboardList, title: 'استهلاک', description: 'پیش‌نمایش، ثبت گروهی و ابطال', featureCode: 'fa.depreciation' },
    { href: `/tenants/${tenantId}/fixed-assets/counts`, icon: ClipboardList, title: 'شمارش فیزیکی', description: 'کنترل وجود و وضعیت اموال', featureCode: 'fa.assets' },
    { href: `/tenants/${tenantId}/fixed-assets/reports`, icon: FileSpreadsheet, title: 'گزارش‌ها', description: 'دفتر دارایی‌ها، استهلاک، واگذاری و تطبیق با حسابداری', featureCode: 'fa.reports' },
  ];
}

export const LANDING_PAGE_COPY = {
  badge: 'زیرساخت مالی یکپارچه',
  headingTop: 'حسابداری ابری',
  headingAccent: 'ساده و حرفه‌ای',
  description: 'ریکار به شما کمک می‌کند کسب‌وکارتان را بدون پیچیدگی مدیریت کنید؛ با حسابداری چندشرکتی، گردش کار یکپارچه و کنترل دسترسی اعضای تیم.',
  primaryAction: 'شروع رایگان',
  secondaryAction: 'مشاهده ویژگی‌ها',
  trialNote: 'بدون نیاز به کارت بانکی · ۱۵ روز رایگان',
  featuresTitle: 'هر آنچه برای کار مالی نیاز دارید',
  featuresDescription: 'از ثبت عملیات تا کنترل دسترسی و گزارش‌گیری، در یک محیط هماهنگ',
  pricingTitle: 'قیمت‌گذاری شفاف',
  pricingDescription: 'پلن‌ها، ماژول‌ها و امکانات هر انتخاب را کنار هم بررسی کنید',
  pricingNote: 'قیمت‌ها به تومان نمایش داده شده‌اند.',
  ctaTitle: 'همین حالا شروع کنید',
  ctaDescription: 'بدون نیاز به نصب؛ حساب خود را بسازید و راه‌اندازی را از مرورگر آغاز کنید.',
  ctaAction: 'ساخت حساب رایگان',
} as const;

export const LANDING_FAQ_ITEMS = [
  {
    question: 'آیا برای شروع نیاز به کارت بانکی دارم؟',
    answer: 'خیر. می‌توانید حساب خود را بدون وارد کردن کارت بانکی بسازید و محیط محصول را بررسی کنید.',
  },
  {
    question: 'آیا می‌توانم چند شرکت تعریف کنم؟',
    answer: 'بله. هر شرکت تنظیمات و اعضای خودش را دارد و می‌توانید آن‌ها را از یک حساب مدیریت کنید.',
  },
  {
    question: 'آیا اطلاعات بین ماژول‌ها به هم مرتبط می‌ماند؟',
    answer: 'بله. فروش، خرید، انبار و خزانه‌داری در کنار حسابداری طراحی شده‌اند تا اثر عملیات قابل پیگیری بماند.',
  },
  {
    question: 'آیا می‌توانم دسترسی اعضای تیم را کنترل کنم؟',
    answer: 'بله. می‌توانید اعضا را اضافه کنید و دسترسی هر فرد را بر اساس نقش او مدیریت کنید.',
  },
] as const;

export const LANDING_FEATURES = [
  {
    icon: Building2,
    title: 'چندشرکتی',
    description: 'چند شرکت را با تنظیمات و اعضای جداگانه در یک حساب مدیریت کنید.',
  },
  {
    icon: Shield,
    title: 'کنترل دسترسی',
    description: 'تایید شماره موبایل و نقش‌های کاربری، دسترسی اعضای تیم را روشن و قابل مدیریت نگه می‌دارند.',
  },
  {
    icon: Zap,
    title: 'دسترسی تحت وب',
    description: 'بدون نصب نرم‌افزار، با دسترسی به اینترنت و از طریق مرورگر.',
  },
  {
    icon: BarChart3,
    title: 'گزارش‌های جامع',
    description: 'تراز، سود و زیان و گردش حساب را در کنار گزارش‌های عملیات مالی بررسی کنید.',
  },
  {
    icon: Users,
    title: 'مدیریت تیم',
    description: 'دعوت همکاران، تعریف نقش‌های سفارشی و کنترل دقیق دسترسی‌ها.',
  },
] as const;

export const LANDING_PRICING_PLANS = [
  {
    name: 'حسابداری',
    price: '۱۵۰,۰۰۰',
    period: 'ماهانه',
    description: 'حسابداری محض با قابلیت ثبت اسناد و گزارش‌های مربوطه',
    features: [
      'تا ۳ کاربر',
      'سرفصل‌ها و اسناد حسابداری',
      'داشبورد و گزارش‌های مالی',
      'مدیریت دوره مالی',
      '۱۵ روز رایگان',
    ],
    highlighted: false,
  },
  {
    name: 'انبارداری',
    price: '۱۰۰,۰۰۰',
    period: 'ماهانه',
    description: 'انبارداری، ثبت کالا، کنترل موجودی و گزارش‌های مربوطه',
    features: [
      'تا ۳ کاربر',
      'تعریف کالا و انبار',
      'اسناد و کنترل موجودی',
      'گزارش‌های انبار',
    ],
    highlighted: false,
  },
  {
    name: 'خرید و فروش',
    price: '۴۰۰,۰۰۰',
    period: 'ماهانه',
    description: 'مناسب کسب‌وکارهای بازرگانی کوچک با امکانات حسابداری و انبار',
    features: [
      'تا ۵ کاربر',
      'حسابداری و انبار',
      'فاکتورهای فروش',
      'مشتریان، نمایندگان و پرداخت‌ها',
    ],
    highlighted: false,
  },
  {
    name: 'حرفه‌ای',
    price: '۴۹۸,۰۰۰',
    period: 'ماهانه',
    description: 'همه چیز + ویزیتور موبایل، ردیابی GPS و امکانات پیشرفته',
    features: [
      'تا ۱۵ کاربر + ۱۰ ویزیتور',
      'تا ۵٬۰۰۰ فاکتور در ماه',
      'دارایی ثابت، حقوق و دستمزد و تولید',
      'خزانه‌داری، خرید و فروش',
      'پورتال ویزیتور و حالت آفلاین',
    ],
    highlighted: true,
  },
  {
    name: 'سازمانی',
    price: '۹۹۸,۰۰۰',
    period: 'ماهانه',
    description: 'بدون محدودیت، مناسب شرکت‌های بزرگ با پشتیبانی اختصاصی',
    features: [
      'کاربر و ویزیتور نامحدود',
      'فاکتور و محصول نامحدود',
      'همه‌ی ماژول‌ها فعال',
      'پشتیبانی اختصاصی + SLA',
      'گزارش‌های پیشرفته',
    ],
    highlighted: false,
  },
] as const;

export const MARKETING_NAV_ITEMS = [
  { href: '/about-us', label: 'درباره ما' },
  { href: '/contact-us', label: 'تماس با ما' },
] as const;

/** نام سازنده‌ی ریکار — در صفحه‌ی «درباره ما» و فوتر استفاده می‌شود */
export const COMPANY_NAME_EN = 'Double Intelligence';
export const COMPANY_NAME_FA = 'گروه نرم‌افزاری Double Intelligence';

/**
 * اطلاعات هویتی و حقوقی. هر فیلد خالی در صفحه نمایش داده نمی‌شود — پس فقط
 * اطلاعات واقعی و قابل‌استناد اینجا وارد شود (نه عدد یا تاریخ تقریبی).
 */
export const COMPANY_IDENTITY = {
  foundedYear: '',          // مثلاً '۱۴۰۲'
  registrationNumber: '',   // شماره ثبت شرکت
  nationalId: '',           // شناسه ملی
  address: '',
  phone: '',
  email: '',
  supportHours: '',         // مثلاً 'شنبه تا چهارشنبه، ۹ تا ۱۷'
} as const;

export const ABOUT_PAGE_COPY = {
  metadataTitle: 'درباره ما',
  eyebrow: 'درباره ما',
  title: 'ریکار، محصول گروه نرم‌افزاری Double Intelligence',
  description:
    'ما گروهی نرم‌افزاری هستیم که ریکار را طراحی، توسعه و پشتیبانی می‌کنیم: یک نرم‌افزار مالی ابری برای کسب‌وکارهای ایرانی که حسابداری، فروش، خرید، انبار، خزانه‌داری و پشتیبانی را در یک سامانه‌ی یکپارچه کنار هم می‌گذارد.',

  storyEyebrow: 'ما که هستیم',
  storyTitle: 'Double Intelligence؛ تیمی که نرم‌افزار مالی را جدی می‌گیرد',
  story: [
    'گروه نرم‌افزاری Double Intelligence ریکار را با یک باور ساخته است: نرم‌افزار مالی باید کمک‌کار باشد، نه پیچیده و وقت‌گیر. حسابداری ستون تصمیم‌گیری هر کسب‌وکار است و ابزارش باید دقیق، قابل اتکا و قابل فهم باشد.',
    'نام ما از همین نگاه می‌آید: هوشمندی دوگانه — دقتِ استانداردهای حسابداری در کنار سادگیِ تجربه‌ی کاربری. ریکار را طوری می‌سازیم که هم حسابدار حرفه‌ای به اعداد آن اعتماد کند و هم مدیری که حسابدار نیست، تصویر روشنی از وضعیت کسب‌وکارش بگیرد.',
  ],

  modelTitle: 'ریکار چطور کار می‌کند',
  model: [
    { title: 'ابری و بدون نصب', description: 'روی مرورگر، از هر دستگاه و هر جا. به‌روزرسانی‌ها بدون دخالت شما انجام می‌شود.' },
    { title: 'ماژولار', description: 'هر ماژول را که لازم دارید فعال می‌کنید و بابت امکاناتی که استفاده نمی‌کنید هزینه نمی‌دهید.' },
    { title: 'چندشرکتی', description: 'چند شرکت را با یک حساب کاربری و داده‌های کاملاً جدا از هم مدیریت کنید.' },
    { title: 'مطابق استانداردهای ایران', description: 'تقویم شمسی، ساختار سرفصل‌های حسابداری ایران و ارتباط با سامانه‌ی مؤدیان.' },
  ],

  visionTitle: 'چشم‌انداز ما',
  vision:
    'می‌خواهیم ریکار ابزار روزمره‌ی هر کسب‌وکار ایرانی باشد که به گزارش مالی درست و به‌موقع نیاز دارد؛ از یک فروشگاه کوچک تا شرکتی با چند شعبه و چند واحد.',
  missionTitle: 'مأموریت ما',
  mission:
    'ساده‌کردن کار مالی روزانه، بدون کوتاه‌آمدن از دقت حسابداری؛ تا تیم مالی به‌جای دنبال‌کردن پراکندگی‌ها، روی تحلیل و تصمیم تمرکز کند.',

  principlesTitle: 'ارزش‌هایی که به آن پایبندیم',
  principles: [
    { title: 'امانت‌داری از داده', description: 'داده‌ی هر شرکت جدا نگه داشته می‌شود و فقط کسانی که شما دسترسی داده‌اید آن را می‌بینند.' },
    { title: 'شفافیت و ردپذیری', description: 'هر عملیات مهم ثبت می‌شود تا بدانید چه کسی، چه زمانی، چه تغییری داده است.' },
    { title: 'دقت حسابداری', description: 'سند تراز، شماره‌گذاری بدون فاصله و چرخه‌ی پیش‌نویس تا قطعی، مثل یک دفتر حسابداری واقعی.' },
    { title: 'سادگی در کار روزانه', description: 'هر صفحه باید مسیر تصمیم بعدی را روشن کند؛ بدون شلوغی و اصطلاحات اضافه.' },
    { title: 'بهبود پیوسته', description: 'ریکار با بازخورد کاربرانش رشد می‌کند و امکانات جدید بدون هزینه‌ی نصب به دست شما می‌رسد.' },
  ],

  philosophy: 'نرم‌افزار مالی باید کمک‌کار باشد، نه پیچیده و وقت‌گیر.',

  identityTitle: 'اطلاعات گروه',
  closingTitle: 'ریکار را از نزدیک ببینید',
  closingDescription: 'حساب رایگان بسازید و ماژول‌ها را روی داده‌های واقعی کسب‌وکار خودتان امتحان کنید.',
} as const;

export const CONTACT_PAGE_COPY = {
  metadataTitle: 'تماس با ما',
  eyebrow: 'همراه شما هستیم',
  title: 'برای شروع، بررسی نیازها یا پیگیری همکاری پیام بفرستید',
  description: 'اگر درباره راه‌اندازی ریکار، امکانات مالی، دسترسی کاربران یا مسیر مهاجرت سؤال دارید، پیام شما می‌تواند شروع یک گفت‌وگوی دقیق باشد.',
  contactMethods: [
    {
      title: 'درخواست راهنمایی',
      description: 'برای انتخاب مسیر مناسب راه‌اندازی و شناخت ماژول‌های موردنیاز.',
    },
    {
      title: 'پشتیبانی کاربران',
      description: 'برای پیگیری خطا، ابهام در جریان کاری یا سؤال درباره تنظیمات.',
    },
    {
      title: 'همکاری سازمانی',
      description: 'برای بررسی نیازهای چندشرکتی، نقش‌های سفارشی و گزارش‌های مدیریتی.',
    },
  ],
  formTitle: 'پیام خود را بنویسید',
  fields: {
    name: 'نام و نام خانوادگی',
    company: 'نام شرکت',
    phone: 'شماره تماس',
    message: 'متن پیام',
  },
  submit: 'ارسال پیام',
  note: 'این فرم برای هماهنگی اولیه است و اطلاعات شما برای پاسخ‌گویی به همان درخواست استفاده می‌شود.',
} as const;

export function getTicketingHubSections(tenantId: string): HubSection[] {
  return [
    {
      href: `/tenants/${tenantId}/ticketing/tickets`,
      icon: Inbox,
      title: 'تیکت‌ها',
      description: 'همه‌ی تیکت‌ها با فیلتر وضعیت، اولویت و SLA',
      featureCode: 'tkt.tickets',
    },
    {
      href: `/tenants/${tenantId}/ticketing/tickets/new`,
      icon: PlusCircle,
      title: 'تیکت جدید',
      description: 'درخواست، شکایت، پیام به همکار یا پشتیبانی ریکار',
      featureCode: 'tkt.tickets',
    },
    {
      href: `/tenants/${tenantId}/ticketing/reports`,
      icon: BarChart3,
      title: 'گزارش عملکرد',
      description: 'زمان پاسخ، رعایت SLA و عملکرد کارشناسان',
      featureCode: 'tkt.reports',
    },
    {
      href: `/tenants/${tenantId}/ticketing/settings`,
      icon: Settings2,
      title: 'تنظیمات',
      description: 'واحدها، دسته‌بندی‌ها و سیاست‌های SLA',
      featureCode: 'tkt.settings',
    },
  ];
}

/**
 * ماژول «سامانه مالیاتی» — محل همه‌ی امکانات مالیاتی؛ امروز سامانه مودیان، تنظیمات آن و گزارش دفاتر تجاری.
 * بخش‌های آینده (قالب دفاتر، دفاتر قانونی، …) فقط با افزودن ردیف به همین فهرست اضافه می‌شوند.
 */
export function getTaxHubSections(tenantId: string): HubSection[] {
  return [
    { href: `/tenants/${tenantId}/tax/moadian`, icon: Send, title: 'سامانه مودیان مالیاتی', description: 'جمع‌آوری، کنترل، انتخاب، ارسال و پیگیری صورتحساب‌ها', featureCode: 'tax.moadian', perm: 'moadian:submit:read' },
    { href: `/tenants/${tenantId}/tax/commercial-books`, icon: BookOpen, title: 'گزارش دفاتر تجاری', description: 'دفتر روزنامه در بازه‌ی تاریخ با خروجی Excel قالب اداره‌ی مالیات', featureCode: 'tax.commercial_books', perm: 'tax:books:read' },
    { href: `/tenants/${tenantId}/tax/moadian/settings`, icon: Settings, title: 'تنظیمات سامانه مودیان', description: 'شناسه‌ی حافظه‌ی مالیاتی، کد اقتصادی و کلید اتصال', featureCode: 'tax.settings', perm: 'moadian:config:read' },
  ];
}
