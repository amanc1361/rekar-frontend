import Link from "next/link";
import type { PagePackage } from "@/features/shop/actions";
import { shopHref } from "./links";

export function StorefrontPageBlocks({
  page,
  base,
}: {
  page: PagePackage;
  base: string;
}) {
  return (
    <div className="space-y-6">
      {page.blocks.map((block) => {
        if (block.kind === "heading")
          return (
            <h2 key={block.id} className="text-2xl font-black sm:text-4xl">
              {block.title}
            </h2>
          );
        if (block.kind === "text")
          return (
            <p
              key={block.id}
              className="whitespace-pre-line leading-9 opacity-85"
            >
              {block.text}
            </p>
          );
        if (block.kind === "callout")
          return (
            <aside
              key={block.id}
              className="rounded-2xl border border-current/10 bg-current/5 p-5"
            >
              {block.title && <h3 className="font-bold">{block.title}</h3>}
              <p className="mt-2 whitespace-pre-line leading-8 opacity-80">
                {block.text}
              </p>
            </aside>
          );
        if (block.kind === "cta")
          return (
            <Link
              key={block.id}
              href={shopHref(base, block.url ?? "/")}
              className="inline-flex rounded-full px-5 py-2.5 text-sm font-bold text-white"
              style={{ backgroundColor: "var(--shop-accent)" }}
            >
              {block.label}
            </Link>
          );
        if (block.kind === "image")
          return (
            <figure key={block.id} className="overflow-hidden rounded-[2rem]">
              <img
                src={block.image_url}
                alt={block.title ?? ""}
                loading="lazy"
                decoding="async"
                className="max-h-[36rem] w-full object-cover"
              />
              {block.title && (
                <figcaption className="p-3 text-center text-xs opacity-60">
                  {block.title}
                </figcaption>
              )}
            </figure>
          );
        return null;
      })}
    </div>
  );
}
