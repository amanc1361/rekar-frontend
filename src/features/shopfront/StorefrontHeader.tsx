"use client";

import { Menu, UserRound, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { shopHref } from "./links";
import { CartBadge } from "./ui";

export function StorefrontHeader({
  subdomain,
  base,
  name,
  tagline,
  logoURL,
  navigation,
  mainClass,
  mutedClass,
}: {
  subdomain: string;
  base: string;
  name: string;
  tagline: string;
  logoURL: string;
  navigation: { label: string; url: string }[];
  mainClass: string;
  mutedClass: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`mx-auto px-4 ${mainClass}`}>
      <div className="flex h-16 items-center gap-3">
        <Link href={base || "/"} className="flex min-w-0 items-center gap-3">
          {logoURL && <img src={logoURL} alt="" width={40} height={40} decoding="async" className="h-10 w-10 rounded-xl object-cover" />}
          <span className="min-w-0">
            <span className="block truncate text-lg font-bold">{name || "فروشگاه"}</span>
            {tagline && <span className={`hidden truncate text-xs sm:block ${mutedClass}`}>{tagline}</span>}
          </span>
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="منوی فروشگاه">
          {navigation.map((item) => <Link key={`${item.label}-${item.url}`} href={shopHref(base, item.url)} className="rounded-lg px-3 py-2 text-sm transition hover:bg-black/5">{item.label}</Link>)}
        </nav>
        <div className="ms-auto flex items-center gap-1">
          <Link href={shopHref(base, "/account")} aria-label="حساب من" className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5"><UserRound size={20} /></Link>
          <Link href={shopHref(base,"/favorites")} aria-label="علاقه‌مندی‌ها" className="p-2">♡</Link><CartBadge sub={subdomain} base={base} />
          <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 lg:hidden" aria-label={open ? "بستن منو" : "نمایش منو"} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && <nav className="grid gap-1 border-t border-current/10 py-2 lg:hidden" aria-label="منوی فروشگاه موبایل">
        {navigation.map((item) => <Link onClick={() => setOpen(false)} key={`${item.label}-${item.url}`} href={shopHref(base, item.url)} className="rounded-xl px-3 py-2.5 text-sm hover:bg-black/5">{item.label}</Link>)}
      </nav>}
    </div>
  );
}
