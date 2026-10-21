'use client';

import {
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  BadgeDollarSign,
  Blocks,
  BookOpen,
  Building,
  Check,
  Factory,
  FileText,
  Globe,
  Package,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Users,
  Wallet,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';
import type { PublicCatalogModule } from '@/features/marketing/publicCatalog';
import styles from './PublicExperience.module.css';
import { toPersianDigits } from '@/lib/utils/jalali';

type ModuleShowcaseItem = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  capabilities: readonly string[];
  price?: string;
};

type WorkspaceConfig = {
  title: string;
  action: string;
  columns: readonly string[];
};

const MODULE_ICONS: Record<string, LucideIcon> = {
  ACC: BookOpen,
  INV: Package,
  SAL: Receipt,
  PURCHASES: ShoppingBag,
  TREASURY: Wallet,
  PRD: Factory,
  PAY: BadgeDollarSign,
  FA: Building,
  STOREFRONT: Globe,
  VISITOR_PORTAL: Users,
};

const WORKSPACES: Record<string, WorkspaceConfig> = {
  ACC: {
    title: 'فهرست اسناد حسابداری',
    action: 'ثبت سند',
    columns: ['شماره سند', 'تاریخ', 'شرح', 'بدهکار', 'بستانکار', 'وضعیت'],
  },
  INV: {
    title: 'کاردکس و گردش کالا',
    action: 'سند انبار',
    columns: ['کالا', 'انبار', 'ورودی', 'خروجی', 'مانده'],
  },
  SAL: {
    title: 'فاکتورهای فروش',
    action: 'فاکتور فروش',
    columns: ['شماره', 'مشتری', 'تاریخ', 'مبلغ', 'وضعیت'],
  },
  PURCHASES: {
    title: 'فاکتورهای خرید',
    action: 'فاکتور خرید',
    columns: ['شماره', 'فروشنده', 'تاریخ', 'مبلغ', 'وضعیت'],
  },
  TREASURY: {
    title: 'گردش حساب‌های خزانه',
    action: 'ثبت دریافت',
    columns: ['حساب', 'نوع', 'شرح', 'دریافت', 'پرداخت'],
  },
  PRD: {
    title: 'سفارش‌های تولید',
    action: 'سفارش تولید',
    columns: ['شماره سفارش', 'محصول', 'برنامه', 'وضعیت'],
  },
  PAY: {
    title: 'دوره‌های حقوق و دستمزد',
    action: 'دوره جدید',
    columns: ['دوره', 'کارکنان', 'وضعیت', 'عملیات'],
  },
  FA: {
    title: 'فهرست دارایی‌ها',
    action: 'دارایی جدید',
    columns: ['کد اموال', 'عنوان', 'گروه', 'وضعیت'],
  },
  STOREFRONT: {
    title: 'کالاهای ویترین فروش',
    action: 'مدیریت ویترین',
    columns: ['کالا', 'موجودی', 'قیمت', 'وضعیت'],
  },
  VISITOR_PORTAL: {
    title: 'برنامه ویزیت مشتریان',
    action: 'ویزیت جدید',
    columns: ['مشتری', 'آخرین بازدید', 'سند', 'وضعیت'],
  },
};

const FALLBACK_MODULES: readonly ModuleShowcaseItem[] = [
  {
    id: 'ACC',
    title: 'حسابداری',
    description: 'سرفصل‌ها، اسناد و گزارش‌های مالی را در یک جریان منظم مدیریت کنید.',
    icon: BookOpen,
    capabilities: ['سرفصل‌ها', 'اسناد حسابداری', 'گزارش‌های مالی', 'دوره مالی'],
  },
  {
    id: 'INV',
    title: 'انبارداری',
    description: 'موجودی کالا، گردش انبار و کاردکس را با دید دقیق‌تری دنبال کنید.',
    icon: Package,
    capabilities: ['کالاها', 'انبارها', 'اسناد انبار', 'کاردکس'],
  },
  {
    id: 'SAL',
    title: 'فروش',
    description: 'از مشتری و پیش‌فاکتور تا فاکتور و دریافت را در یک مسیر پیگیری کنید.',
    icon: Receipt,
    capabilities: ['مشتریان', 'پیش‌فاکتور', 'فاکتور فروش', 'گزارش فروش'],
  },
  {
    id: 'PURCHASES',
    title: 'خرید',
    description: 'فروشندگان، فاکتورهای خرید، رسید انبار و پرداخت‌ها را هماهنگ نگه دارید.',
    icon: ShoppingBag,
    capabilities: ['فروشندگان', 'فاکتور خرید', 'رسید انبار', 'گزارش خرید'],
  },
  {
    id: 'TREASURY',
    title: 'خزانه‌داری',
    description: 'صندوق، حساب‌های بانکی، چک‌ها و انتقال‌ها را کنار جریان مالی ببینید.',
    icon: WalletCards,
    capabilities: ['صندوق‌ها', 'حساب‌های بانکی', 'چک‌ها', 'دریافت و پرداخت'],
  },
] as const;

function rialToTomanDigits(priceIrr: number): string {
  return toPersianDigits(new Intl.NumberFormat('fa-IR').format(Math.floor(priceIrr / 10)));
}

function mapCatalogModules(modules: PublicCatalogModule[]): ModuleShowcaseItem[] {
  return modules.map((module) => ({
    id: module.code,
    title: module.name,
    description: module.description,
    icon: MODULE_ICONS[module.code] ?? Blocks,
    capabilities: module.features
      .map((feature) => feature.name.trim())
      .filter(
        (featureName, index, featureNames) =>
          featureName.length > 0 && featureNames.indexOf(featureName) === index
      ),
    price:
      module.final_price > 0
        ? `${rialToTomanDigits(module.final_price)} تومان در ماه`
        : 'رایگان',
  }));
}

export function LandingModuleShowcase({ modules }: { modules?: PublicCatalogModule[] }) {
  const items = useMemo<readonly ModuleShowcaseItem[]>(() => {
    const catalogItems = mapCatalogModules(
      (modules ?? [])
        .filter((module) => module.is_active)
        .sort((a, b) => a.sort_order - b.sort_order)
    );
    return catalogItems.length > 0 ? catalogItems : FALLBACK_MODULES;
  }, [modules]);

  const itemSetKey = items.map((module) => module.id).join('|');
  return <ModuleShowcaseContent key={itemSetKey} items={items} />;
}

function ModuleShowcaseContent({ items }: { items: readonly ModuleShowcaseItem[] }) {
  const [activeId, setActiveId] = useState(items[0].id);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeModule = items.find((module) => module.id === activeId) ?? items[0];
  const activeIndex = items.findIndex((module) => module.id === activeModule.id);

  const selectAt = (index: number) => {
    const normalized = (index + items.length) % items.length;
    setActiveId(items[normalized].id);
    tabRefs.current[normalized]?.focus({ preventScroll: true });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
      event.preventDefault();
      selectAt(activeIndex + 1);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
      event.preventDefault();
      selectAt(activeIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectAt(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectAt(items.length - 1);
    }
  };

  return (
    <section id="modules" className={styles.modules}>
      <div className={styles.shell}>
        <div className={styles.sectionIntro}>
          <h2 className={styles.sectionTitle}>ماژول‌های هماهنگ، برای یک جریان مالی واحد.</h2>
          <p>از ابزار موردنیازتان شروع کنید. محیط کار و امکانات هر ماژول را اینجا بررسی کنید.</p>
        </div>
        <div className={styles.moduleStage}>
          <div role="tablist" aria-label="ماژول‌های ریکار" className={styles.moduleTabs}>
            {items.map((module, index) => {
              const Icon = module.icon;
              const active = module.id === activeModule.id;
              return (
                <button
                  key={module.id}
                  ref={(node) => { tabRefs.current[index] = node; }}
                  type="button"
                  role="tab"
                  id={`landing-module-tab-${module.id}`}
                  aria-selected={active}
                  aria-controls="landing-module-panel"
                  tabIndex={active ? 0 : -1}
                  onClick={() => setActiveId(module.id)}
                  onKeyDown={handleKeyDown}
                  className={styles.moduleTab}
                >
                  <Icon size={17} aria-hidden="true" />{module.title}
                </button>
              );
            })}
          </div>
          <div
            id="landing-module-panel"
            role="tabpanel"
            tabIndex={0}
            aria-labelledby={`landing-module-tab-${activeModule.id}`}
            className={styles.modulePanel}
          >
            <div className={styles.moduleNarrative}>
              <h3>{activeModule.title}</h3>
              <p>{activeModule.description}</p>
              {activeModule.price && (
                <div className={styles.modulePrice}>
                  <span>قیمت فعلی کاتالوگ</span><strong>{activeModule.price}</strong>
                </div>
              )}
              {activeModule.capabilities.length > 0 ? (
                <ul className={styles.capabilityList} aria-label={`امکانات ${activeModule.title}`}>
                  {activeModule.capabilities.map((capability) => (
                    <li key={capability}><Check size={14} aria-hidden="true" /><span>{capability}</span></li>
                  ))}
                </ul>
              ) : (
                <p>جزئیات امکانات این ماژول در کاتالوگ عمومی درج نشده است.</p>
              )}
            </div>
            <ProductWorkspace module={activeModule} />
          </div>
        </div>
      </div>
    </section>
  );
}

function ProductWorkspace({ module }: { module: ModuleShowcaseItem }) {
  const config = WORKSPACES[module.id] ?? {
    title: `محیط کار ${module.title}`,
    action: 'عملیات جدید',
    columns: ['عنوان', 'شرح', 'وضعیت', 'عملیات'],
  };

  return (
    <figure className={styles.workspace}>
      <div className={styles.workspaceSurface}>
        <div className={styles.workspaceHeading}>
          <h4>{config.title}</h4>
        </div>
        <div className={styles.workspaceTools}>
          <span><Search size={14} aria-hidden="true" />جست‌وجو در فهرست</span>
          <span><SlidersHorizontal size={14} aria-hidden="true" />فیلترها</span>
        </div>
        <div className={styles.workspaceColumns}>
          {config.columns.map((column) => <span key={column}>{column}</span>)}
        </div>
        <div className={styles.workspaceEmpty}>
          <FileText size={26} aria-hidden="true" />
          <p>اطلاعات و اسناد {module.title} در این محیط ثبت و پیگیری می‌شوند.</p>
          <span className={styles.workspaceAction}>{config.action}<Plus size={14} aria-hidden="true" /></span>
        </div>
      </div>
      <figcaption className={styles.workspaceCaption}>
        نمای ساختار محیط {module.title}؛ اطلاعات هر شرکت پس از ورود به حساب، در فضای اختصاصی آن نمایش داده می‌شود.
      </figcaption>
    </figure>
  );
}
