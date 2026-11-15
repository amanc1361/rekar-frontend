import { describe, expect, it } from "vitest";
import { storefrontRobotsText, storefrontSitemapXML } from "./seo-files";

describe("storefront crawler files", () => {
  it("publishes canonical products and pages without private routes", () => {
    const xml = storefrontSitemapXML("https://shop.example/", [
      { kind: "product", id: "product-1", updated_at: "2026-11-15T00:00:00Z" },
      { kind: "page", slug: "راهنما", updated_at: "2026-11-15T01:00:00Z" },
    ]);
    expect(xml).toContain("https://shop.example/products/product-1");
    expect(xml).toContain("https://shop.example/p/%D8%B1%D8%A7%D9%87%D9%86%D9%85%D8%A7");
    expect(xml).not.toContain("/account");
    expect(xml).not.toContain("/checkout");
  });

  it("blocks crawling until the store explicitly enables indexing", () => {
    expect(storefrontRobotsText("https://shop.example/", false)).toContain("Disallow: /");
    expect(storefrontRobotsText("https://shop.example/", true)).toContain("Allow: /");
    expect(storefrontRobotsText("https://shop.example/", true)).toContain("https://shop.example/sitemap.xml");
  });
});
