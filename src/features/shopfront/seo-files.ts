import type { StorefrontSitemapEntry } from "./api";

const escapeXML = (value: string) => value.replace(/[<>&"']/g, (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[character]!);
const join = (root: string, path: string) => `${root.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;

export function storefrontSitemapXML(root: string, entries: StorefrontSitemapEntry[]) {
  const fixed = ["", "categories", "about", "contact"].map((path) => ({ url: path ? join(root, path) : root, updated: "" }));
  const dynamic = entries.flatMap((entry) => {
    if (entry.kind === "product" && entry.id) return [{ url: join(root, `products/${encodeURIComponent(entry.id)}`), updated: entry.updated_at }];
    if (entry.kind === "page" && entry.slug) return [{ url: join(root, `p/${encodeURIComponent(entry.slug)}`), updated: entry.updated_at }];
    return [];
  });
  const urls = [...fixed, ...dynamic].map(({ url, updated }) => `<url><loc>${escapeXML(url)}</loc>${updated ? `<lastmod>${escapeXML(new Date(updated).toISOString())}</lastmod>` : ""}</url>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}

export function storefrontRobotsText(root: string, indexable: boolean) {
  return `User-agent: *\n${indexable ? "Allow: /" : "Disallow: /"}\nSitemap: ${join(root, "sitemap.xml")}\n`;
}
