/**
 * Centralized image URL builder for the entire project.
 *
 * Single source of truth for resolving image URLs from the backend.
 * Replaces the old scattered `absolutizeUploads` / `buildImageUrl` /
 * `buildGalleryFromDefault` helpers (which are now removed).
 *
 * Backend contract:
 *   - `imageUrl` / `defaultImageUrl` may be absolute URLs or legacy
 *     relative upload paths.
 *   - Absolute URLs from S3/CDN/the site are kept as-is.
 *   - Relative backend paths are resolved against the configured S3 image
 *     host.
 *
 * This helper still supports legacy values (relative paths like
 * "uploads/123/1.webp" or just "abc.webp") to keep older data working.
 */

const IMAGE_HOST = (
  process.env.NEXT_PUBLIC_IMAGE_HOST ||
  process.env.NEXT_PUBLIC_FILE_HOST ||
  "https://nerrkhin-qzrpk.hs3.ir/image-nerkhin"
).replace(/\/+$/, "");

// پایهٔ API (همان پروکسی Next → بک‌اند Go). عکس‌ها از طریق /api/go/img سرو می‌شوند
// تا مستقل از public/private بودن باکت S3، همیشه same-origin و قابل‌نمایش باشند.
const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "/api/go").replace(
  /\/+$/,
  ""
);
const IMG_PROXY = `${API_BASE}/img`;

/** عکس را از مسیر پروکسی بک‌اند می‌سازد (ورودی می‌تواند URL کامل یا key باشد). */
function proxied(urlOrKey: string): string {
  return `${IMG_PROXY}?u=${encodeURIComponent(urlOrKey)}`;
}

/** آیا این رشته از قبل به پروکسی عکس اشاره می‌کند؟ (جلوگیری از دوبار پروکسی) */
function isAlreadyProxied(s: string): boolean {
  return s.startsWith(IMG_PROXY) || s.startsWith("/api/go/img") || /\/api\/go\/img\?/.test(s);
}

function withImageHost(pathname: string, search = ""): string {
  return `${IMAGE_HOST}/${pathname.replace(/^\/+/, "")}${search}`;
}

function isLocalPublicAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/images/") ||
    pathname.startsWith("/fonts/") ||
    pathname.startsWith("/_next/") ||
    /^\/[^/]+\.(svg|png|jpe?g|webp|gif|ico)$/i.test(pathname)
  );
}

// ──────────────────────────────────────────────────────────────────────
// Built-in placeholders (data URLs — no network/file dependency)
// ──────────────────────────────────────────────────────────────────────

const PLACEHOLDER_PRODUCT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'>
      <rect width='160' height='160' fill='#f3f4f6'/>
      <path d='M40 110 L65 80 L85 100 L105 70 L120 110 Z' fill='#d1d5db'/>
      <circle cx='105' cy='55' r='10' fill='#d1d5db'/>
    </svg>`
  );

const PLACEHOLDER_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='128' height='128' viewBox='0 0 128 128'>
      <rect width='128' height='128' fill='#e5e7eb'/>
      <circle cx='64' cy='48' r='24' fill='#9ca3af'/>
      <rect x='20' y='84' width='88' height='28' rx='14' fill='#9ca3af'/>
    </svg>`
  );

const PLACEHOLDER_SHOP =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='200' viewBox='0 0 400 200'>
      <rect width='400' height='200' fill='#e5e7eb'/>
      <rect x='150' y='80' width='100' height='80' fill='#9ca3af'/>
      <polygon points='140,80 200,40 260,80' fill='#6b7280'/>
    </svg>`
  );

export const PLACEHOLDERS = {
  product: PLACEHOLDER_PRODUCT,
  avatar: PLACEHOLDER_AVATAR,
  shop: PLACEHOLDER_SHOP,
  category: PLACEHOLDER_PRODUCT,
} as const;

export type PlaceholderKind = keyof typeof PLACEHOLDERS;

// ──────────────────────────────────────────────────────────────────────
// Core
// ──────────────────────────────────────────────────────────────────────

/**
 * Resolve an image source to a usable URL.
 *
 * - Full URLs (`https://`, `data:`, `blob:`) are returned as-is.
 * - Local public asset paths are returned as-is.
 * - Backend image paths, even with a leading `/`, are prefixed with the
 *   configured image host.
 * - Relative paths (legacy) are prefixed with the configured image host.
 *   Legacy `uploads/...` paths are also handled.
 * - Empty / nullish input returns `null`.
 */
export function imageUrl(src?: string | null): string | null {
  if (src == null) return null;
  if (typeof src !== "string") return null;
  const trimmed = src.trim();
  if (!trimmed) return null;

  // داده‌ای/بلاب → دست‌نخورده برمی‌گردد
  if (/^(data:|blob:)/i.test(trimmed)) return trimmed;

  // از قبل پروکسی‌شده → دست‌نخورده (جلوگیری از پروکسیِ دوباره)
  if (isAlreadyProxied(trimmed)) return trimmed;

  // فایل عمومی داخل public (آیکن‌ها، تصاویر استاتیک و…) → دست‌نخورده
  if (trimmed.startsWith("/") && isLocalPublicAsset(trimmed)) return trimmed;

  // URL کامل S3/CDN → از طریق پروکسی بک‌اند سرو می‌شود
  if (/^https?:\/\//i.test(trimmed)) return proxied(trimmed);

  // مسیر/کلید نسبی (داده‌های قدیمی مثل products/12/1.webp یا uploads/45.jpg)
  // → ابتدا به URL کامل هاست تصویر تبدیل، سپس پروکسی (بک‌اند key را استخراج می‌کند)
  return proxied(withImageHost(trimmed));
}

/**
 * Same as {@link imageUrl} but returns a placeholder when the input
 * resolves to nothing.
 */
export function imageUrlOr(
  src: string | null | undefined,
  placeholder: PlaceholderKind | string = "product"
): string {
  const resolved = imageUrl(src);
  if (resolved) return resolved;
  return placeholder in PLACEHOLDERS
    ? PLACEHOLDERS[placeholder as PlaceholderKind]
    : placeholder;
}

/**
 * Resolve an array of image URLs (for galleries).
 *
 * Accepts the new shape (array of full URLs from backend), nullish
 * values, and any string representation. Empty / invalid items are
 * filtered out.
 */
export function imageUrls(
  src: ReadonlyArray<string | null | undefined> | null | undefined
): string[] {
  if (!Array.isArray(src)) return [];
  const out: string[] = [];
  for (const v of src) {
    const u = imageUrl(v);
    if (u) out.push(u);
  }
  return out;
}

/**
 * Build a product gallery from whatever the backend gives us.
 *
 * Preferred input: `images` (array of full URLs).
 * Falls back to `defaultImageUrl` as a single-item gallery.
 * Returns `[]` if nothing usable is present.
 */
export function productGallery(input: {
  images?: ReadonlyArray<string | null | undefined> | null;
  defaultImageUrl?: string | null;
}): string[] {
  const list = imageUrls(input.images);
  if (list.length > 0) return list;
  const single = imageUrl(input.defaultImageUrl);
  return single ? [single] : [];
}
