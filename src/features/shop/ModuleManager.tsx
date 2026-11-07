"use client";

import { useRef, useState } from "react";
import { Download, History, Plus, RotateCcw, Search, Sparkles, Upload } from "lucide-react";
import { Alert, Button, Card, CardContent, Input } from "@/components/ui";
import { MarketplacePackageDialog } from "./MarketplacePackageDialog";
import {
  deleteStorefrontModuleAction,
  importStorefrontModuleAction,
  installMarketplaceCatalogItemAction,
  installMarketplaceModuleVersionAction,
  publishStorefrontModuleAction,
  restoreStorefrontModuleVersionAction,
  setStorefrontModuleStateAction,
  storefrontModuleVersionsAction,
  type ModulePackage,
  type StorefrontModule,
  type StorefrontModuleVersion,
} from "./actions";

type Draft = ModulePackage;
const defaults = (kind: ModulePackage["kind"] = "announcement"): Draft => ({
  schema_version: 1,
  key: `my-${kind}`,
  name:
    kind === "announcement"
      ? "نوار اعلان"
      : kind === "benefits"
        ? "مزیت‌های فروشگاه"
        : "دکمه تماس",
  description: "",
  version: 1,
  slot: kind === "contact" ? "floating" : "before_catalog",
  kind,
  config:
    kind === "announcement"
      ? {
          text: "ارسال رایگان برای خریدهای منتخب",
          link: "/",
          background_color: "#111827",
          text_color: "#ffffff",
        }
      : kind === "contact"
        ? { label: "تماس با ما", url: "tel:02100000000", icon: "phone" }
        : {
            items: [
              {
                title: "ارسال سریع",
                text: "ارسال مطمئن سفارش‌ها",
                icon: "truck",
              },
              {
                title: "خرید امن",
                text: "پرداخت و خرید مطمئن",
                icon: "shield",
              },
            ],
          },
});

export function ModuleManager({
  tenantId,
  initial,
}: {
  tenantId: string;
  initial: StorefrontModule[];
}) {
  const [items, setItems] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState("");
  const [history, setHistory] = useState<{
    moduleId: string;
    versions: StorefrontModuleVersion[];
  } | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("all");
  const [details, setDetails] = useState<StorefrontModule | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const categories = Array.from(new Set(items.filter((item) => !item.owned).map((item) => item.category || "general"))).sort();
  const normalizedQuery = catalogQuery.trim().toLocaleLowerCase("fa-IR");
  const visibleItems = items
    .filter((item) => catalogCategory === "all" || (item.category || "general") === catalogCategory)
    .filter((item) => !normalizedQuery || [item.package.name, item.package.description, item.package.key, ...(item.tags ?? [])].join(" ").toLocaleLowerCase("fa-IR").includes(normalizedQuery))
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  const install = async (pkg: Draft) => {
    setBusy("save");
    setMessage(null);
    const r = await importStorefrontModuleAction(tenantId, pkg);
    setBusy("");
    if (r.status === "error") {
      setMessage({ ok: false, text: r.message });
      return;
    }
    setItems((all) => [
      ...all.filter((x) => x.package.key !== r.data.package.key),
      r.data,
    ]);
    setDraft(null);
    setMessage({
      ok: true,
      text: "پیش‌نویس ماژول ذخیره شد؛ برای اثر روی فروشگاه آن را منتشر کنید.",
    });
  };
  const publish = async (item: StorefrontModule) => {
    setBusy(`publish-${item.id}`);
    setMessage(null);
    const result = await publishStorefrontModuleAction(tenantId, item.id);
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setItems((all) =>
      all.map((current) => (current.id === item.id ? result.data : current)),
    );
    setMessage({
      ok: true,
      text: "پیش‌نویس ماژول منتشر شد؛ اکنون می‌توانید آن را فعال کنید.",
    });
  };
  const loadHistory = async (item: StorefrontModule) => {
    if (history?.moduleId === item.id) return setHistory(null);
    setBusy(`history-${item.id}`);
    const result = await storefrontModuleVersionsAction(tenantId, item.id);
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setHistory({ moduleId: item.id, versions: result.data });
  };
  const restore = async (
    item: StorefrontModule,
    version: StorefrontModuleVersion,
  ) => {
    setBusy(`restore-${version.id}`);
    const result = await restoreStorefrontModuleVersionAction(
      tenantId,
      item.id,
      version.id,
    );
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setItems((all) =>
      all.map((current) => (current.id === item.id ? result.data : current)),
    );
    setMessage({
      ok: true,
      text: `نسخه ${version.revision} به پیش‌نویس برگشت؛ برای اعمال عمومی باید منتشر شود.`,
    });
  };
  const update = async (
    item: StorefrontModule,
    enabled: boolean,
    order = item.sort_order,
  ) => {
    setBusy(item.id);
    const r = await setStorefrontModuleStateAction(
      tenantId,
      item.id,
      enabled,
      order,
    );
    setBusy("");
    if (r.status === "error") {
      setMessage({ ok: false, text: r.message });
      return;
    }
    setItems((all) => all.map((x) => (x.id === item.id ? r.data : x)));
    setMessage({
      ok: true,
      text: enabled ? "ماژول فعال شد." : "ماژول غیرفعال شد.",
    });
  };
  const installCatalogVersion = async (item: StorefrontModule, versionId: string) => {
    setBusy(`catalog-version-${versionId}`);
    setMessage(null);
    const result = await installMarketplaceModuleVersionAction(tenantId, item.id, versionId);
    setBusy("");
    if (result.status === "error") return setMessage({ ok: false, text: result.message });
    setItems((all) => all.map((current) => current.id === result.data.id ? result.data : current));
    setDetails(null);
    setMessage({ ok: true, text: `نسخه ${result.data.installed_version?.toLocaleString("fa-IR")} ماژول فعال شد.` });
  };
  const installWithDependencies = async (item: StorefrontModule) => {
    setBusy(`catalog-install-${item.id}`);
    setMessage(null);
    const result = await installMarketplaceCatalogItemAction(tenantId, "modules", item.id);
    setBusy("");
    if (result.status === "error") return setMessage({ ok: false, text: result.message });
    if (!result.data.module) return setMessage({ ok: false, text: "پاسخ نصب ماژول کامل نیست." });
    const enabledKeys = new Set(result.data.installed_dependencies);
    setItems((all) => all.map((current) => current.id === item.id
      ? result.data.module!
      : enabledKeys.has(current.package.key) ? { ...current, enabled: true, compatible: true, compatibility_message: undefined, missing_dependencies: [] } : current));
    setDetails(null);
    setMessage({ ok: true, text: result.data.installed_dependencies.length > 0
      ? `ماژول فعال شد و ${result.data.installed_dependencies.length.toLocaleString("fa-IR")} پیش‌نیاز نیز نصب شد.`
      : "ماژول فعال شد." });
  };
  const importFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 65536) {
      setMessage({ ok: false, text: "حجم فایل حداکثر ۶۴ کیلوبایت است." });
      return;
    }
    try {
      await install(JSON.parse(await file.text()) as Draft);
    } catch {
      setMessage({ ok: false, text: "فایل JSON معتبر نیست." });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };
  const remove = async (item: StorefrontModule) => {
    setBusy(item.id);
    const r = await deleteStorefrontModuleAction(tenantId, item.id);
    setBusy("");
    if (r.status === "error") {
      setMessage({ ok: false, text: r.message });
      return;
    }
    setItems((all) => all.filter((x) => x.id !== item.id));
    if (history?.moduleId === item.id) setHistory(null);
  };
  const download = (pkg: ModulePackage) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(pkg, null, 2)], { type: "application/json" }),
    );
    a.download = `${pkg.key}.rekar-module.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const edit = (item: StorefrontModule) =>
    setDraft({
      ...item.package,
      key: item.owned ? item.package.key : `${item.package.key}-custom`,
      name: item.owned ? item.package.name : `${item.package.name} سفارشی`,
      version: item.owned ? item.package.version + 1 : 1,
      config: JSON.parse(JSON.stringify(item.package.config)) as Record<
        string,
        unknown
      >,
    });
  const config = (patch: Record<string, unknown>) =>
    setDraft((current) =>
      current
        ? { ...current, config: { ...current.config, ...patch } }
        : current,
    );
  return (
    <>
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">ماژول‌های فروشگاه</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              ساخت بصری یا ایمپورت بسته داده‌محور امن
            </p>
          </div>
          <div className="flex gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void importFile(e.target.files?.[0])}
            />
            <Button
              type="button"
              variant="outline"
              disabled={!!busy}
              onClick={() => fileRef.current?.click()}
              iconStart={<Upload size={16} />}
            >
              ایمپورت
            </Button>
            <Button
              type="button"
              onClick={() => setDraft(defaults())}
              iconStart={<Plus size={16} />}
            >
              ساخت ماژول
            </Button>
          </div>
        </div>
        {message && (
          <Alert variant={message.ok ? "success" : "danger"}>
            {message.text}
          </Alert>
        )}
        <div className="rounded-xl border border-[var(--border-secondary)] bg-[var(--bg-secondary)] p-3">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium"><Sparkles size={16} className="text-amber-500" /> کتابخانه ماژول‌های آماده</div>
          <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_220px]"><label className="relative"><Search size={15} className="absolute right-3 top-3 text-[var(--text-tertiary)]" /><Input className="pr-9" value={catalogQuery} onChange={(event) => setCatalogQuery(event.target.value)} placeholder="جست‌وجو در نام، توضیح یا برچسب ماژول" /></label><select value={catalogCategory} onChange={(event) => setCatalogCategory(event.target.value)} className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] px-3 py-2 text-sm"><option value="all">همه دسته‌بندی‌ها</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></div>
        </div>
        {draft && (
          <div className="space-y-4 rounded-xl border border-[var(--border-secondary)] bg-[var(--bg-secondary)] p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">ویرایشگر بصری ماژول</h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDraft(null)}
              >
                بستن
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="کلید انگلیسی">
                <Input
                  dir="ltr"
                  value={draft.key}
                  onChange={(e) =>
                    setDraft({ ...draft, key: e.target.value.toLowerCase() })
                  }
                />
              </Field>
              <Field label="نام">
                <Input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </Field>
              <Field label="نوع">
                <select
                  className="h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3"
                  value={draft.kind}
                  onChange={(e) =>
                    setDraft(defaults(e.target.value as ModulePackage["kind"]))
                  }
                >
                  <option value="announcement">نوار اعلان</option>
                  <option value="benefits">مزیت‌ها</option>
                  <option value="contact">دکمه تماس</option>
                </select>
              </Field>
              <Field label="محل نمایش">
                <select
                  disabled={draft.kind === "contact"}
                  className="h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3"
                  value={draft.slot}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      slot: e.target.value as ModulePackage["slot"],
                    })
                  }
                >
                  <option value="before_catalog">قبل محصولات</option>
                  <option value="after_catalog">بعد محصولات</option>
                  <option value="floating">شناور</option>
                </select>
              </Field>
            </div>
            {draft.kind === "announcement" && (
              <AnnouncementEditor config={draft.config} set={config} />
            )}{" "}
            {draft.kind === "contact" && (
              <ContactEditor config={draft.config} set={config} />
            )}{" "}
            {draft.kind === "benefits" && (
              <BenefitsEditor config={draft.config} set={config} />
            )}
            <ModulePreview pkg={draft} />
            <Button
              type="button"
              loading={busy === "save"}
              disabled={!draft.key.trim() || !draft.name.trim()}
              onClick={() => void install(draft)}
            >
              ذخیره پیش‌نویس
            </Button>
          </div>
        )}
        <div className="space-y-3">
          {items.length === 0 && (
            <p className="text-sm text-[var(--text-secondary)]">
              هنوز ماژولی نصب نشده است.
            </p>
          )}
          {visibleItems.map((item) => (
            <div key={item.id} className="rounded-xl border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 gap-3">
                  {item.preview_image_url && <img src={item.preview_image_url} alt={`پیش‌نمایش ${item.package.name}`} className="h-20 w-28 shrink-0 rounded-lg border border-[var(--border-secondary)] object-cover" />}
                  <div>
                  <div className="flex items-center gap-2">
                    <strong>{item.package.name}</strong>
                    {item.enabled && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">
                        فعال
                      </span>
                    )}
                    {item.has_draft && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                        تغییرات منتشرنشده
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {item.package.description || item.package.kind} · نسخه{" "}
                    {item.package.version.toLocaleString("fa-IR")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">{item.featured && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">پیشنهاد ویژه</span>}{item.update_available && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] text-sky-800">نسخه جدید {item.package.version}</span>}{item.compatible === false && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] text-rose-800">نیازمند پیش‌نیاز</span>}{(item.required_by?.length ?? 0) > 0 && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] text-violet-800">پیش‌نیاز {item.required_by?.length.toLocaleString("fa-IR")} بسته</span>}<span className="rounded-full bg-[var(--bg-secondary)] px-2 py-0.5 text-[10px]">{item.category || "general"}</span>{(item.tags ?? []).slice(0, 3).map((tag) => <span key={tag} className="rounded-full border border-[var(--border-secondary)] px-2 py-0.5 text-[10px]">{tag}</span>)}</div>
                  {(item.required_by?.length ?? 0) > 0 && <p className="mt-2 text-xs text-violet-700">مورد استفاده در {item.required_by?.join(" و ")}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Input
                    aria-label="ترتیب نمایش"
                    type="number"
                    min={0}
                    max={100}
                    className="w-20"
                    value={item.sort_order}
                    onChange={(e) =>
                      setItems((all) =>
                        all.map((x) =>
                          x.id === item.id
                            ? { ...x, sort_order: Number(e.target.value) }
                            : x,
                        ),
                      )
                    }
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => edit(item)}
                  >
                    {item.owned ? "ویرایش" : "شخصی‌سازی"}
                  </Button>
                  {!item.owned && <Button type="button" variant="ghost" onClick={() => setDetails(item)}>جزئیات و پیش‌نمایش</Button>}
                  {item.owned && item.has_draft && (
                    <Button
                      type="button"
                      loading={busy === `publish-${item.id}`}
                      onClick={() => void publish(item)}
                    >
                      انتشار پیش‌نویس
                    </Button>
                  )}
                  {item.owned && (
                    <Button
                      type="button"
                      variant="outline"
                      iconStart={<History size={14} />}
                      loading={busy === `history-${item.id}`}
                      onClick={() => void loadHistory(item)}
                    >
                      تاریخچه
                    </Button>
                  )}
                  {!item.owned && item.enabled && item.update_available && <Button type="button" disabled={item.compatible === false} title={item.compatible === false ? item.compatibility_message : undefined} onClick={() => void update(item, true)} loading={busy === item.id}>به‌روزرسانی به نسخه {item.package.version}</Button>}
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={
                      busy === item.id || (!item.enabled && item.has_draft) || (!item.enabled && item.compatible === false) || (item.enabled && (item.required_by?.length ?? 0) > 0)
                    }
                    title={
                      !item.enabled && item.has_draft
                        ? "ابتدا پیش‌نویس را منتشر کنید"
                        : !item.enabled && item.compatible === false
                          ? item.compatibility_message
                          : item.enabled && (item.required_by?.length ?? 0) > 0
                            ? `پیش‌نیاز ${item.required_by?.join(" و ")} است`
                          : undefined
                    }
                    onClick={() => void update(item, !item.enabled)}
                  >
                    {item.enabled ? "غیرفعال‌کردن" : "فعال‌کردن"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => download(item.package)}
                    aria-label="خروجی JSON"
                  >
                    <Download size={16} />
                  </Button>
                  {item.owned && (
                    <Button
                      type="button"
                      variant="danger"
                      disabled={busy === item.id || item.enabled}
                      onClick={() => void remove(item)}
                    >
                      حذف
                    </Button>
                  )}
                </div>
              </div>
              {history?.moduleId === item.id && (
                <div className="mt-3 space-y-2 border-t border-[var(--border-secondary)] pt-3">
                  {history.versions.length === 0 && (
                    <p className="text-xs text-[var(--text-tertiary)]">
                      هنوز نسخه منتشرشده‌ای وجود ندارد.
                    </p>
                  )}
                  {history.versions.map((version) => (
                    <div
                      key={version.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-secondary)] p-2 text-xs"
                    >
                      <span>
                        نسخه {version.revision} · بسته{" "}
                        {version.package.version.toLocaleString("fa-IR")}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        iconStart={<RotateCcw size={13} />}
                        loading={busy === `restore-${version.id}`}
                        onClick={() => void restore(item, version)}
                      >
                        بازیابی به پیش‌نویس
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {visibleItems.length === 0 && <p className="rounded-xl border border-dashed border-[var(--border-secondary)] p-8 text-center text-sm text-[var(--text-tertiary)]">ماژولی مطابق جست‌وجوی شما پیدا نشد.</p>}
        </div>
      </CardContent>
    </Card>
    {details && <MarketplacePackageDialog tenantId={tenantId} kind="modules" item={details} preview={<ModulePreview pkg={details.package} />} installedVersion={details.installed_version} installingVersion={busy.replace("catalog-version-", "")} primaryLabel={details.compatible === false && (details.missing_dependencies?.length ?? 0) > 0 ? "نصب پیش‌نیازها و فعال‌سازی" : details.enabled ? details.update_available ? "به‌روزرسانی به آخرین نسخه" : "ماژول فعال است" : "فعال‌سازی ماژول"} primaryDisabled={(details.compatible === false && (details.missing_dependencies?.length ?? 0) === 0) || (details.enabled && !details.update_available)} primaryLoading={busy === details.id || busy === `catalog-install-${details.id}`} onPrimary={() => { if (details.compatible === false && (details.missing_dependencies?.length ?? 0) > 0) void installWithDependencies(details); else { setDetails(null); void update(details, true); } }} onInstallVersion={(versionId) => void installCatalogVersion(details, versionId)} onClose={() => setDetails(null)} />}
    </>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="space-y-1 text-xs">
      <span>{label}</span>
      {children}
    </label>
  );
}
function AnnouncementEditor({
  config,
  set,
}: {
  config: Record<string, unknown>;
  set: (v: Record<string, unknown>) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="متن اعلان">
        <Input
          value={String(config.text ?? "")}
          onChange={(e) => set({ text: e.target.value })}
        />
      </Field>
      <Field label="پیوند داخلی یا HTTPS">
        <Input
          dir="ltr"
          value={String(config.link ?? "")}
          onChange={(e) => set({ link: e.target.value })}
        />
      </Field>
      <Field label="رنگ پس‌زمینه">
        <Input
          type="color"
          value={String(config.background_color ?? "#111827")}
          onChange={(e) => set({ background_color: e.target.value })}
        />
      </Field>
      <Field label="رنگ متن">
        <Input
          type="color"
          value={String(config.text_color ?? "#ffffff")}
          onChange={(e) => set({ text_color: e.target.value })}
        />
      </Field>
    </div>
  );
}
function ContactEditor({
  config,
  set,
}: {
  config: Record<string, unknown>;
  set: (v: Record<string, unknown>) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Field label="عنوان دکمه">
        <Input
          value={String(config.label ?? "")}
          onChange={(e) => set({ label: e.target.value })}
        />
      </Field>
      <Field label="نشانی HTTPS یا tel">
        <Input
          dir="ltr"
          value={String(config.url ?? "")}
          onChange={(e) => set({ url: e.target.value })}
        />
      </Field>
      <Field label="آیکن">
        <select
          className="h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3"
          value={String(config.icon ?? "phone")}
          onChange={(e) => set({ icon: e.target.value })}
        >
          <option value="phone">تلفن</option>
          <option value="message">پیام</option>
        </select>
      </Field>
    </div>
  );
}
function BenefitsEditor({
  config,
  set,
}: {
  config: Record<string, unknown>;
  set: (v: Record<string, unknown>) => void;
}) {
  const items =
    (config.items as { title: string; text: string; icon: string }[]) ?? [];
  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div
          key={index}
          className="grid gap-2 rounded-lg border p-3 sm:grid-cols-3"
        >
          <Input
            aria-label={`عنوان مزیت ${index + 1}`}
            value={item.title}
            onChange={(e) =>
              set({
                items: items.map((x, i) =>
                  i === index ? { ...x, title: e.target.value } : x,
                ),
              })
            }
          />
          <Input
            aria-label={`توضیح مزیت ${index + 1}`}
            value={item.text}
            onChange={(e) =>
              set({
                items: items.map((x, i) =>
                  i === index ? { ...x, text: e.target.value } : x,
                ),
              })
            }
          />
          <select
            className="h-10 rounded-md border bg-[var(--bg-primary)] px-3"
            value={item.icon}
            onChange={(e) =>
              set({
                items: items.map((x, i) =>
                  i === index ? { ...x, icon: e.target.value } : x,
                ),
              })
            }
          >
            <option value="truck">ارسال</option>
            <option value="shield">امنیت</option>
            <option value="headphones">پشتیبانی</option>
            <option value="refresh">بازگشت</option>
            <option value="star">ستاره</option>
          </select>
        </div>
      ))}
    </div>
  );
}
export function ModulePreview({ pkg }: { pkg: Draft }) {
  if (pkg.kind === "announcement")
    return (
      <div
        className="rounded-lg px-4 py-3 text-center text-sm"
        style={{
          backgroundColor: String(pkg.config.background_color),
          color: String(pkg.config.text_color),
        }}
      >
        {String(pkg.config.text)}
      </div>
    );
  if (pkg.kind === "contact")
    return (
      <div className="flex justify-end">
        <span className="rounded-full bg-[var(--color-brand-600)] px-5 py-3 text-sm text-white">
          {String(pkg.config.label)}
        </span>
      </div>
    );
  const items = (pkg.config.items as { title: string; text: string }[]) ?? [];
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {items.map((item, index) => (
        <div
          key={index}
          className="rounded-xl border bg-[var(--bg-primary)] p-3"
        >
          <strong className="text-sm">{item.title}</strong>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {item.text}
          </p>
        </div>
      ))}
    </div>
  );
}
