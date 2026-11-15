import { shopInfo } from "@/features/shopfront/api";
import { shopCanonical } from "@/features/shopfront/base";
import { storefrontRobotsText } from "@/features/shopfront/seo-files";

export async function GET(_: Request, { params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const [root, info] = await Promise.all([shopCanonical(subdomain), shopInfo(subdomain)]);
  const indexable = info.status === "success" && info.data.seo_indexable;
  return new Response(storefrontRobotsText(root, indexable), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
}
