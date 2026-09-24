import { toFa } from '@/lib/utils';

/** سقف عکس کالا — هم‌خوان با سرور (inventory/delivery/http/gallery_handler.go) */
export const MAX_PRODUCT_IMAGE_BYTES = 100 * 1024;
export const MAX_PRODUCT_IMAGES = 4;

/** پیام خطای حجم بیش از حد؛ null یعنی حجم مجاز است */
export function productImageSizeError(file: File): string | null {
  if (file.size <= MAX_PRODUCT_IMAGE_BYTES) return null;
  return `حجم هر عکس حداکثر ۱۰۰ کیلوبایت است؛ «${file.name}» ${toFa(Math.ceil(file.size / 1024))} کیلوبایت است.`;
}
