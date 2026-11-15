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
    shopCanonical(subdomain, "contact"),
  ]);
  const name = info.status === "success" ? info.data.name : "فروشگاه";
  const index = info.status === "success" && info.data.seo_indexable;
  return {
    title: `تماس با ما | ${name}`,
    alternates: { canonical },
    robots: { index, follow: index },
  };
}

export default async function ShopContactPage({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}) {
  const { subdomain } = await params;
  const [result, base, canonical, storeCanonical] = await Promise.all([shopInfo(subdomain), shopBase(subdomain), shopCanonical(subdomain, "contact"), shopCanonical(subdomain)]);
  if (result.status === "error")
    return <p className="text-rose-600">{result.message}</p>;
  const info = result.data;
  return (
    <section className="space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(storefrontBreadcrumbStructuredData([{ label: info.name || "فروشگاه", href: storeCanonical }, { label: "تماس با ما", href: canonical }])) }} />
      <div>
        <StorefrontBreadcrumbs items={[{ label: info.name || "فروشگاه", href: base || "/" }, { label: "تماس با ما" }]} />
        <h1 className="text-2xl font-black sm:text-3xl">
          تماس با {info.name || "فروشگاه"}
        </h1>
        <p className="mt-2 text-sm opacity-70">
          راه‌های ارتباطی ثبت‌شده فروشگاه
        </p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {info.contact_phone && (
          <div className="rounded-2xl border p-5">
            <dt className="text-xs opacity-60">تلفن</dt>
            <dd className="mt-2" dir="ltr">
              {info.contact_phone}
            </dd>
          </div>
        )}
        {info.contact_email && (
          <div className="rounded-2xl border p-5">
            <dt className="text-xs opacity-60">ایمیل</dt>
            <dd className="mt-2" dir="ltr">
              {info.contact_email}
            </dd>
          </div>
        )}
        {info.address && (
          <div className="rounded-2xl border p-5 sm:col-span-2">
            <dt className="text-xs opacity-60">نشانی</dt>
            <dd className="mt-2 leading-7">{info.address}</dd>
          </div>
        )}
      </dl>
      {!info.contact_phone && !info.contact_email && !info.address && (
        <p className="rounded-2xl border p-8 text-center opacity-70">
          اطلاعات تماس هنوز ثبت نشده است.
        </p>
      )}
    </section>
  );
}
