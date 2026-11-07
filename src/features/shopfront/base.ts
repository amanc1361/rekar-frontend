import { headers } from "next/headers";
import { SITE_URL } from "@/lib/seo";
export { shopHref } from "./links";

/** Link prefix: empty on a verified storefront host, otherwise /shop/{subdomain}. */
export async function shopBase(sub: string) {
  return (await headers()).get("x-rekar-storefront-host") === "1"
    ? ""
    : `/shop/${sub}`;
}

/** URL canonical فروشگاه؛ هم روی زیردامنه و هم روی مسیر داخلی ریکار. */
export async function shopCanonical(sub: string, path = ""): Promise<string> {
  const host = (await headers()).get("host")?.toLowerCase() ?? "";
  const cleanPath = path ? `/${path.replace(/^\/+/, "")}` : "";
  if ((await headers()).get("x-rekar-storefront-host") === "1")
    return `https://${host.replace(/:\d+$/, "")}${cleanPath || "/"}`;
  return `${SITE_URL}/shop/${encodeURIComponent(sub)}${cleanPath}`;
}
