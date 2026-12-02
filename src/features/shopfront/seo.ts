import type { Metadata } from "next";
import type { ShopInfo } from "./api";
import type { StorefrontBreadcrumb } from "./StorefrontBreadcrumbs";

export type StorefrontQuery = {
  q?: string;
  page?: string;
  category_id?: string;
 min_price?:string;max_price?:string;brand?:string;sort?:string;in_stock?:string;attribute_values?:string;
};

export function storefrontHomeMetadata(
  canonical: string,
  query: StorefrontQuery,
): Metadata {
  const filtered = Boolean(
    query.q || query.category_id || query.min_price || query.max_price || query.brand || query.sort || query.in_stock || query.attribute_values || (Number(query.page) || 1) > 1,
  );
  return {
    alternates: { canonical },
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}

export function storefrontStructuredData(info: ShopInfo, canonical: string) {
  const root = canonical.endsWith("/") ? canonical : `${canonical}/`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore",
        "@id": `${root}#store`,
        name: info.name,
        url: root,
        description: info.description || info.meta_description || undefined,
        image: info.cover_url || undefined,
        logo: info.logo_url || undefined,
        telephone: info.contact_phone || undefined,
        email: info.contact_email || undefined,
      },
      {
        "@type": "WebSite",
        "@id": `${root}#website`,
        name: info.name,
        url: root,
        inLanguage: "fa-IR",
        publisher: { "@id": `${root}#store` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${root}?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export function productBreadcrumbStructuredData(input: {
  storeName: string;
  storeURL: string;
  productName: string;
  productURL: string;
  category?: string;
}) {
  return storefrontBreadcrumbStructuredData([
    { label: input.storeName, href: input.storeURL },
    ...(input.category ? [{ label: input.category }] : []),
    { label: input.productName, href: input.productURL },
  ]);
}

export function storefrontBreadcrumbStructuredData(items: StorefrontBreadcrumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: item.href } : {}),
    })),
  };
}
