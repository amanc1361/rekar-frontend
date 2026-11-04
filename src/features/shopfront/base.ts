import { headers } from 'next/headers';
import { SITE_URL } from '@/lib/seo';

/** پیشوند پیوندهای فروشگاه: روی دامنه‌ی فروشگاه ({زیردامنه}.rekar.shop) خالی، روی مسیر داخلی /shop/{زیردامنه} */
export async function shopBase(sub: string) {
  const host = (await headers()).get('host') ?? '';
  return /\.rekar\.shop(:\d+)?$/.test(host) ? '' : `/shop/${sub}`;
}

/** URL canonical فروشگاه؛ هم روی زیردامنه و هم روی مسیر داخلی ریکار. */
export async function shopCanonical(sub: string, path = ''): Promise<string> {
  const host = (await headers()).get('host')?.toLowerCase() ?? '';
  const cleanPath = path ? `/${path.replace(/^\/+/, '')}` : '';
  if (/^[a-z0-9-]+\.rekar\.shop(?::\d+)?$/.test(host)) {
    return `https://${host.replace(/:\d+$/, '')}${cleanPath || '/'}`;
  }
  return `${SITE_URL}/shop/${encodeURIComponent(sub)}${cleanPath}`;
}
