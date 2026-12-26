import Link from 'next/link';
import type { MarketingPage } from '@/lib/marketing-pages';
import { pageByPath } from '@/lib/marketing-pages';
import { safeJsonLd, softwareApplicationJsonLd } from '@/lib/seo';
import styles from './MarketingDetailPage.module.css';

export function MarketingDetailPage({ page }: { page: MarketingPage }) {
  return (
    <article className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(softwareApplicationJsonLd) }} />
      <div className={styles.shell}>
        <nav aria-label="مسیر صفحه" className={styles.breadcrumb}>
          <Link href="/">صفحه اصلی</Link><span aria-hidden="true">/</span><span>{page.label}</span>
        </nav>
        <header className={styles.hero}>
          <p className={styles.eyebrow}>{page.label} در ریکار</p>
          <h1>{page.heading}</h1>
          <p>{page.intro}</p>
          <div className={styles.actions}>
            <Link href="/register" className={styles.primary}>ثبت‌نام در ریکار</Link>
            <Link href="/pricing" className={styles.secondary}>دیدن تعرفه‌ها</Link>
          </div>
        </header>
        <section className={styles.section} aria-labelledby="capabilities-title">
          <h2 id="capabilities-title">در این بخش چه کارهایی می‌توانید انجام دهید؟</h2>
          <div className={styles.cards}>
            {page.points.map((point) => <div className={styles.card} key={point.title}><h3>{point.title}</h3><p>{point.text}</p></div>)}
          </div>
        </section>
        <section className={styles.section} aria-labelledby="faq-title">
          <h2 id="faq-title">پرسش‌های کوتاه</h2>
          <dl className={styles.faq}>
            {page.faq.map((item) => <div key={item.question}><dt>{item.question}</dt><dd>{item.answer}</dd></div>)}
          </dl>
        </section>
        <nav className={styles.section} aria-label="صفحه‌های مرتبط">
          <h2>صفحه‌های مرتبط</h2>
          <div className={styles.related}>
            {page.related.map((path) => <Link href={path} key={path}>{pageByPath[path]?.label ?? (path === '/pricing' ? 'تعرفه‌ها' : 'تماس با ما')}</Link>)}
          </div>
        </nav>
      </div>
    </article>
  );
}
