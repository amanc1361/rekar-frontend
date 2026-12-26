import { Building2, Headphones, MessageSquare, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import { CONTACT_PAGE_COPY } from '@/constants/app';
import styles from '@/components/marketing/PublicExperience.module.css';
import { ContactForm } from './ContactForm';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: CONTACT_PAGE_COPY.metadataTitle,
  description: CONTACT_PAGE_COPY.description,
  alternates: { canonical: '/contact-us' },
  openGraph: {
    type: 'website', locale: 'fa_IR',
    url: `${SITE_URL}/contact-us`,
    title: 'تماس با ریکار',
    description: CONTACT_PAGE_COPY.description,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ریکار' }],
  },
};
const METHOD_ICONS = [MessageSquare, Headphones, Building2] as const;

export default function ContactUsPage() {
  return (
    <div className={`${styles.experience} ${styles.contactCanvas}`}>
      <div className={styles.shell}>
        <div className={styles.contactIntro}>
          <h1>تماس با ریکار</h1>
          <p>{CONTACT_PAGE_COPY.description}</p>
        </div>
        <div className={styles.contactGrid}>
          <section className={`${styles.contactForm} ${styles.formControls}`}>
            <h2>{CONTACT_PAGE_COPY.formTitle}</h2>
            <p>برای شروع، بررسی نیازها یا پیگیری همکاری، موضوع و جزئیات درخواستتان را بنویسید.</p>
            <ContactForm />
          </section>
          <aside className={styles.contactAside}>
            <h2>شروع یک گفت‌وگوی دقیق</h2>
            <p>برای راهنمایی، پشتیبانی یا بررسی همکاری می‌توانید از همین فرم استفاده کنید.</p>
            {CONTACT_PAGE_COPY.contactMethods.map((method, index) => {
              const Icon = METHOD_ICONS[index] ?? MessageSquare;
              return (
                <article key={method.title} className={styles.contactMethod}>
                  <h3><Icon size={20} aria-hidden="true" />{method.title}</h3>
                  <p>{method.description}</p>
                </article>
              );
            })}
            <div className={styles.privacyNote}><ShieldCheck size={18} aria-hidden="true" /><p>{CONTACT_PAGE_COPY.note}</p></div>
          </aside>
        </div>
      </div>
    </div>
  );
}
