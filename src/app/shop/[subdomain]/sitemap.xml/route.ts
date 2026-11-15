import { shopSitemap } from "@/features/shopfront/api";
import { shopCanonical } from "@/features/shopfront/base";
import { storefrontSitemapXML } from "@/features/shopfront/seo-files";

export async function GET(_: Request, { params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const [root, result] = await Promise.all([shopCanonical(subdomain), shopSitemap(subdomain)]);
  if (result.status === "error") return new Response("Sitemap unavailable", { status: 503 });
  return new Response(storefrontSitemapXML(root, result.data), { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
}
