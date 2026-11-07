import Link from "next/link";
import type { Metadata } from "next";
import { shopBase, shopCanonical, shopHref } from "@/features/shopfront/base";
import { shopCategories, shopInfo } from "@/features/shopfront/api";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}): Promise<Metadata> {
  const { subdomain } = await params;
  const [info, canonical] = await Promise.all([
    shopInfo(subdomain),
    shopCanonical(subdomain, "categories"),
  ]);
  const name = info.status === "success" ? info.data.name : "فروشگاه";
  const index = info.status === "success" && info.data.seo_indexable;
  return {
    title: `دسته‌بندی‌ها | ${name}`,
    alternates: { canonical },
    robots: { index, follow: index },
  };
}

export default async function ShopCategoriesPage({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}) {
  const { subdomain } = await params;
  const [result, base] = await Promise.all([
    shopCategories(subdomain),
    shopBase(subdomain),
  ]);
  const home = shopHref(base, "/");
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-black sm:text-3xl">دسته‌بندی محصولات</h1>
        <p className="mt-2 text-sm opacity-70">
          محصولات را بر اساس دسته موردنظر مرور کنید.
        </p>
      </div>
      {result.status === "error" ? (
        <p className="text-rose-600">{result.message}</p>
      ) : result.data.length === 0 ? (
        <p className="rounded-2xl border p-8 text-center opacity-70">
          هنوز دسته‌بندی قابل نمایشی وجود ندارد.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {result.data.map((category) => (
            <li key={category.id}>
              <Link
                href={`${home}?category_id=${encodeURIComponent(category.id)}`}
                className="flex items-center justify-between rounded-2xl border bg-white/5 p-5 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <strong>{category.name}</strong>
                <span className="text-xs opacity-60">
                  {category.products.toLocaleString("fa-IR")} محصول
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
