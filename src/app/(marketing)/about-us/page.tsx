import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, Building2, Cloud, Eye, FileCheck2, Fingerprint, Globe, Layers3, ShieldCheck, Sparkles, Target, TrendingUp } from 'lucide-react';
import { ABOUT_PAGE_COPY, COMPANY_IDENTITY, COMPANY_NAME_EN } from '@/constants/app';
import styles from '@/components/marketing/PublicExperience.module.css';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: ABOUT_PAGE_COPY.metadataTitle,
  description: ABOUT_PAGE_COPY.description,
  alternates: { canonical: '/about-us' },
  openGraph: {
    type: 'website', locale: 'fa_IR',
    url: `${SITE_URL}/about-us`,
    title: 'درباره ریکار',
    description: ABOUT_PAGE_COPY.description,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ریکار' }],
  },
};

const MODEL_ICONS = [Cloud, Layers3, Building2, Globe] as const;
const VALUE_ICONS = [ShieldCheck, Fingerprint, FileCheck2, Sparkles, TrendingUp] as const;

const IDENTITY_ROWS = [
  { label: 'سال تأسیس', value: COMPANY_IDENTITY.foundedYear },
  { label: 'شماره ثبت', value: COMPANY_IDENTITY.registrationNumber },
  { label: 'شناسه ملی', value: COMPANY_IDENTITY.nationalId },
  { label: 'نشانی', value: COMPANY_IDENTITY.address },
  { label: 'تلفن', value: COMPANY_IDENTITY.phone, ltr: true },
  { label: 'ایمیل', value: COMPANY_IDENTITY.email, ltr: true },
  { label: 'ساعات پاسخ‌گویی', value: COMPANY_IDENTITY.supportHours },
].filter((row) => row.value);

export default function AboutUsPage() {
  return (
    <div className={styles.experience}>
      <section className={styles.aboutHero}>
        <div className={styles.shell}>
          <h1>دقتِ حسابداری، در کنار سادگیِ کار روزانه.</h1>
          <div className={styles.aboutIdentity}>
            <p>{ABOUT_PAGE_COPY.description}</p>
            <div className={styles.companySignature}>
              <span>ریکار، محصول گروه نرم‌افزاری</span>
              <strong><bdi dir="ltr">{COMPANY_NAME_EN}</bdi></strong>
            </div>
          </div>
        </div>
      </section>

      <section className={`${styles.shell} ${styles.story}`}>
        <h2 className={styles.sectionTitle}>تیمی که نرم‌افزار مالی را جدی می‌گیرد</h2>
        <div className={styles.storyText}>
          {ABOUT_PAGE_COPY.story.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <figure className={styles.philosophy}>
            <blockquote>{ABOUT_PAGE_COPY.philosophy}</blockquote>
            <figcaption>گروه نرم‌افزاری <bdi dir="ltr">{COMPANY_NAME_EN}</bdi></figcaption>
          </figure>
        </div>
      </section>

      <section className={styles.model}>
        <div className={styles.shell}>
          <h2 className={styles.sectionTitle}>{ABOUT_PAGE_COPY.modelTitle}</h2>
          <div className={styles.modelItems}>
            {ABOUT_PAGE_COPY.model.map((item, index) => {
              const Icon = MODEL_ICONS[index] ?? Cloud;
              return (
                <article className={styles.modelItem} key={item.title}>
                  <Icon size={23} aria-hidden="true" />
                  <h3>{item.title}</h3><p>{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className={`${styles.shell} ${styles.purpose}`}>
        <article>
          <Eye size={23} aria-hidden="true" />
          <h2>{ABOUT_PAGE_COPY.visionTitle}</h2><p>{ABOUT_PAGE_COPY.vision}</p>
        </article>
        <article>
          <Target size={23} aria-hidden="true" />
          <h2>{ABOUT_PAGE_COPY.missionTitle}</h2><p>{ABOUT_PAGE_COPY.mission}</p>
        </article>
      </section>

      <section className={styles.principles}>
        <div className={`${styles.shell} ${styles.principlesInner}`}>
          <h2 className={styles.sectionTitle}>{ABOUT_PAGE_COPY.principlesTitle}</h2>
          <div>
            {ABOUT_PAGE_COPY.principles.map((item, index) => {
              const Icon = VALUE_ICONS[index] ?? ShieldCheck;
              return (
                <article key={item.title} className={styles.principleRow}>
                  <Icon size={19} aria-hidden="true" />
                  <div><h3>{item.title}</h3><p>{item.description}</p></div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {IDENTITY_ROWS.length > 0 && (
        <section className={`${styles.shell} ${styles.features}`}>
          <h2 className={styles.sectionTitle}>{ABOUT_PAGE_COPY.identityTitle}</h2>
          <dl className={styles.identityList}>
            <div className={styles.identityRow}><dt>نام</dt><dd>گروه نرم‌افزاری <bdi dir="ltr">{COMPANY_NAME_EN}</bdi></dd></div>
            {IDENTITY_ROWS.map((row) => (
              <div className={styles.identityRow} key={row.label}>
                <dt>{row.label}</dt><dd dir={'ltr' in row && row.ltr ? 'ltr' : undefined}>{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className={styles.closing}>
        <div className={`${styles.shell} ${styles.closingInner}`}>
          <div><h2>{ABOUT_PAGE_COPY.closingTitle}</h2><p>{ABOUT_PAGE_COPY.closingDescription}</p></div>
          <div className={styles.actions}>
            <Link href="/register" className={styles.primaryLink}>شروع رایگان<ArrowLeft size={17} aria-hidden="true" /></Link>
            <Link href="/contact-us" className={styles.secondaryLink}>تماس با ما</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
