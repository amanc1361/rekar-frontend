import Link from "next/link";

export type StorefrontBreadcrumb = { label: string; href?: string };

export function StorefrontBreadcrumbs({ items }: { items: StorefrontBreadcrumb[] }) {
  return (
    <nav aria-label="مسیر صفحه" className="mb-5 overflow-hidden text-sm">
      <ol className="flex min-w-0 items-center gap-2 text-current/60">
        {items.map((item, index) => {
          const current = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} aria-current={current ? "page" : undefined} className={`flex min-w-0 items-center gap-2 ${current ? "text-current" : ""}`}>
              {index > 0 && <span aria-hidden="true">/</span>}
              {item.href && !current ? <Link href={item.href} className="truncate hover:underline">{item.label}</Link> : <span className="truncate">{item.label}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
