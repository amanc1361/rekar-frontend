import Link from 'next/link';
import type { Metadata } from 'next';
import { fetchPublicCatalog } from '@/features/marketing/publicCatalog';
import { safeJsonLd, SITE_URL, softwareApplicationJsonLd } from '@/lib/seo';
import { pageByPath } from '@/lib/marketing-pages';
import styles from '@/components/marketing/MarketingDetailPage.module.css';

const title = 'تعرفه‌ها و انتخاب ماژول‌های ریکار';
const description = 'تعرفه‌های فعال ریکار را از کاتالوگ عمومی ببینید و ماژول‌های متناسب با کار حسابداری، فروش، انبار و خزانه‌داری را بررسی کنید.';

export const metadata: Metadata = {
  title, description, alternates: { canonical: '/pricing' },
  openGraph: {
    type: 'website', locale: 'fa_IR', url: `${SITE_URL}/pricing`, title, description,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ریکار، نرم‌افزار حسابداری ابری' }],
  },
};

const formatRial = (amount: number) => `${new Intl.NumberFormat('fa-IR').format(amount)} ریال`;

export default async function PricingPage() {
  const catalog = await fetchPublicCatalog();
  const plans = catalog.plans.filter((plan) => plan.is_active).sort((a, b) => a.display_order - b.display_order);
  const modules = catalog.pricing.filter((item) => !item.is_core && Number.isFinite(Number(item.monthly_price)) && Number(item.monthly_price) >= 0);
  return <article className={styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(softwareApplicationJsonLd) }} />
    <div className={styles.shell}>
      <nav aria-label="مسیر صفحه" className={styles.breadcrumb}><Link href="/">صفحه اصلی</Link><span aria-hidden="true">/</span><span>تعرفه‌ها</span></nav>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>تعرفه‌های ریکار</p>
        <h1>تعرفه‌ها و ماژول‌های ریکار</h1>
        <p>قیمت‌ها و ماژول‌های قابل خرید از کاتالوگ عمومی ریکار خوانده می‌شوند. امکانات و مبلغ نهایی را هنگام انتخاب و ثبت سفارش بررسی کنید.</p>
        <div className={styles.actions}><Link href="/register" className={styles.primary}>ثبت‌نام در ریکار</Link><Link href="/contact-us" className={styles.secondary}>پرسش درباره انتخاب ماژول</Link></div>
      </header>
      <section className={styles.section} aria-labelledby="plans-title">
        <h2 id="plans-title">طرح‌های فعال</h2>
        {plans.length ? <div className={styles.cards}>{plans.map((plan) => <div className={styles.card} key={plan.id}>
          <h3>{plan.name}</h3><p>{plan.description}</p>
          <p><strong>{formatRial(plan.final_price < plan.price_irr ? plan.final_price : plan.price_irr)}</strong> برای {new Intl.NumberFormat('fa-IR').format(plan.duration_days)} روز</p>
          <Link href="/register" className={styles.secondary}>شروع ثبت‌نام</Link>
        </div>)}</div> : <p>در حال حاضر اطلاعات طرح‌ها در کاتالوگ عمومی در دسترس نیست. برای اطلاع از تعرفه، از صفحه تماس با ما پیام بفرستید.</p>}
      </section>
      {modules.length > 0 && <section className={styles.section} aria-labelledby="modules-title">
        <h2 id="modules-title">قیمت پایه ماهانه ماژول‌ها</h2>
        <p>مبلغ نهایی به ماژول‌های پیش‌نیاز، دوره انتخابی، تخفیف و مالیات تنظیم‌شده هنگام خرید وابسته است.</p>
        <div className={styles.cards}>{modules.map((module) => <div className={styles.card} key={module.code}>
          <h3>{module.name}</h3><p>{module.description}</p><p>قیمت پایه ماهانه: <strong>{formatRial(Number(module.monthly_price))}</strong></p>
        </div>)}</div>
      </section>}
      <section className={styles.section} aria-labelledby="faq-title"><h2 id="faq-title">پرسش‌های کوتاه</h2><dl className={styles.faq}>
        <div><dt>آیا مبلغ نهایی همان قیمت پایه ماژول است؟</dt><dd>ممکن است متفاوت باشد. پیش‌نیازها، دوره، تخفیف و مالیات در زمان ثبت سفارش محاسبه می‌شوند.</dd></div>
        <div><dt>اگر تعرفه‌ای در صفحه نمایش داده نشود چه کنم؟</dt><dd>برای اطلاع از تعرفه فعلی از صفحه تماس با ما پیام بفرستید.</dd></div>
      </dl></section>
      <nav className={styles.section} aria-label="صفحه‌های مرتبط"><h2>امکانات مرتبط</h2><div className={styles.related}>
        {['/features/accounting', '/features/sales-invoice', '/features/inventory', '/features/treasury', '/features/moadian', '/solutions/retail'].map((path) => <Link href={path} key={path}>{pageByPath[path].label}</Link>)}
      </div></nav>
    </div>
  </article>;
}
