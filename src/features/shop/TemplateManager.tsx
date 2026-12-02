"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  GripVertical,
  Monitor,
  Palette,
  Search,
  Sparkles,
  Smartphone,
  Upload,
} from "lucide-react";
import { Alert, Button, Card, CardContent, Input } from "@/components/ui";
import { MarketplacePackageDialog } from "./MarketplacePackageDialog";
import { resolveStorefrontTemplate } from "@/features/shopfront/templates";
import type { CSSProperties } from "react";
import {
  activateStorefrontTemplateAction,
  deleteStorefrontTemplateAction,
  importStorefrontTemplateAction,
  installMarketplaceCatalogItemAction,
  installMarketplaceTemplateVersionAction,
  restoreStorefrontTemplateVersionAction,
  storefrontTemplateVersionsAction,
  type StorefrontTemplate,
  type StorefrontTemplateVersion,
  type StorefrontMedia,
  type TemplatePackage,
} from "./actions";

const sectionLabels: Record<string,string> = {hero:"بنر اصلی",search:"جست‌وجو",products:"محصولات",featured:"محصولات ویژه",content:"محتوای متنی",banner:"بنر تصویری"};

const defaultPackage = (): TemplatePackage => ({
  schema_version: 1,
  key: "my-template",
  name: "قالب من",
  description: "قالب شخصی‌سازی‌شده فروشگاه",
  version: 1,
  design: {
    layout: "classic",
    density: "comfortable",
    radius: "lg",
    header: "glass",
    card: "bordered",
    image_ratio: "square",
    accent_color: "#15803d",
  },
  sections: [
    { id: "hero", enabled: true, order: 1 },
    { id: "search", enabled: true, order: 2 },
    { id: "products", enabled: true, order: 3 },
  ],
});

export function TemplateManager({
  tenantId,
  activeKey,
  initial,
  initialMedia = [],
}: {
  tenantId: string;
  activeKey: string;
  initial: StorefrontTemplate[];
  initialMedia?: StorefrontMedia[];
}) {
  const [templates, setTemplates] = useState(initial);
  const [active, setActive] = useState(activeKey || "classic");
  const [draft, setDraft] = useState<TemplatePackage | null>(null);
  const [history, setHistory] = useState<{
    templateId: string;
    versions: StorefrontTemplateVersion[];
  } | null>(null);
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">(
    "desktop",
  );
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("all");
  const [details, setDetails] = useState<StorefrontTemplate | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const categories = Array.from(new Set(templates.filter((item) => !item.owned).map((item) => item.category || "general"))).sort();
  const normalizedQuery = catalogQuery.trim().toLocaleLowerCase("fa-IR");
  const visibleTemplates = templates
    .filter((template) => catalogCategory === "all" || (template.category || "general") === catalogCategory)
    .filter((template) => !normalizedQuery || [template.package.name, template.package.description, template.package.key, ...(template.tags ?? [])].join(" ").toLocaleLowerCase("fa-IR").includes(normalizedQuery))
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));

  const install = async (pkg: TemplatePackage) => {
    setBusy("save");
    setMessage(null);
    const result = await importStorefrontTemplateAction(tenantId, pkg);
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setTemplates((current) => {
      const found = current.some(
        (item) => item.package.key === result.data.package.key,
      );
      return found
        ? current.map((item) =>
            item.package.key === result.data.package.key ? result.data : item,
          )
        : [...current, result.data];
    });
    setDraft(null);
    setMessage({
      ok: true,
      text: "پیش‌نویس قالب ذخیره شد؛ تا زمان انتشار، فروشگاه عمومی تغییر نمی‌کند.",
    });
  };
  const importFile = async (file?: File) => {
    if (!file) return;
    setMessage(null);
    if (file.size > 64 * 1024)
      return setMessage({
        ok: false,
        text: "حجم فایل قالب نباید بیشتر از ۶۴ کیلوبایت باشد.",
      });
    try {
      await install(JSON.parse(await file.text()) as TemplatePackage);
    } catch {
      setMessage({ ok: false, text: "فایل انتخاب‌شده JSON معتبر نیست." });
    }
    if (fileRef.current) fileRef.current.value = "";
  };
  const activate = async (template: StorefrontTemplate) => {
    setBusy(template.id);
    setMessage(null);
    const result = await activateStorefrontTemplateAction(
      tenantId,
      template.id,
    );
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setActive(result.data.package.key);
    setTemplates((current) =>
      current.map((item) => (item.id === result.data.id ? result.data : item)),
    );
    setMessage({
      ok: true,
      text: template.has_draft
        ? "پیش‌نویس منتشر شد و اکنون روی فروشگاه فعال است."
        : "قالب فروشگاه فعال شد.",
    });
  };
  const installCatalogVersion = async (template: StorefrontTemplate, versionId: string) => {
    setBusy(`catalog-version-${versionId}`);
    setMessage(null);
    const result = await installMarketplaceTemplateVersionAction(tenantId, template.id, versionId);
    setBusy("");
    if (result.status === "error") return setMessage({ ok: false, text: result.message });
    setTemplates((current) => current.map((item) => item.id === result.data.id ? result.data : item));
    setActive(result.data.package.key);
    setDetails(null);
    setMessage({ ok: true, text: `نسخه ${result.data.installed_version?.toLocaleString("fa-IR")} قالب روی فروشگاه فعال شد.` });
  };
  const installWithDependencies = async (template: StorefrontTemplate) => {
    setBusy(`catalog-install-${template.id}`);
    setMessage(null);
    const result = await installMarketplaceCatalogItemAction(tenantId, "templates", template.id);
    setBusy("");
    if (result.status === "error") return setMessage({ ok: false, text: result.message });
    if (!result.data.template) return setMessage({ ok: false, text: "پاسخ نصب قالب کامل نیست." });
    setTemplates((current) => current.map((item) => item.id === template.id ? result.data.template! : item));
    setActive(result.data.template.package.key);
    setDetails(null);
    setMessage({ ok: true, text: result.data.installed_dependencies.length > 0
      ? `قالب فعال شد و ${result.data.installed_dependencies.length.toLocaleString("fa-IR")} ماژول پیش‌نیاز نیز نصب شد.`
      : "قالب فروشگاه فعال شد." });
  };
  const remove = async (template: StorefrontTemplate) => {
    setBusy(template.id);
    setMessage(null);
    const result = await deleteStorefrontTemplateAction(tenantId, template.id);
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setTemplates((current) =>
      current.filter((item) => item.id !== template.id),
    );
  };
  const exportPackage = (template: StorefrontTemplate) => {
    const blob = new Blob([JSON.stringify(template.package, null, 2)], {
      type: "application/json",
    });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `${template.package.key}-v${template.package.version}.json`;
    anchor.click();
    URL.revokeObjectURL(href);
  };
  const loadHistory = async (template: StorefrontTemplate) => {
    setBusy(`history-${template.id}`);
    setMessage(null);
    const result = await storefrontTemplateVersionsAction(
      tenantId,
      template.id,
    );
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setHistory({ templateId: template.id, versions: result.data });
  };
  const restoreVersion = async (
    templateId: string,
    version: StorefrontTemplateVersion,
  ) => {
    setBusy(`restore-${version.id}`);
    setMessage(null);
    const result = await restoreStorefrontTemplateVersionAction(
      tenantId,
      templateId,
      version.id,
    );
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setTemplates((current) =>
      current.map((item) => (item.id === result.data.id ? result.data : item)),
    );
    setMessage({
      ok: true,
      text: `نسخه ${version.revision.toLocaleString("fa-IR")} به پیش‌نویس برگردانده شد؛ برای اعمال روی سایت آن را منتشر کنید.`,
    });
  };
  const customize = (template?: StorefrontTemplate) => {
    if(template?.package.schema_version===2){ window.location.href=`/tenants/${tenantId}/storefront/design?template=${encodeURIComponent(template.id)}`;return; }
    const source = template?.package ?? defaultPackage();
    setDraft({
      ...source,
      key: template
        ? template.owned
          ? source.key
          : `${source.key}-custom`
        : source.key,
      name: template
        ? template.owned
          ? source.name
          : `${source.name} سفارشی`
        : source.name,
      version: template?.owned ? source.version + 1 : 1,
      design: { ...source.design },
      sections: source.sections.map((section) => ({ ...section })),
    });
  };
  const setDesign = <K extends keyof TemplatePackage["design"]>(
    key: K,
    value: TemplatePackage["design"][K],
  ) =>
    setDraft((current) =>
      current
        ? { ...current, design: { ...current.design, [key]: value } }
        : current,
    );
  const moveSection = (from: number, to: number) =>
    setDraft((current) => {
      if (!current || to < 0 || to >= current.sections.length) return current;
      const sections = [...current.sections].sort((a, b) => a.order - b.order);
      const [moved] = sections.splice(from, 1);
      sections.splice(to, 0, moved);
      return {
        ...current,
        sections: sections.map((section, index) => ({
          ...section,
          order: index + 1,
        })),
      };
    });
  const addSection = (id: TemplatePackage["sections"][number]["id"]) =>
    setDraft((current) =>
      current && !current.sections.some((section) => section.id === id)
        ? {
            ...current,
            sections: [
              ...current.sections,
              {
                id,
                enabled: true,
                order: current.sections.length + 1,
                settings:
                  id === "featured"
                    ? { title: "محصولات ویژه" }
                    : id === "banner"
                      ? { title: "پیشنهاد ویژه", subtitle: "توضیح کوتاه بنر" }
                      : {
                          title: "درباره فروشگاه",
                          subtitle: "متن این بخش را ویرایش کنید",
                        },
              },
            ],
          }
        : current,
    );
  const removeSection = (id: TemplatePackage["sections"][number]["id"]) =>
    setDraft((current) =>
      current
        ? {
            ...current,
            sections: current.sections
              .filter((section) => section.id !== id)
              .map((section, index) => ({ ...section, order: index + 1 })),
          }
        : current,
    );
  const updateSection = (
    id: TemplatePackage["sections"][number]["id"],
    patch: NonNullable<TemplatePackage["sections"][number]["settings"]>,
  ) =>
    setDraft((current) =>
      current
        ? {
            ...current,
            sections: current.sections.map((section) =>
              section.id === id
                ? { ...section, settings: { ...section.settings, ...patch } }
                : section,
            ),
          }
        : current,
    );

  return (
    <>
    <Card>
      <CardContent className="space-y-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Palette
              size={20}
              className="mt-0.5 text-[var(--color-brand-600)]"
            />
            <div>
              <h2 className="font-semibold">قالب‌های فروشگاه</h2>
              <p className="mt-1 text-xs leading-5 text-[var(--text-tertiary)]">
                قالب‌ها package داده‌ای و نسخه‌دار هستند؛ ظاهر و ترتیب بخش‌ها را
                تغییر می‌دهند ولی به کد اجرایی، انبار یا حسابداری دسترسی ندارند.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href={`/tenants/${tenantId}/storefront/design`} className="rounded-lg border px-3 py-2 text-sm">استودیوی طراحی اختصاصی</Link>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => importFile(event.target.files?.[0])}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              iconStart={<Upload size={14} />}
              onClick={() => fileRef.current?.click()}
            >
              Import JSON
            </Button>
            <Button type="button" size="sm" onClick={() => customize()}>
              ساخت قالب شخصی
            </Button>
          </div>
        </div>
        {message && (
          <Alert variant={message.ok ? "success" : "danger"}>
            {message.text}
          </Alert>
        )}
        <div className="rounded-xl border border-[var(--border-secondary)] bg-[var(--bg-secondary)] p-3">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium"><Sparkles size={16} className="text-amber-500" /> کتابخانه قالب‌های آماده</div>
          <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_220px]">
            <label className="relative"><Search size={15} className="absolute right-3 top-3 text-[var(--text-tertiary)]" /><Input className="pr-9" value={catalogQuery} onChange={(event) => setCatalogQuery(event.target.value)} placeholder="جست‌وجو در نام، توضیح یا برچسب قالب" /></label>
            <select value={catalogCategory} onChange={(event) => setCatalogCategory(event.target.value)} className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] px-3 py-2 text-sm"><option value="all">همه دسته‌بندی‌ها</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {visibleTemplates.map((template) => (
            <div
              key={template.id}
              className={`rounded-xl border p-4 ${active === template.package.key ? "border-[var(--color-brand-600)] bg-[var(--color-brand-50)]" : "border-[var(--border-secondary)]"}`}
            >
              {template.preview_image_url && <img src={template.preview_image_url} alt={`پیش‌نمایش ${template.package.name}`} className="mb-3 h-36 w-full rounded-lg border border-[var(--border-secondary)] object-cover" />}
              <TemplatePreview pkg={template.package} />
              <div
                className="mb-3 mt-3 h-2 rounded-full"
                style={{
                  backgroundColor: template.package.design.accent_color,
                }}
              />
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm">{template.package.name}</strong>
                <span className="rounded-full bg-[var(--bg-secondary)] px-2 py-0.5 text-[10px]">
                  {template.source === "builtin"
                    ? "سیستمی"
                    : `v${template.package.version}`}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">{template.featured && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">پیشنهاد ویژه</span>}{template.update_available && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] text-sky-800">نسخه جدید {template.package.version}</span>}{template.compatible === false && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] text-rose-800">نیازمند پیش‌نیاز</span>}<span className="rounded-full bg-[var(--bg-secondary)] px-2 py-0.5 text-[10px]">{template.category || "general"}</span>{(template.tags ?? []).slice(0, 3).map((tag) => <span key={tag} className="rounded-full border border-[var(--border-secondary)] px-2 py-0.5 text-[10px]">{tag}</span>)}</div>
              {template.has_draft && (
                <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800">
                  دارای پیش‌نویس منتشرنشده
                </p>
              )}
              <p className="mt-1 min-h-10 text-xs leading-5 text-[var(--text-tertiary)]">
                {template.package.description}
              </p>
              <p
                className="mt-2 text-[10px] text-[var(--text-tertiary)]"
                dir="ltr"
              >
                {template.package.design.layout} ·{" "}
                {template.package.design.card} ·{" "}
                {template.package.design.image_ratio}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {active === template.package.key && !template.has_draft && !template.update_available ? (
                  <span className="px-2 py-1 text-xs font-medium text-[var(--color-brand-700)]">
                    فعال
                  </span>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    disabled={template.compatible === false}
                    title={template.compatible === false ? template.compatibility_message : undefined}
                    onClick={() => activate(template)}
                    loading={busy === template.id}
                  >
                    {active === template.package.key
                      ? template.update_available ? `به‌روزرسانی از نسخه ${template.installed_version} به ${template.package.version}` : "انتشار تغییرات"
                      : template.has_draft
                        ? "انتشار و فعال‌سازی"
                        : "فعال‌سازی"}
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => customize(template)}
                >
                  {template.owned ? "ویرایش" : "شخصی‌سازی"}
                </Button>
                {!template.owned && <Button type="button" size="sm" variant="ghost" onClick={() => setDetails(template)}>جزئیات و پیش‌نمایش</Button>}
                {template.owned && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => loadHistory(template)}
                    loading={busy === `history-${template.id}`}
                  >
                    تاریخچه
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  iconStart={<Download size={13} />}
                  onClick={() => exportPackage(template)}
                >
                  خروجی
                </Button>
                {template.owned && active !== template.package.key && (
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => remove(template)}
                    loading={busy === template.id}
                  >
                    حذف
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
        {visibleTemplates.length === 0 && <div className="rounded-xl border border-dashed border-[var(--border-secondary)] p-8 text-center text-sm text-[var(--text-tertiary)]">قالبی مطابق جست‌وجوی شما پیدا نشد.</div>}
        {history && (
          <div className="space-y-3 rounded-xl border border-[var(--border-secondary)] p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-medium">تاریخچه انتشار قالب</h3>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setHistory(null)}
              >
                بستن
              </Button>
            </div>
            {history.versions.length === 0 ? (
              <p className="text-xs text-[var(--text-tertiary)]">
                هنوز نسخه‌ای منتشر نشده است.
              </p>
            ) : (
              <div className="space-y-2">
                {history.versions.map((version) => (
                  <div
                    key={version.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[var(--bg-secondary)] p-3"
                  >
                    <div className="text-xs">
                      <strong>
                        بازبینی {version.revision.toLocaleString("fa-IR")}
                      </strong>
                      <span className="mx-2 text-[var(--text-tertiary)]">
                        نسخه بسته{" "}
                        {version.package.version.toLocaleString("fa-IR")}
                      </span>
                      <time className="text-[var(--text-tertiary)]">
                        {new Date(version.published_at).toLocaleString("fa-IR")}
                      </time>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        restoreVersion(history.templateId, version)
                      }
                      loading={busy === `restore-${version.id}`}
                    >
                      بازیابی به پیش‌نویس
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {draft && (
          <div className="space-y-4 rounded-xl border border-[var(--border-secondary)] bg-[var(--bg-secondary)] p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">ویرایش داده‌ای قالب</h3>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setDraft(null)}
              >
                بستن
              </Button>
            </div>
            <div className="flex justify-end gap-1">
              <Button
                type="button"
                size="sm"
                variant={previewMode === "desktop" ? "secondary" : "ghost"}
                onClick={() => setPreviewMode("desktop")}
                iconStart={<Monitor size={14} />}
              >
                دسکتاپ
              </Button>
              <Button
                type="button"
                size="sm"
                variant={previewMode === "mobile" ? "secondary" : "ghost"}
                onClick={() => setPreviewMode("mobile")}
                iconStart={<Smartphone size={14} />}
              >
                موبایل
              </Button>
            </div>
            <TemplatePreview pkg={draft} mode={previewMode} />
            <div className="grid gap-3 md:grid-cols-3">
              <label className="space-y-1 text-xs">
                <span>کلید انگلیسی</span>
                <Input
                  dir="ltr"
                  value={draft.key}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      key: event.target.value.toLowerCase(),
                    })
                  }
                />
              </label>
              <label className="space-y-1 text-xs">
                <span>نام قالب</span>
                <Input
                  value={draft.name}
                  onChange={(event) =>
                    setDraft({ ...draft, name: event.target.value })
                  }
                />
              </label>
              <label className="space-y-1 text-xs">
                <span>نسخه</span>
                <Input
                  type="number"
                  min={1}
                  value={draft.version}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      version: Math.max(1, Number(event.target.value) || 1),
                    })
                  }
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span>توضیحات</span>
              <Input
                value={draft.description}
                onChange={(event) =>
                  setDraft({ ...draft, description: event.target.value })
                }
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <TemplateSelect
                label="چیدمان"
                value={draft.design.layout}
                options={[
                  "classic",
                  "minimal",
                  "showcase",
                  "sonora",
                  "stride",
                  "raivaan",
                  "taropood",
                  "partov",
                  "roshan",
                  "chaarchob",
                ]}
                onChange={(value) =>
                  setDesign(
                    "layout",
                    value as TemplatePackage["design"]["layout"],
                  )
                }
              />
              <TemplateSelect
                label="فاصله"
                value={draft.design.density}
                options={["compact", "comfortable", "spacious"]}
                onChange={(value) =>
                  setDesign(
                    "density",
                    value as TemplatePackage["design"]["density"],
                  )
                }
              />
              <TemplateSelect
                label="گردی"
                value={draft.design.radius}
                options={["none", "sm", "md", "lg", "xl"]}
                onChange={(value) =>
                  setDesign(
                    "radius",
                    value as TemplatePackage["design"]["radius"],
                  )
                }
              />
              <TemplateSelect
                label="هدر"
                value={draft.design.header}
                options={["solid", "glass"]}
                onChange={(value) =>
                  setDesign(
                    "header",
                    value as TemplatePackage["design"]["header"],
                  )
                }
              />
              <TemplateSelect
                label="کارت"
                value={draft.design.card}
                options={["bordered", "flat", "elevated"]}
                onChange={(value) =>
                  setDesign("card", value as TemplatePackage["design"]["card"])
                }
              />
              <TemplateSelect
                label="نسبت تصویر"
                value={draft.design.image_ratio}
                options={["square", "portrait", "landscape"]}
                onChange={(value) =>
                  setDesign(
                    "image_ratio",
                    value as TemplatePackage["design"]["image_ratio"],
                  )
                }
              />
              <label className="space-y-1 text-xs">
                <span>رنگ اصلی</span>
                <Input
                  type="color"
                  value={draft.design.accent_color}
                  onChange={(event) =>
                    setDesign("accent_color", event.target.value)
                  }
                />
              </label>
            </div>
            <fieldset className="space-y-2">
              <legend className="mb-2 text-xs font-medium">
                چیدمان بخش‌ها؛ بکشید یا با فلش جابه‌جا کنید
              </legend>
              {[...draft.sections]
                .sort((a, b) => a.order - b.order)
                .map((section, index) => (
                  <div
                    key={section.id}
                    draggable
                    onDragStart={(event) =>
                      event.dataTransfer.setData("text/plain", String(index))
                    }
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      moveSection(
                        Number(event.dataTransfer.getData("text/plain")),
                        index,
                      );
                    }}
                    className="flex items-center gap-2 rounded-lg border border-[var(--border-secondary)] bg-[var(--bg-primary)] p-2"
                  >
                    <GripVertical
                      size={16}
                      className="cursor-grab text-[var(--text-tertiary)]"
                    />
                    <input
                      type="checkbox"
                      checked={section.enabled}
                      disabled={section.id === "products"}
                      onChange={() =>
                        setDraft({
                          ...draft,
                          sections: draft.sections.map((item) =>
                            item.id === section.id
                              ? { ...item, enabled: !item.enabled }
                              : item,
                          ),
                        })
                      }
                    />
                    <span className="flex-1 text-sm">
                      {
                        sectionLabels[section.id] ?? section.id
                      }
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label="انتقال به بالا"
                      disabled={index === 0}
                      onClick={() => moveSection(index, index - 1)}
                    >
                      <ChevronUp size={15} />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label="انتقال به پایین"
                      disabled={index === draft.sections.length - 1}
                      onClick={() => moveSection(index, index + 1)}
                    >
                      <ChevronDown size={15} />
                    </Button>
                    {!["hero", "search", "products"].includes(section.id) && (
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        onClick={() => removeSection(section.id)}
                      >
                        حذف
                      </Button>
                    )}
                  </div>
                ))}
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <span className="w-full text-xs font-medium">افزودن بخش</span>
              {(
                [
                  ["featured", "محصولات ویژه"],
                  ["content", "محتوای متنی"],
                  ["banner", "بنر تصویری"],
                ] as const
              ).map(([id, label]) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={draft.sections.some((section) => section.id === id)}
                  onClick={() => addSection(id)}
                >
                  + {label}
                </Button>
              ))}
            </div>
            {[...draft.sections]
              .filter((section) =>
                ["hero", "featured", "content", "banner"].includes(section.id),
              )
              .map((section) => (
                <SectionContentEditor
                  key={section.id}
                  section={section}
                  media={initialMedia}
                  onChange={(patch) => updateSection(section.id, patch)}
                />
              ))}
            <Button
              type="button"
              onClick={() => install(draft)}
              loading={busy === "save"}
              disabled={!draft.key.trim() || !draft.name.trim()}
            >
              ذخیره پیش‌نویس
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
    {details && <MarketplacePackageDialog tenantId={tenantId} kind="templates" item={details} preview={<TemplatePreview pkg={details.package} mode="desktop" />} installedVersion={details.installed_version} installingVersion={busy.replace("catalog-version-", "")} primaryLabel={details.compatible === false && (details.missing_dependencies?.length ?? 0) > 0 ? "نصب پیش‌نیازها و فعال‌سازی" : active === details.package.key ? details.update_available ? "به‌روزرسانی به آخرین نسخه" : "قالب فعال است" : "فعال‌سازی قالب"} primaryDisabled={(details.compatible === false && (details.missing_dependencies?.length ?? 0) === 0) || (active === details.package.key && !details.update_available)} primaryLoading={busy === details.id || busy === `catalog-install-${details.id}`} onPrimary={() => { if (details.compatible === false && (details.missing_dependencies?.length ?? 0) > 0) void installWithDependencies(details); else { setDetails(null); void activate(details); } }} onInstallVersion={(versionId) => void installCatalogVersion(details, versionId)} onClose={() => setDetails(null)} />}
    </>
  );
}

function SectionContentEditor({
  section,
  media,
  onChange,
}: {
  section: TemplatePackage["sections"][number];
  media: StorefrontMedia[];
  onChange: (
    patch: NonNullable<TemplatePackage["sections"][number]["settings"]>,
  ) => void;
}) {
  const title =
    sectionLabels[section.id] ?? section.id;
  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-secondary)] p-3">
      <strong className="text-sm">محتوای {title}</strong>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs">
          <span>عنوان</span>
          <Input
            value={section.settings?.title ?? ""}
            placeholder={
              section.id === "hero" ? "خالی = نام فروشگاه" : undefined
            }
            onChange={(event) => onChange({ title: event.target.value })}
          />
        </label>
        <label className="space-y-1 text-xs">
          <span>توضیح</span>
          <Input
            value={section.settings?.subtitle ?? ""}
            placeholder={
              section.id === "hero" ? "خالی = شعار فروشگاه" : undefined
            }
            onChange={(event) => onChange({ subtitle: event.target.value })}
          />
        </label>
        {section.id !== "featured" && (
          <>
            <label className="space-y-1 text-xs">
              <span>متن دکمه</span>
              <Input
                value={section.settings?.cta_label ?? ""}
                onChange={(event) =>
                  onChange({ cta_label: event.target.value })
                }
              />
            </label>
            <label className="space-y-1 text-xs">
              <span>پیوند داخلی یا HTTPS</span>
              <Input
                dir="ltr"
                value={section.settings?.cta_url ?? ""}
                onChange={(event) => onChange({ cta_url: event.target.value })}
              />
            </label>
          </>
        )}
        {section.id === "banner" && (
          <div className="space-y-2 sm:col-span-2">
            {media.length > 0 && (
              <label className="block space-y-1 text-xs">
                <span>انتخاب از کتابخانه رسانه</span>
                <select
                  aria-label="تصویر بنر از کتابخانه"
                  className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] px-3 py-2"
                  value={
                    media.some(
                      (item) => item.large_url === section.settings?.image_url,
                    )
                      ? section.settings?.image_url
                      : ""
                  }
                  onChange={(event) =>
                    onChange({ image_url: event.target.value })
                  }
                >
                  <option value="">انتخاب تصویر</option>
                  {media.map((item) => (
                    <option key={item.id} value={item.large_url}>
                      {item.alt_text || item.original_name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block space-y-1 text-xs">
              <span>یا نشانی داخلی/HTTPS تصویر</span>
              <Input
                dir="ltr"
                value={section.settings?.image_url ?? ""}
                onChange={(event) =>
                  onChange({ image_url: event.target.value })
                }
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}

export function TemplatePreview({
  pkg,
  mode = "desktop",
}: {
  pkg: TemplatePackage;
  mode?: "desktop" | "mobile";
}) {
  if(pkg.schema_version===2) return <div className="rounded-xl border p-5" style={{borderColor:pkg.design.accent_color}}><strong>{pkg.name}</strong><p className="mt-2 text-sm">{pkg.sections.filter(s=>s.enabled).length.toLocaleString("fa-IR")} بخش قابل‌ترکیب</p><p className="mt-2 text-xs">پیش‌نمایش با کالاهای واقعی در استودیوی طراحی</p></div>;
  const template = resolveStorefrontTemplate(pkg.key, pkg);
  const style = { "--shop-accent": pkg.design.accent_color } as CSSProperties;
  return (
    <div
      dir="rtl"
      style={style}
      className={`mx-auto overflow-hidden rounded-lg border border-black/10 transition-all ${mode === "mobile" ? "max-w-[240px]" : "w-full"} ${template.shell}`}
      aria-label={`پیش‌نمایش ${pkg.name}`}
    >
      <div className={`flex h-8 items-center border-b px-3 ${template.header}`}>
        <span
          className="h-2 w-12 rounded-full"
          style={{ backgroundColor: "var(--shop-accent)" }}
        />
        <span className="ms-auto h-2 w-7 rounded-full bg-current opacity-20" />
      </div>
      <div className="space-y-2 p-2">
        {template.sections.map((section) => {
          const settings = pkg.sections.find(
            (item) => item.id === section,
          )?.settings;
          if (section === "hero")
            return (
              <div
                key={section}
                className={`relative h-20 !min-h-0 overflow-hidden rounded-md ${template.hero}`}
              >
                <div className={`absolute inset-0 ${template.heroOverlay}`} />
                <div
                  className={`relative flex h-full items-center px-4 ${template.heroContent}`}
                >
                  <div>
                    <span className="block h-2 w-20 rounded-full bg-current" />
                    <span className="mt-2 block h-1.5 w-14 rounded-full bg-current opacity-50" />
                  </div>
                </div>
              </div>
            );
          if (section === "search")
            return (
              <div
                key={section}
                className={`h-7 rounded-md border ${template.search}`}
              >
                <span className="mx-2 mt-2 block h-1.5 w-1/3 rounded-full bg-current opacity-20" />
              </div>
            );
          if (section === "content" || section === "banner")
            return (
              <div
                key={section}
                className={`relative rounded-md border p-3 ${section === "banner" ? template.hero : template.search}`}
              >
                <span className="block h-2 w-1/3 rounded-full bg-current" />
                <span className="mt-2 block h-1.5 w-2/3 rounded-full bg-current opacity-30" />
                {settings?.cta_label && (
                  <span
                    className="mt-2 block h-4 w-12 rounded-full"
                    style={{ backgroundColor: "var(--shop-accent)" }}
                  />
                )}
              </div>
            );
          return (
            <div key={section} className="space-y-1">
              {section === "featured" && (
                <span className="block h-2 w-20 rounded-full bg-current opacity-60" />
              )}
              <div
                className={`grid ${mode === "mobile" ? "grid-cols-2" : "grid-cols-3"} ${pkg.design.density === "compact" ? "gap-1" : "gap-2"}`}
              >
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className={`overflow-hidden ${template.card}`}
                  >
                    <div className="aspect-[4/3] bg-current opacity-10" />
                    <div className="space-y-1 p-1.5">
                      <span className="block h-1.5 w-3/4 rounded-full bg-current opacity-50" />
                      <span
                        className="block h-1.5 w-1/2 rounded-full"
                        style={{ backgroundColor: "var(--shop-accent)" }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TemplateSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1 text-xs">
      <span>{label}</span>
      <select
        className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
