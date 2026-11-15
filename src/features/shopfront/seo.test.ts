import { describe, expect, it } from "vitest";
import {
  productBreadcrumbStructuredData,
  storefrontBreadcrumbStructuredData,
  storefrontHomeMetadata,
  storefrontStructuredData,
} from "./seo";

describe("storefront SEO contracts", () => {
  it("builds ordered breadcrumb data from the visible navigation model", () => {
    expect(storefrontBreadcrumbStructuredData([
      { label: "فروشگاه", href: "https://shop.example/" },
      { label: "کفش" },
    ])).toMatchObject({
      "@type": "BreadcrumbList",
      itemListElement: [
        { position: 1, name: "فروشگاه", item: "https://shop.example/" },
        { position: 2, name: "کفش" },
      ],
    });
  });
  it("keeps the root indexable but marks filtered catalog URLs noindex", () => {
    expect(storefrontHomeMetadata("https://shop.example/", {}).robots).toBeUndefined();
    expect(storefrontHomeMetadata("https://shop.example/", { q: "کفش" }).robots).toEqual({ index: false, follow: true });
    expect(storefrontHomeMetadata("https://shop.example/", { category_id: "c1" }).robots).toEqual({ index: false, follow: true });
    expect(storefrontHomeMetadata("https://shop.example/", { page: "2" }).robots).toEqual({ index: false, follow: true });
  });

  it("builds store and site schema from the existing shop contract", () => {
    const value = storefrontStructuredData({
      name: "فروشگاه تست", description: "توضیح", meta_description: "", logo_url: "", cover_url: "",
      contact_phone: "021", contact_email: "shop@example.com", cash_on_delivery: true, online_payment: true,
      template_key: "classic", theme_color: "#15803d", tagline: "", address: "", instagram_handle: "",
      telegram_handle: "", meta_title: "", navigation_items: [], footer_text: "", show_contact_in_footer: true,
      seo_indexable: true, modules: [],
    }, "https://shop.example/");
    expect(value["@graph"][0]).toMatchObject({ "@type": "OnlineStore", name: "فروشگاه تست" });
    expect(value["@graph"][1]).toMatchObject({ "@type": "WebSite", potentialAction: { "@type": "SearchAction" } });
  });

  it("keeps breadcrumb positions valid with and without a category", () => {
    expect(productBreadcrumbStructuredData({ storeName: "فروشگاه", storeURL: "https://shop.example/", productName: "کالا", productURL: "https://shop.example/products/1", category: "پوشاک" }).itemListElement.map((item) => item.position)).toEqual([1, 2, 3]);
    expect(productBreadcrumbStructuredData({ storeName: "فروشگاه", storeURL: "https://shop.example/", productName: "کالا", productURL: "https://shop.example/products/1" }).itemListElement.map((item) => item.position)).toEqual([1, 2]);
  });
});
