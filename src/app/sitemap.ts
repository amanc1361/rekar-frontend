import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import { marketingPages } from '@/lib/marketing-pages';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/` },
    { url: `${SITE_URL}/about-us` },
    { url: `${SITE_URL}/contact-us` },
    { url: `${SITE_URL}/terms` },
    { url: `${SITE_URL}/pricing` },
    ...Object.values(marketingPages).map((page) => ({ url: `${SITE_URL}${page.path}` })),
  ];
}
