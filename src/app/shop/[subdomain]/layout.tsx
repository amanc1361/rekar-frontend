import { DesignHeader, DesignFooter, DesignStyles, designTokens } from "@/features/shopfront/design/DesignSystem";
import { CartBadge } from "@/features/shopfront/ui";
import { StorefrontModules } from "@/features/shopfront/StorefrontModules";
import {CustomerCloud} from "@/features/shopfront/CustomerCloud";
import {StoreAnalytics} from "@/features/shopfront/GrowthDiscovery";
import { shopBase, shopCanonical } from "@/features/shopfront/base";
import { shopInfo } from "@/features/shopfront/api";
import { resolveStorefrontTemplate } from "@/features/shopfront/templates";
import { StorefrontHeader } from "@/features/shopfront/StorefrontHeader";
import { storefrontStructuredData } from "@/features/shopfront/seo";
import { safeJsonLd } from "@/lib/seo";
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
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: name,
      url: canonical,
      title,
      description,
      images: images?.map((image) => ({ ...image, alt: name })),
    },
    twitter: { card: "summary_large_image", title, description, images },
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
  const [info, base, canonical] = await Promise.all([
    shopInfo(subdomain),
    shopBase(subdomain),
    shopCanonical(subdomain),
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
  const structuredData = storefrontStructuredData(info.data, canonical);
  if(info.data.template?.schema_version===2) return <div dir="rtl" className="rk-design" style={designTokens(info.data.template.design)} data-product-layout={info.data.template.design.product_layout || "balanced"}>
    <DesignStyles/><a href="#storefront-content" className="sr-only focus:not-sr-only">پرش به محتوای اصلی</a>
    <StorefrontModules modules={info.data.modules || []} slot="before_catalog"/>
    <DesignHeader store={info.data} options={info.data.template.design} base={base} actions={<><a href={`${base}/account`}>حساب من</a><a href={`${base}/favorites`}>علاقه‌مندی‌ها</a><CartBadge sub={subdomain} base={base}/></>}/>
    <main id="storefront-content" className="ds-main">{children}</main>
    <StorefrontModules modules={info.data.modules || []} slot="after_catalog"/>
    <DesignFooter store={info.data} options={info.data.template.design} base={base}><CustomerCloud sub={subdomain}/><StoreAnalytics sub={subdomain}/></DesignFooter>
    <StorefrontModules modules={info.data.modules || []} slot="floating"/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd(structuredData)}}/>
  </div>;
  return (
    <div
      dir="rtl"
      data-storefront-template={template.key}
      data-storefront-dark={template.dark ? "true" : undefined}
      style={style}
      className={`min-h-screen ${template.shell}`}
    >
      <a href="#storefront-content" className="fixed start-4 top-3 z-50 -translate-y-24 rounded-lg bg-[var(--shop-accent)] px-4 py-2 text-sm font-bold text-white transition focus:translate-y-0">پرش به محتوای اصلی</a>
      <header className={`sticky top-0 z-20 border-b ${template.header}`}>
        <StorefrontHeader subdomain={subdomain} base={base} name={info.data.name} tagline={info.data.tagline} logoURL={info.data.logo_url} navigation={navigation} mainClass={template.main} mutedClass={template.muted} />
      </header>
      <main id="storefront-content" className={`mx-auto px-4 py-6 ${template.main}`}>{children}</main>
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
      <CustomerCloud sub={subdomain}/><StoreAnalytics sub={subdomain}/></footer>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }} />
    </div>
  );
}
