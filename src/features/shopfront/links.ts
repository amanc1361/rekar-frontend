/** Keep storefront links portable between custom domains and /shop/{subdomain}. */
export function shopHref(base: string, target: string): string {
  if (!target.startsWith("/")) return target;
  if (target === "/") return base || "/";
  return `${base}${target}`;
}
