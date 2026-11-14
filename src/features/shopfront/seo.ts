import type { Metadata } from "next";
import type { ShopInfo } from "./api";

export type StorefrontQuery = {
  q?: string;
  page?: string;
  category_id?: string;
};

export function storefrontHomeMetadata(
  canonical: string,
  query: StorefrontQuery,
): Metadata {
  const filtered = Boolean(
    query.q || query.category_id || (Number(query.page) || 1) > 1,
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
  const categoryPosition = input.category ? 2 : 0;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: input.storeName, item: input.storeURL },
      ...(input.category
        ? [{ "@type": "ListItem", position: categoryPosition, name: input.category }]
        : []),
      {
        "@type": "ListItem",
        position: input.category ? 3 : 2,
        name: input.productName,
        item: input.productURL,
      },
    ],
  };
}
