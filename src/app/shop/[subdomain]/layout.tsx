import Link from "next/link";
import { shopBase, shopCanonical, shopHref } from "@/features/shopfront/base";
import { shopInfo } from "@/features/shopfront/api";
import { CartBadge } from "@/features/shopfront/ui";
import { resolveStorefrontTemplate } from "@/features/shopfront/templates";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}): Promise<Metadata> {
  const { subdomain } = await params;
  const [r, canonical] = await Promise.all([
    shopInfo(subdomain),
    shopCanonical(subdomain),
  ]);
  if (r.status === "error") {
    return { title: "فروشگاه", robots: { index: false, follow: false } };
  }
  const name = r.data.name || "فروشگاه";
  const title = r.data.meta_title || name;
  const description =
    r.data.meta_description ||
    r.data.description ||
    r.data.tagline ||
    `خرید آنلاین از ${name}؛ مشاهده کالاها، قیمت و موجودی روز.`;
  const images = r.data.cover_url?.startsWith("https://")
    ? [{ url: r.data.cover_url }]
    : undefined;
  return {
    title,
    description,
    alternates: { canonical },
    robots: { index: r.data.seo_indexable, follow: r.data.seo_indexable },
    openGraph: { type: "website", url: canonical, title, description, images },
  };
}

export default async function ShopLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ subdomain: string }>;
}) {
  const { subdomain } = await params;
  const [info, base] = await Promise.all([
    shopInfo(subdomain),
    shopBase(subdomain),
  ]);
  if (info.status === "error") {
    if (info.statusCode === 404) notFound();
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center p-6 text-center"
      >
        <div>
          <h1 className="text-xl font-bold">فروشگاه در دسترس نیست</h1>
          <p className="mt-2 text-neutral-500">{info.message}</p>
        </div>
      </div>
    );
  }
  const template = resolveStorefrontTemplate(
    info.data.template_key,
    info.data.template,
  );
  const style = {
    "--shop-accent": info.data.theme_color || "#15803d",
  } as CSSProperties;
  const navigation = info.data.navigation_items?.length
    ? info.data.navigation_items
    : [
        { label: "خانه", url: "/" },
        { label: "دسته‌بندی‌ها", url: "/categories" },
        { label: "درباره ما", url: "/about" },
        { label: "تماس", url: "/contact" },
      ];
  return (
    <div
      dir="rtl"
      data-storefront-template={template.key}
      data-storefront-dark={template.dark ? "true" : undefined}
      style={style}
      className={`min-h-screen ${template.shell}`}
    >
      <header className={`sticky top-0 z-20 border-b ${template.header}`}>
        <div
          className={`mx-auto flex h-16 items-center gap-4 px-4 ${template.main}`}
        >
          <Link href={base || "/"} className="flex min-w-0 items-center gap-3">
            {info.data.logo_url && (
              <img
                src={info.data.logo_url}
                alt=""
                className="h-10 w-10 rounded-xl object-cover"
              />
            )}
            <span className="min-w-0">
              <span className="block truncate text-lg font-bold">
                {info.data.name || "فروشگاه"}
              </span>
              {info.data.tagline && (
                <span
                  className={`hidden truncate text-xs sm:block ${template.muted}`}
                >
                  {info.data.tagline}
                </span>
              )}
            </span>
          </Link>
          <nav
            className="hidden items-center gap-1 lg:flex"
            aria-label="منوی فروشگاه"
          >
            {navigation.map((item) => (
              <Link
                key={`${item.label}-${item.url}`}
                href={shopHref(base, item.url)}
                className="rounded-lg px-3 py-2 text-sm transition hover:bg-black/5"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto">
            <CartBadge sub={subdomain} base={base} />
          </div>
        </div>
        <nav
          className={`mx-auto flex gap-1 overflow-x-auto px-4 pb-2 lg:hidden ${template.main}`}
          aria-label="منوی فروشگاه موبایل"
        >
          {navigation.map((item) => (
            <Link
              key={`${item.label}-${item.url}`}
              href={shopHref(base, item.url)}
              className="shrink-0 rounded-full border border-current/10 px-3 py-1.5 text-xs"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className={`mx-auto px-4 py-6 ${template.main}`}>{children}</main>
      <footer className={`border-t ${template.footer}`}>
        <div
          className={`mx-auto grid gap-6 px-4 py-8 text-sm sm:grid-cols-2 ${template.main}`}
        >
          <div>
            <strong className="text-base">{info.data.name || "فروشگاه"}</strong>
            {info.data.footer_text && (
              <p className={`mt-2 leading-7 ${template.muted}`}>
                {info.data.footer_text}
              </p>
            )}
            <p className={`mt-3 text-xs ${template.muted}`}>
              قدرت‌گرفته از ریکار
            </p>
          </div>
          {info.data.show_contact_in_footer && (
            <address className="space-y-2 not-italic sm:text-end">
              {info.data.contact_phone && (
                <p dir="ltr">{info.data.contact_phone}</p>
              )}
              {info.data.contact_email && (
                <p dir="ltr">{info.data.contact_email}</p>
              )}
              {info.data.address && <p>{info.data.address}</p>}
              <div className="flex flex-wrap gap-3 sm:justify-end">
                {info.data.instagram_handle && (
                  <a
                    href={`https://instagram.com/${encodeURIComponent(info.data.instagram_handle)}`}
                    rel="noopener noreferrer"
                  >
                    اینستاگرام
                  </a>
                )}
                {info.data.telegram_handle && (
                  <a
                    href={`https://t.me/${encodeURIComponent(info.data.telegram_handle)}`}
                    rel="noopener noreferrer"
                  >
                    تلگرام
                  </a>
                )}
              </div>
            </address>
          )}
        </div>
      </footer>
    </div>
  );
}
