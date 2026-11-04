import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/about-us`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/contact-us`, changeFrequency: 'monthly', priority: 0.6 },
  ];
}
