import Link from 'next/link';
import { Headphones, MessageCircle, Phone, RefreshCw, ShieldCheck, Star, Truck } from 'lucide-react';
import type { ModulePackage } from '@/features/shop/actions';

const benefitIcons = { truck: Truck, shield: ShieldCheck, headphones: Headphones, refresh: RefreshCw, star: Star } as const;

export function StorefrontModules({ modules, slot }: { modules: ModulePackage[]; slot: ModulePackage['slot'] }) {
  return modules.filter((m) => m.slot === slot).map((module) => {
    if (module.kind === 'announcement') {
      const c = module.config as { text?: string; link?: string; background_color?: string; text_color?: string };
      const body = <div className="rounded-xl px-4 py-3 text-center text-sm font-medium" style={{ backgroundColor: c.background_color, color: c.text_color }}>{c.text}</div>;
      return c.link ? (c.link.startsWith('/') ? <Link key={module.key} href={c.link}>{body}</Link> : <a key={module.key} href={c.link} rel="noopener noreferrer">{body}</a>) : <div key={module.key}>{body}</div>;
    }
    if (module.kind === 'benefits') {
      const c = module.config as { items?: { title: string; text: string; icon: keyof typeof benefitIcons }[] };
      return <section key={module.key} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{(c.items ?? []).map((item, index) => { const Icon=benefitIcons[item.icon] ?? Star; return <div key={`${item.title}-${index}`} className="rounded-2xl border border-neutral-200 bg-white p-4"><Icon size={22} style={{color:'var(--shop-accent)'}}/><strong className="mt-3 block text-sm">{item.title}</strong>{item.text&&<p className="mt-1 text-xs leading-6 text-neutral-500">{item.text}</p>}</div> })}</section>;
    }
    if (module.kind === 'contact') {
      const c=module.config as {label?:string;url?:string;icon?:'phone'|'message'}; const Icon=c.icon==='phone'?Phone:MessageCircle;
      return <a key={module.key} href={c.url} className="fixed bottom-5 start-5 z-40 flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-white shadow-xl" style={{backgroundColor:'var(--shop-accent)'}}><Icon size={18}/>{c.label}</a>;
    }
    return null;
  });
}
