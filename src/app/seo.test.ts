import { describe, expect, it } from 'vitest';
import robots from './robots';
import sitemap from './sitemap';
import { PRIVATE_ROBOTS, SITE_URL } from '@/lib/seo';
import { marketingPages } from '@/lib/marketing-pages';

describe('SEO discovery contract', () => {
  it('publishes a crawlable robots file with the canonical sitemap', () => {
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: `${SITE_URL}/sitemap.xml`,
    });
  });

  it('lists only canonical public marketing pages in the sitemap', () => {
    expect(sitemap().map((entry) => entry.url)).toEqual([
      `${SITE_URL}/`,
      `${SITE_URL}/about-us`,
      `${SITE_URL}/contact-us`,
      `${SITE_URL}/terms`,
      `${SITE_URL}/pricing`,
      ...Object.values(marketingPages).map((page) => `${SITE_URL}${page.path}`),
    ]);
    expect(sitemap().every((entry) => !('priority' in entry) && !('changeFrequency' in entry) && !('lastModified' in entry))).toBe(true);
  });

  it('keeps private application surfaces out of search results', () => {
    expect(PRIVATE_ROBOTS).toMatchObject({
      index: false,
      follow: false,
      googleBot: { index: false, follow: false },
    });
  });
});
