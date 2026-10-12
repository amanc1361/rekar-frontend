import { headers } from 'next/headers';

/** پیشوند پیوندهای فروشگاه: روی دامنه‌ی فروشگاه ({زیردامنه}.rekar.shop) خالی، روی مسیر داخلی /shop/{زیردامنه} */
export async function shopBase(sub: string) {
  const host = (await headers()).get('host') ?? '';
  return /\.rekar\.shop(:\d+)?$/.test(host) ? '' : `/shop/${sub}`;
}
