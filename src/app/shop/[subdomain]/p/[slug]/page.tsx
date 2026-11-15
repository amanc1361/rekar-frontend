import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { shopBase, shopCanonical } from "@/features/shopfront/base";
import { shopInfo, shopPage } from "@/features/shopfront/api";
import { StorefrontPageBlocks } from "@/features/shopfront/StorefrontPageBlocks";
import { StorefrontBreadcrumbs } from "@/features/shopfront/StorefrontBreadcrumbs";
import { storefrontBreadcrumbStructuredData } from "@/features/shopfront/seo";
import { safeJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ subdomain: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subdomain, slug } = await params;
  const [page, info, canonical] = await Promise.all([
    shopPage(subdomain, slug),
    shopInfo(subdomain),
    shopCanonical(subdomain, `p/${encodeURIComponent(slug)}`),
  ]);
  if (page.status === "error")
    return { title: "صفحه", robots: { index: false, follow: false } };
  const index = info.status === "success" && info.data.seo_indexable;
  return {
    title: page.data.meta_title || page.data.title,
    description: page.data.meta_description || undefined,
    alternates: { canonical },
    robots: { index, follow: index },
    openGraph: {
      type: "website",
      url: canonical,
      title: page.data.meta_title || page.data.title,
      description: page.data.meta_description || undefined,
    },
  };
}

export default async function CustomStorefrontPage({ params }: Props) {
  const { subdomain, slug } = await params;
  const [result, base, info, canonical, storeCanonical] = await Promise.all([
    shopPage(subdomain, slug),
    shopBase(subdomain),
    shopInfo(subdomain),
    shopCanonical(subdomain, `p/${encodeURIComponent(slug)}`),
    shopCanonical(subdomain),
  ]);
  if (result.status === "error") {
    if (result.statusCode === 404) notFound();
    return <p className="py-16 text-center text-rose-600">{result.message}</p>;
  }
  const storeName = info.status === "success" ? info.data.name : "فروشگاه";
  return (
    <div className="mx-auto max-w-4xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(storefrontBreadcrumbStructuredData([{ label: storeName, href: storeCanonical }, { label: result.data.title, href: canonical }])) }} />
      <StorefrontBreadcrumbs items={[{ label: storeName, href: base || "/" }, { label: result.data.title }]} />
      <article className="rounded-[2rem] border bg-white/5 p-6 sm:p-10">
      <h1 className="mb-8 text-3xl font-black sm:text-5xl">
        {result.data.title}
      </h1>
      <StorefrontPageBlocks page={result.data} base={base} />
      </article>
    </div>
  );
}
