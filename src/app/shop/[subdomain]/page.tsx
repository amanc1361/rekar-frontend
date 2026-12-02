import { DesignProductCards } from "@/features/shopfront/design/DesignProductCards";
import { DesignHome } from "@/features/shopfront/design/DesignSystem";
import {StoreFilters} from "@/features/shopfront/GrowthDiscovery";
import Link from "next/link";
import { Search } from "lucide-react";
import { shopCatalog, shopFeatured, shopInfo,shopFilters,shopCategories } from "@/features/shopfront/api";
import { fa } from "@/features/shopfront/format";
import { shopBase, shopCanonical, shopHref } from "@/features/shopfront/base";
import { resolveStorefrontTemplate } from "@/features/shopfront/templates";
import { StorefrontModules } from "@/features/shopfront/StorefrontModules";
import { storefrontHomeMetadata, type StorefrontQuery } from "@/features/shopfront/seo";
import type { Metadata } from "next";

type HomeProps = {
  params: Promise<{ subdomain: string }>;
  searchParams: Promise<StorefrontQuery>;
};

export async function generateMetadata({ params, searchParams }: HomeProps): Promise<Metadata> {
  const [{ subdomain }, query] = await Promise.all([params, searchParams]);
  return storefrontHomeMetadata(await shopCanonical(subdomain), query);
}

export default async function ShopHome({
  params,
  searchParams,
}: HomeProps) {
  const { subdomain } = await params;
  const sp = await searchParams;
  const filterValues:Record<string,string>={};for(const key of ["min_price","max_price","brand","sort","in_stock","attribute_values"] as const){if(sp[key])filterValues[key]=Array.isArray(sp[key])?(sp[key] as unknown as string[]).join(","):sp[key]!;}
 const filters=await shopFilters(subdomain);
  const page = Math.max(1, Number(sp.page) || 1);
  const [r, featuredResult, base, info] = await Promise.all([
    shopCatalog(subdomain, sp.q ?? "", page, sp.category_id ?? "",filterValues),
    shopFeatured(subdomain),
    shopBase(subdomain),
    shopInfo(subdomain),
  ]);
  const template = resolveStorefrontTemplate(
    info.status === "success" ? info.data.template_key : undefined,
    info.status === "success" ? info.data.template : undefined,
  );
  const pages = r.status === "success" ? Math.ceil(r.data.total / 24) : 0;
  const modules = info.status === "success" ? (info.data.modules ?? []) : [];
  const link = (p: number) =>
    `${base || ""}?${new URLSearchParams({ ...filterValues,...(sp.q ? { q: sp.q } : {}), ...(sp.category_id ? { category_id: sp.category_id } : {}), page: String(p) })}`;
  if(info.status==="success" && info.data.template?.schema_version===2) {
    if(r.status==="error") return <p role="alert">{r.message}</p>;
    const categories=await shopCategories(subdomain);
    const collections:Record<string,import("@/features/shopfront/api").ProductCard[]>={};
    for(const section of info.data.template.sections){
      const category=section.enabled && section.kind==="collection" ? section.settings?.category_id : undefined;
      if(category && !collections[category]) { const result=await shopCatalog(subdomain,"",1,category);if(result.status==="success")collections[category]=result.data.items; }
    }
    return <DesignHome renderProducts={(items,variant)=><DesignProductCards sub={subdomain} base={base} products={items} variant={variant} card={info.data.template?.design.card}/>} manifest={info.data.template} store={info.data} products={r.data.items} featured={featuredResult.status==="success" ? featuredResult.data.items : []} categories={categories.status==="success" ? categories.data : []} collections={collections} base={base} categoryParam="category_id" catalogTotal={r.data.total}
      catalogControls={<StoreFilters sub={subdomain} base={base} filters={filters.status==="success" ? filters.data : {brands:[],attributes:[]}} values={{...filterValues,q:sp.q || "",category_id:sp.category_id || ""}}/>}
      catalogPagination={pages>1 && <nav aria-label="صفحه‌بندی محصولات" className="flex justify-center gap-6 py-8">{page>1 && <Link href={link(page-1)}>صفحه قبل</Link>}<span>صفحه {page.toLocaleString("fa-IR")}</span>{page<pages && <Link href={link(page+1)}>صفحه بعد</Link>}</nav>}/>;
  }
  const sections = template.sections.map((section) => {
    const settings =
      info.status === "success"
        ? info.data.template?.sections.find((item) => item.id === section)
            ?.settings
        : undefined;
    if (section === "hero")
      return info.status === "success" &&
        (info.data.cover_url ||
          info.data.tagline ||
          settings?.title ||
          settings?.subtitle) ? (
        <section
          key="hero"
          className={`relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 ${template.hero}`}
        >
          {info.data.cover_url && (
            <img
              src={info.data.cover_url}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
          )}
          <div className={`absolute inset-0 ${template.heroOverlay}`} />
          <div className="relative flex items-end justify-between gap-8">
          <div className={template.heroContent}>
            <span className="inline-flex rounded-full border border-current/20 bg-black/10 px-3 py-1.5 text-xs font-bold backdrop-blur">{info.data.tagline || "خرید مستقیم و مطمئن"}</span>
            <h1 className="text-2xl font-black sm:text-4xl">
              {settings?.title || info.data.name}
            </h1>
            {(settings?.subtitle || info.data.tagline) && (
              <p className="mt-3 text-sm opacity-85 sm:text-base">
                {settings?.subtitle || info.data.tagline}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href={settings?.cta_url ? shopHref(base, settings.cta_url) : "#catalog"}
                className="inline-flex rounded-full px-5 py-2 text-sm font-bold text-white"
                style={{ backgroundColor: "var(--shop-accent)" }}
              >
                {settings?.cta_label || "مشاهده محصولات"}
              </Link>
              <Link href={shopHref(base, "/categories")} className="inline-flex rounded-full border border-current/25 px-5 py-2 text-sm font-bold backdrop-blur">دسته‌بندی‌ها</Link>
            </div>
          </div>
          {r.status === "success" && <aside className="hidden min-w-32 border-s-2 border-current/60 ps-4 lg:grid"><strong className="text-2xl font-black">{r.data.total.toLocaleString("fa-IR")}</strong><span className="text-xs opacity-70">کالا در فروشگاه</span></aside>}
          </div>
        </section>
      ) : null;
    if (section === "search")
      return (
        <form
          key="search"
          className={`flex items-center gap-2 rounded-2xl border px-4 ${template.search}`}
          action={base || "/"}
          role="search"
        >
          <Search size={18} className={template.muted} />
          <input
            name="q"
            defaultValue={sp.q}
            placeholder="جست‌وجوی محصول…"
            aria-label="جست‌وجوی محصول"
            className="h-12 flex-1 bg-transparent outline-none"
          />
        </form>
      );
    if (section === "content")
      return (
        <section
          key="content"
          className={`rounded-[2rem] border p-6 sm:p-10 ${template.search}`}
        >
          <h2 className="text-2xl font-black">{settings?.title}</h2>
          {settings?.subtitle && (
            <p className={`mt-3 max-w-3xl leading-8 ${template.muted}`}>
              {settings.subtitle}
            </p>
          )}
          {settings?.cta_label && settings.cta_url && (
            <Link
              href={shopHref(base, settings.cta_url)}
              className="mt-5 inline-flex rounded-full px-5 py-2 text-sm font-bold text-white"
              style={{ backgroundColor: "var(--shop-accent)" }}
            >
              {settings.cta_label}
            </Link>
          )}
        </section>
      );
    if (section === "banner")
      return (
        <section
          key="banner"
          className={`relative min-h-56 overflow-hidden rounded-[2rem] p-7 sm:p-12 ${template.hero}`}
        >
          {settings?.image_url && (
            <img
              src={settings.image_url}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
          )}
          <div className={`absolute inset-0 ${template.heroOverlay}`} />
          <div className="relative max-w-2xl">
            <h2 className="text-2xl font-black sm:text-4xl">
              {settings?.title}
            </h2>
            {settings?.subtitle && (
              <p className="mt-3 opacity-85">{settings.subtitle}</p>
            )}
            {settings?.cta_label && settings.cta_url && (
              <Link
                href={shopHref(base, settings.cta_url)}
                className="mt-5 inline-flex rounded-full px-5 py-2 text-sm font-bold text-white"
                style={{ backgroundColor: "var(--shop-accent)" }}
              >
                {settings.cta_label}
              </Link>
            )}
          </div>
        </section>
      );
    if (section === "featured") {
      const featured =
        featuredResult.status === "success"
          ? featuredResult.data.items.slice(0, 8)
          : [];
      return featured.length ? (
        <section key="featured" className="space-y-4">
          <h2 className="text-xl font-black sm:text-2xl">
            {settings?.title || "محصولات ویژه"}
          </h2>
          {settings?.subtitle && (
            <p className={template.muted}>{settings.subtitle}</p>
          )}
          <ul className={`grid ${template.grid}`}>
            {featured.map((p) => (
              <li key={p.id}>
                <Link
                  href={`${base}/products/${p.id}`}
                  className={`group block ${template.card}`}
                >
                  <div
                    className={`overflow-hidden bg-neutral-100 ${template.imageRatio} ${template.image}`}
                  >
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.title}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className={`flex h-full items-center justify-center ${template.muted}`}
                      >
                        بدون تصویر
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="text-sm font-medium">{p.title}</h3>
                    {p.min_price && (
                      <p
                        className="mt-2 text-sm font-bold"
                        style={{ color: "var(--shop-accent)" }}
                      >
                        {fa(p.min_price)} ریال
                      </p>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null;
    }
    if (section !== "products") return null;
    return (
      <section key="products" id="catalog" className="space-y-6 scroll-mt-28">
        <div className="flex items-end justify-between gap-4"><div><span className="text-xs font-bold" style={{ color: "var(--shop-accent)" }}>انتخاب از فروشگاه</span><h2 className="mt-1 text-xl font-black sm:text-2xl">محصولات فروشگاه</h2></div>{r.status === "success" && <span className={`text-sm ${template.muted}`}>{r.data.total.toLocaleString("fa-IR")} کالا</span>}</div>
        <StoreFilters sub={subdomain} base={base} filters={filters.status==="success"?filters.data:{brands:[],attributes:[]}} values={{...filterValues,q:sp.q || "",category_id:sp.category_id || ""}}/>{r.status === "error" ? (
          <p className="text-rose-600">{r.message}</p>
        ) : r.data.items.length === 0 ? (
          <p className="py-16 text-center text-neutral-500">محصولی یافت نشد</p>
        ) : (
          <ul className={`grid ${template.grid}`}>
            {r.data.items.map((p) => {
              const out = Number(p.available) <= 0;
              return (
                <li key={p.id}>
                  <Link
                    href={`${base}/products/${p.id}`}
                    className={`group block ${template.card}`}
                  >
                    <div
                      className={`relative overflow-hidden bg-neutral-100 ${template.imageRatio} ${template.image}`}
                    >
                      {p.image ? (
                        <img
                          src={p.image}
                          alt={p.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                      ) : (
                        <div
                          className={`flex h-full items-center justify-center text-sm ${template.muted}`}
                        >
                          بدون تصویر
                        </div>
                      )}
                      {out && (
                        <span className="absolute top-2 start-2 rounded-full bg-neutral-900/80 px-2 py-0.5 text-xs text-white">
                          ناموجود
                        </span>
                      )}
                    </div>
                    <div className="p-3">
                      <h2 className="line-clamp-2 text-sm font-medium">
                        {p.title}
                      </h2>
                      <div
                        className="mt-2 text-sm font-bold"
                        style={{ color: "var(--shop-accent)" }}
                      >
                        {p.min_price ? (
                          <>
                            {p.variants > 1 && (
                              <span
                                className={`text-xs font-normal ${template.muted}`}
                              >
                                از{" "}
                              </span>
                            )}
                            {fa(p.min_price)}{" "}
                            <span
                              className={`text-xs font-normal ${template.muted}`}
                            >
                              ریال
                            </span>
                          </>
                        ) : (
                          <span className={`font-normal ${template.muted}`}>
                            —
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {pages > 1 && (
          <nav className="flex justify-center gap-2" aria-label="صفحه‌ها">
            {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={link(p)}
                aria-current={p === page ? "page" : undefined}
                className={`h-9 min-w-9 rounded-lg px-3 text-center leading-9 ${p === page ? "bg-neutral-900 text-white" : "bg-white"}`}
              >
                {p.toLocaleString("fa-IR")}
              </Link>
            ))}
          </nav>
        )}
      </section>
    );
  });
  return (
    <div className="space-y-6">
      <StorefrontModules modules={modules} slot="before_catalog" />
      {sections}
      <StorefrontModules modules={modules} slot="after_catalog" />
      <StorefrontModules modules={modules} slot="floating" />
      {/* fallback حفاظتی: package نامعتبر نمی‌تواند بخش محصولات را حذف کند */}
      {!template.sections.includes("products") && (
        <section className="relative overflow-hidden rounded-[2rem] bg-neutral-900 px-6 py-10 text-white sm:px-10">
          <p>قالب فروشگاه معتبر نیست.</p>
        </section>
      )}
    </div>
  );
}
