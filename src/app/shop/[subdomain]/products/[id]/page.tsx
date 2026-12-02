import {Community} from "@/features/shopfront/GrowthDiscovery";
import { shopInfo, shopProduct } from "@/features/shopfront/api";
import { ProductView } from "@/features/shopfront/ProductView";
import { shopBase, shopCanonical } from "@/features/shopfront/base";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { safeJsonLd } from "@/lib/seo";
import { productBreadcrumbStructuredData } from "@/features/shopfront/seo";
import { StorefrontBreadcrumbs } from "@/features/shopfront/StorefrontBreadcrumbs";

type ProductParams = { params: Promise<{ subdomain: string; id: string }> };

export async function generateMetadata({
  params,
}: ProductParams): Promise<Metadata> {
  const { subdomain, id } = await params;
  const [result, info, canonical] = await Promise.all([
    shopProduct(subdomain, id),
    shopInfo(subdomain),
    shopCanonical(subdomain, `products/${encodeURIComponent(id)}`),
  ]);
  if (result.status === "error") {
    return { title: "کالا", robots: { index: false, follow: false } };
  }
  const description = result.data.description || result.data.title;
  return {
    title: result.data.title,
    description,
    alternates: { canonical },
    robots: {
      index: info.status === "success" && info.data.seo_indexable,
      follow: info.status === "success" && info.data.seo_indexable,
    },
    openGraph: {
      type: "website",
      url: canonical,
      title: result.data.title,
      description,
      images: result.data.images[0]?.startsWith("https://")
        ? [{ url: result.data.images[0], alt: result.data.title }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: result.data.title,
      description,
      images: result.data.images[0]?.startsWith("https://") ? [result.data.images[0]] : undefined,
    },
  };
}

export default async function Page({ params }: ProductParams) {
  const { subdomain, id } = await params;
  const [r, info, base, canonical, storeCanonical] = await Promise.all([
    shopProduct(subdomain, id),
    shopInfo(subdomain),
    shopBase(subdomain),
    shopCanonical(subdomain, `products/${encodeURIComponent(id)}`),
    shopCanonical(subdomain),
  ]);
  if (r.status === "error") {
    if (r.statusCode === 404) notFound();
    return <p className="py-16 text-center text-neutral-500">{r.message}</p>;
  }
  const offers = r.data.variants
    .filter((variant) => variant.price)
    .map((variant) => ({
      "@type": "Offer",
      priceCurrency: "IRR",
      price: variant.price,
      availability:
        Number(variant.available) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: canonical,
      sku: variant.sku,
    }));
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: r.data.title,
    description: r.data.description || r.data.title,
    image: r.data.images,
    sku: r.data.code,
    category: r.data.category,
    ...(offers.length > 0
      ? { offers: offers.length === 1 ? offers[0] : offers }
      : {}),
  };
  const breadcrumbJsonLd = productBreadcrumbStructuredData({
    storeName: info.status === "success" ? info.data.name : "فروشگاه",
    storeURL: storeCanonical,
    productName: r.data.title,
    productURL: canonical,
    category: r.data.category,
  });
  const breadcrumbItems = [
    { label: info.status === "success" ? info.data.name : "فروشگاه", href: base || "/" },
    ...(r.data.category ? [{ label: r.data.category, href: `${base || ""}/categories` }] : []),
    { label: r.data.title },
  ];
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />
      <StorefrontBreadcrumbs items={breadcrumbItems} />
      <ProductView sub={subdomain} base={base} p={r.data} designed={info.status==="success" && info.data.template?.schema_version===2} /><Community sub={subdomain} base={base} productId={id} available={r.data.variants.some(v=>Number(v.available)>0 && v.price!==null)} />
    </>
  );
}
