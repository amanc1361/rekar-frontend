import type { Metadata } from "next";
import { shopBase, shopCanonical } from "@/features/shopfront/base";
import { shopInfo } from "@/features/shopfront/api";
import { StorefrontBreadcrumbs } from "@/features/shopfront/StorefrontBreadcrumbs";
import { storefrontBreadcrumbStructuredData } from "@/features/shopfront/seo";
import { safeJsonLd } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}): Promise<Metadata> {
  const { subdomain } = await params;
  const [info, canonical] = await Promise.all([
    shopInfo(subdomain),
    shopCanonical(subdomain, "about"),
  ]);
  const name = info.status === "success" ? info.data.name : "فروشگاه";
  const index = info.status === "success" && info.data.seo_indexable;
  return {
    title: `درباره ما | ${name}`,
    alternates: { canonical },
    robots: { index, follow: index },
  };
}

export default async function ShopAboutPage({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}) {
  const { subdomain } = await params;
  const [result, base, canonical, storeCanonical] = await Promise.all([shopInfo(subdomain), shopBase(subdomain), shopCanonical(subdomain, "about"), shopCanonical(subdomain)]);
  if (result.status === "error")
    return <p className="text-rose-600">{result.message}</p>;
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(storefrontBreadcrumbStructuredData([{ label: result.data.name || "فروشگاه", href: storeCanonical }, { label: "درباره ما", href: canonical }])) }} />
      <StorefrontBreadcrumbs items={[{ label: result.data.name || "فروشگاه", href: base || "/" }, { label: "درباره ما" }]} />
      <article className="overflow-hidden rounded-[2rem] border bg-white/5">
      {result.data.cover_url && (
        <img
          src={result.data.cover_url}
          alt=""
          className="max-h-80 w-full object-cover"
        />
      )}
      <div className="p-6 sm:p-10">
        <h1 className="text-2xl font-black sm:text-4xl">
          درباره {result.data.name || "فروشگاه"}
        </h1>
        <p className="mt-5 whitespace-pre-line leading-9 opacity-80">
          {result.data.description ||
            result.data.tagline ||
            "اطلاعات معرفی فروشگاه هنوز تکمیل نشده است."}
        </p>
      </div>
      </article>
    </div>
  );
}
