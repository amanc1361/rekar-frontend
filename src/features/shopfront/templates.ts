type CardStyle = "bordered" | "flat" | "elevated";
const preset = (value: {
  key: string;
  label: string;
  description: string;
  shell: string;
  header: string;
  main: string;
  grid: string;
  cardTone: Record<CardStyle, string>;
  image: string;
  hero: string;
  heroOverlay: string;
  heroContent: string;
  search: string;
  muted: string;
  footer: string;
  dark?: boolean;
}) => value;

export const STOREFRONT_TEMPLATES = {
  classic: preset({
    key: "classic",
    label: "کلاسیک",
    description: "چیدمان متعادل و آشنا برای بیشتر فروشگاه‌ها",
    shell: "bg-neutral-50 text-neutral-900",
    header: "border-neutral-200 bg-white/90 backdrop-blur",
    main: "max-w-6xl",
    grid: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
    cardTone: {
      bordered: "border border-neutral-200 bg-white",
      flat: "bg-white",
      elevated:
        "border border-neutral-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg",
    },
    image: "",
    hero: "bg-neutral-900 text-white",
    heroOverlay:
      "bg-gradient-to-l from-neutral-950/80 via-neutral-900/35 to-transparent",
    heroContent: "max-w-2xl",
    search: "border-neutral-200 bg-white",
    muted: "text-neutral-500",
    footer: "border-neutral-200 text-neutral-400",
  }),
  minimal: preset({
    key: "minimal",
    label: "مینیمال",
    description: "فضای سفید بیشتر و نمایش ساده برای برندهای مینیمال",
    shell: "bg-white text-neutral-950",
    header: "border-neutral-100 bg-white/95 backdrop-blur",
    main: "max-w-5xl",
    grid: "grid-cols-2 md:grid-cols-3",
    cardTone: {
      bordered: "border border-neutral-100 bg-white",
      flat: "bg-white",
      elevated:
        "bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md",
    },
    image: "rounded-3xl",
    hero: "bg-neutral-100 text-neutral-950",
    heroOverlay: "bg-gradient-to-l from-white/90 via-white/45 to-transparent",
    heroContent: "max-w-xl",
    search: "border-neutral-200 bg-white",
    muted: "text-neutral-500",
    footer: "border-neutral-100 text-neutral-400",
  }),
  showcase: preset({
    key: "showcase",
    label: "ویترینی",
    description: "تصاویر درشت‌تر و ظاهر برجسته برای محصولات تصویری",
    shell: "bg-orange-50/40 text-stone-950",
    header: "border-orange-100 bg-orange-50/90 backdrop-blur",
    main: "max-w-7xl",
    grid: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    cardTone: {
      bordered: "border border-orange-100 bg-white",
      flat: "bg-white",
      elevated:
        "border border-orange-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg",
    },
    image: "",
    hero: "bg-stone-900 text-white",
    heroOverlay:
      "bg-gradient-to-l from-stone-950/85 via-stone-900/30 to-transparent",
    heroContent: "max-w-2xl",
    search: "border-orange-100 bg-white",
    muted: "text-stone-500",
    footer: "border-orange-100 text-stone-400",
  }),
  sonora: preset({
    key: "sonora",
    label: "سونورا",
    description: "طبیعت‌گرا و لایف‌استایل با سبز عمیق",
    shell: "bg-[#f5f5ef] text-[#14241a]",
    header: "border-[#d9e1d6] bg-[#f5f5ef]/90 backdrop-blur",
    main: "max-w-6xl",
    grid: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    cardTone: {
      bordered: "border border-[#d9e1d6] bg-[#f8fff9]",
      flat: "bg-[#f8fff9]",
      elevated:
        "border border-[#d9e1d6] bg-[#f8fff9] shadow-sm transition hover:-translate-y-1 hover:shadow-xl",
    },
    image: "",
    hero: "min-h-[24rem] bg-[#081b12] text-[#f8fff9]",
    heroOverlay:
      "bg-gradient-to-l from-[#081b12]/95 via-[#081b12]/55 to-transparent",
    heroContent: "max-w-xl py-8",
    search: "border-[#d9e1d6] bg-[#f8fff9]",
    muted: "text-[#526259]",
    footer: "border-[#d9e1d6] bg-[#0e281b] text-[#b8c8bd]",
  }),
  stride: preset({
    key: "stride",
    label: "استراید",
    description: "مدرن و گرم برای مد و پوشاک",
    shell: "bg-[#fcfaf6] text-[#1c1a18]",
    header: "border-[#e5dcd2] bg-[#fcfaf6]/95",
    main: "max-w-7xl",
    grid: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
    cardTone: {
      bordered: "border border-[#e5dcd2] bg-white",
      flat: "bg-white",
      elevated:
        "border border-[#e5dcd2] bg-white shadow-[0_12px_35px_rgba(80,45,30,.08)] transition hover:-translate-y-1",
    },
    image: "",
    hero: "bg-[#26221f] text-[#fffaf5]",
    heroOverlay:
      "bg-gradient-to-l from-[#26221f]/90 via-[#26221f]/45 to-transparent",
    heroContent: "max-w-xl",
    search: "border-[#e5dcd2] bg-white",
    muted: "text-[#625952]",
    footer: "border-[#e5dcd2] text-[#625952]",
  }),
  raivaan: preset({
    key: "raivaan",
    label: "رایوان",
    description: "تکنولوژی روشن با سبز کاجی",
    shell: "bg-[#f7f8f3] text-[#17281f]",
    header: "border-[#dfe6db] bg-white",
    main: "max-w-7xl",
    grid: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
    cardTone: {
      bordered: "border border-[#dce5da] bg-white",
      flat: "bg-white",
      elevated:
        "border border-[#dce5da] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg",
    },
    image: "",
    hero: "bg-[#0f2c20] text-white",
    heroOverlay:
      "bg-gradient-to-l from-[#0b1d15]/95 via-[#0b1d15]/50 to-transparent",
    heroContent: "max-w-xl",
    search: "border-[#dfe6db] bg-white shadow-sm",
    muted: "text-[#53645a]",
    footer: "border-[#dfe6db] bg-white text-[#53645a]",
  }),
  taropood: preset({
    key: "taropood",
    label: "تار و پود",
    description: "مجله‌ای و اصیل با طیف شرابی و عاجی",
    shell: "bg-[#f8f5ef] text-[#29211e]",
    header: "border-[#ded4c8] bg-[#f8f5ef]",
    main: "max-w-7xl",
    grid: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
    cardTone: {
      bordered: "border border-[#ded4c8] bg-[#fffcf7]",
      flat: "bg-transparent",
      elevated:
        "border border-[#ded4c8] bg-[#fffcf7] shadow-lg shadow-[#56252a]/5 transition hover:-translate-y-1",
    },
    image: "",
    hero: "min-h-[26rem] bg-[#3d1b21] text-[#f9eddc]",
    heroOverlay:
      "bg-gradient-to-l from-[#3d1b21]/95 via-[#56252a]/55 to-transparent ring-1 ring-inset ring-[#d5ad81]/30",
    heroContent: "max-w-lg py-10",
    search: "border-[#cbbbad] bg-[#fffcf7]",
    muted: "text-[#6e5f57]",
    footer: "border-[#4a3030] bg-[#2e2020] text-[#d8c8b8]",
  }),
  partov: preset({
    key: "partov",
    dark: true,
    label: "پرتو",
    description: "لوکس و تیره با کنتراست طلایی",
    shell: "bg-[#100e0a] text-[#f5efde]",
    header: "border-white/15 bg-[#100e0a]/90 backdrop-blur",
    main: "max-w-7xl",
    grid: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    cardTone: {
      bordered: "border border-white/15 bg-[#191610]",
      flat: "bg-[#191610]",
      elevated:
        "border border-[#f0b74a]/20 bg-[#191610] shadow-xl shadow-black/30 transition hover:-translate-y-1",
    },
    image: "",
    hero: "min-h-[28rem] bg-[#0c0b08] text-[#f5efde]",
    heroOverlay: "bg-gradient-to-l from-black/95 via-black/45 to-transparent",
    heroContent: "max-w-xl py-12",
    search: "border-white/15 bg-[#191610] text-[#f5efde]",
    muted: "text-[#b3a998]",
    footer: "border-white/15 bg-[#0c0b08] text-[#b3a998]",
  }),
  roshan: preset({
    key: "roshan",
    dark: true,
    label: "روشن",
    description: "فناورانه و تیره با تأکید نارنجی",
    shell: "bg-[#090807] text-[#f4ebe0]",
    header: "border-[#302722] bg-[#090807]/95",
    main: "max-w-7xl",
    grid: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
    cardTone: {
      bordered: "border border-[#302722] bg-[#100e0d]",
      flat: "bg-[#100e0d]",
      elevated:
        "border border-[#f39862]/20 bg-[#100e0d] shadow-xl shadow-black/40 transition hover:-translate-y-1",
    },
    image: "",
    hero: "min-h-[27rem] bg-[#100e0d] text-[#fff0e2]",
    heroOverlay:
      "bg-[radial-gradient(ellipse_at_70%_80%,rgba(104,44,24,.75),rgba(16,14,13,.9)_60%)]",
    heroContent: "mx-auto max-w-2xl py-12 text-center",
    search: "border-[#302722] bg-[#100e0d] text-[#f4ebe0]",
    muted: "text-[#b1a69b]",
    footer: "border-[#302722] bg-[#100e0d] text-[#b1a69b]",
  }),
  chaarchob: preset({
    key: "chaarchob",
    label: "چارچوب",
    description: "گرم و معمارانه با قهوه‌ای چوبی",
    shell: "bg-[#f7f4ee] text-[#2a211a]",
    header: "border-[#ded6c9] bg-[#f7f4ee]",
    main: "max-w-7xl",
    grid: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    cardTone: {
      bordered: "border border-[#ded6c9] bg-[#fffcf6]",
      flat: "bg-transparent",
      elevated:
        "border border-[#ded6c9] bg-[#fffcf6] shadow-lg shadow-[#392b20]/10 transition hover:-translate-y-1",
    },
    image: "",
    hero: "min-h-[27rem] bg-[#382417] text-[#fff6e9]",
    heroOverlay:
      "bg-gradient-to-l from-[#180e08]/90 via-[#1a1008]/45 to-transparent",
    heroContent: "max-w-2xl py-10",
    search: "border-[#cfc2b2] bg-[#fffcf6]",
    muted: "text-[#685b4e]",
    footer: "border-[#493a2f] bg-[#2d231b] text-[#dac9b8]",
  }),
} as const;

export type TemplateDesign = {
  layout: keyof typeof STOREFRONT_TEMPLATES;
  density: "compact" | "comfortable" | "spacious";
  radius: "none" | "sm" | "md" | "lg" | "xl";
  header: "solid" | "glass";
  card: CardStyle;
  image_ratio: "square" | "portrait" | "landscape";
  accent_color: string;
};
export type TemplatePackage = {
  schema_version: 1;
  key: string;
  name: string;
  description: string;
  version: number;
  design: TemplateDesign;
  sections: {
    id: "hero" | "search" | "products" | "featured" | "content" | "banner";
    enabled: boolean;
    order: number;
    settings?: {
      title?: string;
      subtitle?: string;
      cta_label?: string;
      cta_url?: string;
      image_url?: string;
    };
  }[];
};
export type StorefrontTemplateKey = keyof typeof STOREFRONT_TEMPLATES;
export const STOREFRONT_TEMPLATE_OPTIONS = Object.values(STOREFRONT_TEMPLATES);
const radiusClasses = {
  none: "",
  sm: "rounded-md",
  md: "rounded-xl",
  lg: "rounded-2xl",
  xl: "rounded-[2rem]",
} as const;
const imageRatios = {
  square: "aspect-square",
  portrait: "aspect-[4/5]",
  landscape: "aspect-[4/3]",
} as const;
const densityGrid = {
  compact: "gap-3",
  comfortable: "gap-4 md:gap-5",
  spacious: "gap-x-6 gap-y-10",
} as const;

export function resolveStorefrontTemplate(
  key?: string | null,
  pkg?: TemplatePackage | null,
) {
  const fallback =
    key && key in STOREFRONT_TEMPLATES
      ? STOREFRONT_TEMPLATES[key as StorefrontTemplateKey]
      : STOREFRONT_TEMPLATES.classic;
  if (!pkg || pkg.schema_version !== 1 || !pkg.design || pkg.key !== key)
    return {
      ...fallback,
      card: `rounded-2xl overflow-hidden ${fallback.cardTone.bordered}`,
      imageRatio: "aspect-square",
      sections: ["hero", "search", "products"] as const,
    };
  const base =
    STOREFRONT_TEMPLATES[pkg.design.layout] ?? STOREFRONT_TEMPLATES.classic;
  const radius = radiusClasses[pkg.design.radius] ?? radiusClasses.lg;
  const sections = [...pkg.sections]
    .filter((item) => item.enabled)
    .sort((a, b) => a.order - b.order)
    .map((item) => item.id);
  const header =
    pkg.design.header === "glass"
      ? base.header
      : base.header.replace(/\/\d+/g, "").replace(/\s*backdrop-blur/g, "");
  return {
    ...base,
    key: pkg.key,
    label: pkg.name,
    description: pkg.description,
    header,
    grid: `${base.grid} ${densityGrid[pkg.design.density] ?? densityGrid.comfortable}`,
    card: `${radius} overflow-hidden ${base.cardTone[pkg.design.card] ?? base.cardTone.bordered}`,
    image:
      pkg.design.radius === "none" ? base.image : `${base.image} ${radius}`,
    imageRatio: imageRatios[pkg.design.image_ratio] ?? imageRatios.square,
    sections: sections.length ? sections : ["products"],
  };
}
