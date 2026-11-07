import { shopInfo, shopProduct } from "@/features/shopfront/api";
import { ProductView } from "@/features/shopfront/ProductView";
import { shopBase, shopCanonical } from "@/features/shopfront/base";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { safeJsonLd } from "@/lib/seo";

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
        ? [result.data.images[0]]
        : undefined,
    },
  };
}

export default async function Page({ params }: ProductParams) {
  const { subdomain, id } = await params;
  const [r, base, canonical] = await Promise.all([
    shopProduct(subdomain, id),
    shopBase(subdomain),
    shopCanonical(subdomain, `products/${encodeURIComponent(id)}`),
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
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(productJsonLd) }}
      />
      <ProductView sub={subdomain} base={base} p={r.data} />
    </>
  );
}
