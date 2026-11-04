export const SITE_URL = 'https://rekar.ir';
export const SITE_NAME = 'ریکار';

export const DEFAULT_DESCRIPTION =
  'نرم‌افزار حسابداری ابری ریکار برای کسب‌وکارهای ایرانی؛ حسابداری، فروش، خرید، انبار، خزانه‌داری و گزارش‌های مالی در یک سامانه امن.';

export const PRIVATE_ROBOTS = {
  index: false,
  follow: false,
  nocache: true,
  googleBot: {
    index: false,
    follow: false,
    noimageindex: true,
  },
} as const;

export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  alternateName: 'Rekar',
  url: SITE_URL,
  logo: `${SITE_URL}/brand/logo-mark-512.png`,
} as const;

export const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: SITE_URL,
  name: SITE_NAME,
  inLanguage: 'fa-IR',
  publisher: { '@id': `${SITE_URL}/#organization` },
} as const;

export const softwareApplicationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': `${SITE_URL}/#software`,
  name: 'نرم‌افزار حسابداری ابری ریکار',
  alternateName: SITE_NAME,
  url: SITE_URL,
  applicationCategory: 'BusinessApplication',
  applicationSubCategory: 'AccountingApplication',
  operatingSystem: 'Web',
  inLanguage: 'fa-IR',
  description: DEFAULT_DESCRIPTION,
  publisher: { '@id': `${SITE_URL}/#organization` },
} as const;
