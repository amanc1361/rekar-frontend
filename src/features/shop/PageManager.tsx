"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  FileText,
  History,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Alert, Button, Card, CardContent, Input } from "@/components/ui";
import { StorefrontPageBlocks } from "@/features/shopfront/StorefrontPageBlocks";
import { MediaLibrary } from "./MediaLibrary";
import {
  deleteStorefrontPageAction,
  publishStorefrontPageAction,
  restoreStorefrontPageVersionAction,
  saveStorefrontPageAction,
  storefrontPageVersionsAction,
  unpublishStorefrontPageAction,
  type PageBlock,
  type PagePackage,
  type StorefrontPage,
  type StorefrontPageVersion,
  type StorefrontMedia,
} from "./actions";

const emptyPage = (): PagePackage => ({
  schema_version: 1,
  slug: "my-page",
  title: "صفحه جدید",
  meta_title: "",
  meta_description: "",
  blocks: [{ id: "heading", kind: "heading", title: "عنوان صفحه" }],
});

const blockLabel: Record<PageBlock["kind"], string> = {
  heading: "عنوان",
  text: "متن",
  callout: "کادر برجسته",
  cta: "دکمه",
  image: "تصویر",
};

export function PageManager({
  tenantId,
  initial,
  initialMedia = [],
}: {
  tenantId: string;
  initial: StorefrontPage[];
  initialMedia?: StorefrontMedia[];
}) {
  const [pages, setPages] = useState(initial);
  const [draft, setDraft] = useState<PagePackage | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState("");
  const [imageTarget, setImageTarget] = useState<string | null>(null);
  const [history, setHistory] = useState<{
    pageId: string;
    versions: StorefrontPageVersion[];
  } | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const replacePage = (page: StorefrontPage) =>
    setPages((current) =>
      current.some((item) => item.id === page.id)
        ? current.map((item) => (item.id === page.id ? page : item))
        : [...current, page],
    );
  const edit = (page?: StorefrontPage) => {
    const source = page?.package ?? emptyPage();
    setEditingId(page?.id ?? null);
    setImageTarget(null);
    setDraft({
      ...source,
      blocks: source.blocks.map((block) => ({ ...block })),
    });
  };
  const save = async () => {
    if (!draft) return;
    setBusy("save");
    setMessage(null);
    const result = await saveStorefrontPageAction(tenantId, draft);
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    replacePage(result.data);
    setEditingId(result.data.id);
    setDraft(null);
    setImageTarget(null);
    setMessage({
      ok: true,
      text: "پیش‌نویس صفحه ذخیره شد؛ برای نمایش عمومی آن را منتشر کنید.",
    });
  };
  const changeState = async (page: StorefrontPage, publish: boolean) => {
    setBusy(page.id);
    setMessage(null);
    const result = publish
      ? await publishStorefrontPageAction(tenantId, page.id)
      : await unpublishStorefrontPageAction(tenantId, page.id);
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    replacePage(result.data);
    setMessage({
      ok: true,
      text: publish ? "صفحه منتشر شد." : "صفحه از انتشار خارج شد.",
    });
  };
  const remove = async (page: StorefrontPage) => {
    setBusy(page.id);
    setMessage(null);
    const result = await deleteStorefrontPageAction(tenantId, page.id);
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setPages((current) => current.filter((item) => item.id !== page.id));
    if (history?.pageId === page.id) setHistory(null);
  };
  const loadHistory = async (page: StorefrontPage) => {
    if (history?.pageId === page.id) return setHistory(null);
    setBusy(`history-${page.id}`);
    setMessage(null);
    const result = await storefrontPageVersionsAction(tenantId, page.id);
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setHistory({ pageId: page.id, versions: result.data });
  };
  const restoreVersion = async (
    page: StorefrontPage,
    version: StorefrontPageVersion,
  ) => {
    setBusy(`restore-${version.id}`);
    setMessage(null);
    const result = await restoreStorefrontPageVersionAction(
      tenantId,
      page.id,
      version.id,
    );
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    replacePage(result.data);
    setMessage({
      ok: true,
      text: `نسخه ${version.revision} به پیش‌نویس برگردانده شد؛ برای نمایش عمومی باید دوباره منتشر شود.`,
    });
  };
  const updateBlock = (id: string, patch: Partial<PageBlock>) =>
    setDraft((current) =>
      current
        ? {
            ...current,
            blocks: current.blocks.map((block) =>
              block.id === id ? { ...block, ...patch } : block,
            ),
          }
        : current,
    );
  const addBlock = (kind: PageBlock["kind"]) => {
    const id = `block-${Date.now().toString(36)}`;
    const block: PageBlock =
      kind === "heading"
        ? { id, kind, title: "عنوان جدید" }
        : kind === "text"
          ? { id, kind, text: "متن این بخش را بنویسید." }
          : kind === "callout"
            ? { id, kind, title: "نکته", text: "متن کادر برجسته" }
            : kind === "cta"
              ? { id, kind, label: "مشاهده فروشگاه", url: "/" }
              : { id, kind, title: "", image_url: "" };
    setDraft((current) =>
      current ? { ...current, blocks: [...current.blocks, block] } : current,
    );
  };
  const moveBlock = (index: number, offset: number) =>
    setDraft((current) => {
      if (
        !current ||
        index + offset < 0 ||
        index + offset >= current.blocks.length
      )
        return current;
      const blocks = [...current.blocks];
      [blocks[index], blocks[index + offset]] = [
        blocks[index + offset],
        blocks[index],
      ];
      return { ...current, blocks };
    });

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex gap-3">
            <FileText
              size={20}
              className="mt-0.5 text-[var(--color-brand-600)]"
            />
            <div>
              <h2 className="font-semibold">صفحات دلخواه</h2>
              <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                صفحه‌های داده‌ای و امن با پیش‌نویس و انتشار صریح؛ بدون HTML یا
                JavaScript.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            iconStart={<Plus size={14} />}
            onClick={() => edit()}
          >
            صفحه جدید
          </Button>
        </div>
        {message && (
          <Alert variant={message.ok ? "success" : "danger"}>
            {message.text}
          </Alert>
        )}
        <MediaLibrary
          tenantId={tenantId}
          initial={initialMedia}
          canSelect={Boolean(imageTarget)}
          onSelect={(media) => {
            if (!imageTarget) return;
            updateBlock(imageTarget, {
              image_url: media.large_url,
              title: media.alt_text,
            });
            setImageTarget(null);
            setMessage({
              ok: true,
              text: "تصویر از کتابخانه در بلوک صفحه قرار گرفت.",
            });
          }}
        />
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {pages.map((page) => (
            <div
              key={page.id}
              className="rounded-xl border border-[var(--border-secondary)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <strong>{page.package.title}</strong>
                <span
                  className={`rounded-full px-2 py-1 text-[10px] ${page.is_published ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-600"}`}
                >
                  {page.is_published ? "منتشرشده" : "پیش‌نویس"}
                </span>
              </div>
              <code
                className="mt-2 block text-xs text-[var(--text-tertiary)]"
                dir="ltr"
              >
                /p/{page.package.slug}
              </code>
              {page.has_draft && (
                <p className="mt-2 text-xs text-amber-700">
                  دارای تغییرات منتشرنشده
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => edit(page)}
                >
                  ویرایش
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  iconStart={<History size={13} />}
                  onClick={() => loadHistory(page)}
                  loading={busy === `history-${page.id}`}
                >
                  تاریخچه
                </Button>
                {page.has_draft || !page.is_published ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => changeState(page, true)}
                    loading={busy === page.id}
                  >
                    انتشار
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => changeState(page, false)}
                    loading={busy === page.id}
                  >
                    لغو انتشار
                  </Button>
                )}
                {!page.is_published && (
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => remove(page)}
                    loading={busy === page.id}
                  >
                    حذف
                  </Button>
                )}
              </div>
              {history?.pageId === page.id && (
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
                        نسخه {version.revision} ·{" "}
                        {new Date(version.published_at).toLocaleDateString(
                          "fa-IR",
                        )}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        iconStart={<RotateCcw size={13} />}
                        onClick={() => restoreVersion(page, version)}
                        loading={busy === `restore-${version.id}`}
                      >
                        بازگردانی
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        {draft && (
          <div className="space-y-4 rounded-xl border border-[var(--border-secondary)] bg-[var(--bg-secondary)] p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">
                {editingId ? "ویرایش صفحه" : "ساخت صفحه"}
              </h3>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDraft(null);
                  setImageTarget(null);
                }}
              >
                بستن
              </Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span>عنوان صفحه</span>
                <Input
                  aria-label="عنوان صفحه"
                  value={draft.title}
                  onChange={(event) =>
                    setDraft({ ...draft, title: event.target.value })
                  }
                />
              </label>
              <label className="space-y-1 text-xs">
                <span>شناسه انگلیسی صفحه</span>
                <Input
                  aria-label="شناسه انگلیسی صفحه"
                  dir="ltr"
                  disabled={Boolean(editingId)}
                  value={draft.slug}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      slug: event.target.value.toLowerCase(),
                    })
                  }
                />
              </label>
              <label className="space-y-1 text-xs">
                <span>عنوان SEO</span>
                <Input
                  value={draft.meta_title ?? ""}
                  onChange={(event) =>
                    setDraft({ ...draft, meta_title: event.target.value })
                  }
                />
              </label>
              <label className="space-y-1 text-xs">
                <span>توضیحات SEO</span>
                <Input
                  value={draft.meta_description ?? ""}
                  onChange={(event) =>
                    setDraft({ ...draft, meta_description: event.target.value })
                  }
                />
              </label>
            </div>
            <div className="rounded-xl border border-dashed border-[var(--border-secondary)] bg-[var(--bg-primary)] p-4">
              <StorefrontPageBlocks page={draft} base="" />
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="w-full text-xs font-medium">افزودن بلوک</span>
              {(["heading", "text", "callout", "cta", "image"] as const).map(
                (kind) => (
                  <Button
                    key={kind}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => addBlock(kind)}
                  >
                    + {blockLabel[kind]}
                  </Button>
                ),
              )}
            </div>
            <div className="space-y-3">
              {draft.blocks.map((block, index) => (
                <div
                  key={block.id}
                  className="space-y-3 rounded-xl border border-[var(--border-secondary)] bg-[var(--bg-primary)] p-3"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-sm">
                      {blockLabel[block.kind]}
                    </strong>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label="انتقال بلوک به بالا"
                        disabled={index === 0}
                        onClick={() => moveBlock(index, -1)}
                      >
                        <ArrowUp size={14} />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label="انتقال بلوک به پایین"
                        disabled={index === draft.blocks.length - 1}
                        onClick={() => moveBlock(index, 1)}
                      >
                        <ArrowDown size={14} />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label="حذف بلوک"
                        disabled={draft.blocks.length === 1}
                        onClick={() => {
                          setDraft({
                            ...draft,
                            blocks: draft.blocks.filter(
                              (item) => item.id !== block.id,
                            ),
                          });
                          if (imageTarget === block.id) setImageTarget(null);
                        }}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                  {(block.kind === "heading" ||
                    block.kind === "callout" ||
                    block.kind === "image") && (
                    <Input
                      aria-label={`عنوان بلوک ${index + 1}`}
                      value={block.title ?? ""}
                      placeholder="عنوان"
                      onChange={(event) =>
                        updateBlock(block.id, { title: event.target.value })
                      }
                    />
                  )}
                  {(block.kind === "text" || block.kind === "callout") && (
                    <textarea
                      aria-label={`متن بلوک ${index + 1}`}
                      value={block.text ?? ""}
                      rows={4}
                      className="w-full resize-y rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] p-3 text-sm"
                      onChange={(event) =>
                        updateBlock(block.id, { text: event.target.value })
                      }
                    />
                  )}
                  {block.kind === "cta" && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input
                        aria-label={`متن دکمه ${index + 1}`}
                        value={block.label ?? ""}
                        onChange={(event) =>
                          updateBlock(block.id, { label: event.target.value })
                        }
                      />
                      <Input
                        aria-label={`پیوند دکمه ${index + 1}`}
                        dir="ltr"
                        value={block.url ?? ""}
                        onChange={(event) =>
                          updateBlock(block.id, { url: event.target.value })
                        }
                      />
                    </div>
                  )}
                  {block.kind === "image" && (
                    <div className="flex flex-wrap gap-2">
                      <Input
                        aria-label={`نشانی تصویر ${index + 1}`}
                        className="min-w-60 flex-1"
                        dir="ltr"
                        value={block.image_url ?? ""}
                        onChange={(event) =>
                          updateBlock(block.id, {
                            image_url: event.target.value,
                          })
                        }
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          imageTarget === block.id ? "primary" : "outline"
                        }
                        onClick={() =>
                          setImageTarget(
                            imageTarget === block.id ? null : block.id,
                          )
                        }
                      >
                        انتخاب از کتابخانه
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <Button
              type="button"
              onClick={save}
              loading={busy === "save"}
              disabled={!draft.title.trim() || !draft.slug.trim()}
            >
              ذخیره پیش‌نویس صفحه
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
