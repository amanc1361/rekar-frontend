import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TemplateManager } from "./TemplateManager";

const mocks = vi.hoisted(() => ({
  install: vi.fn(),
  activate: vi.fn(),
  remove: vi.fn(),
  versions: vi.fn(),
  restore: vi.fn(),
  guidedInstall: vi.fn(),
  marketplaceVersions: vi.fn(),
}));
vi.mock("./actions", () => ({
  importStorefrontTemplateAction: mocks.install,
  activateStorefrontTemplateAction: mocks.activate,
  deleteStorefrontTemplateAction: mocks.remove,
  storefrontTemplateVersionsAction: mocks.versions,
  restoreStorefrontTemplateVersionAction: mocks.restore,
  installMarketplaceCatalogItemAction: mocks.guidedInstall,
  marketplaceCatalogVersionsAction: mocks.marketplaceVersions,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

mocks.marketplaceVersions.mockResolvedValue({ status: "success", data: [] });

const classic = {
  id: "classic-id",
  source: "builtin" as const,
  owned: false,
  created_at: "2026-11-06T00:00:00Z",
  has_draft: false,
  package: {
    schema_version: 1 as const,
    key: "classic",
    name: "کلاسیک",
    description: "قالب پایه",
    version: 1,
    design: {
      layout: "classic" as const,
      density: "comfortable" as const,
      radius: "lg" as const,
      header: "glass" as const,
      card: "bordered" as const,
      image_ratio: "square" as const,
      accent_color: "#15803d",
    },
    sections: [
      { id: "hero" as const, enabled: true, order: 1 },
      { id: "search" as const, enabled: true, order: 2 },
      { id: "products" as const, enabled: true, order: 3 },
    ],
  },
};

it("installs missing marketplace dependencies and activates the template explicitly", async () => {
  const dependent = {
    ...classic,
    id: "dependent-id",
    compatible: false,
    compatibility_message: "ابتدا ماژول‌های پیش‌نیاز را فعال کنید",
    missing_dependencies: ["product-filter"],
    required_module_keys: ["product-filter"],
    package: { ...classic.package, key: "dependent", name: "قالب وابسته" },
  };
  mocks.guidedInstall.mockResolvedValue({ status: "success", data: {
    kind: "templates",
    installed_dependencies: ["product-filter"],
    template: { ...dependent, compatible: true, missing_dependencies: [], installed_version: 1 },
  } });
  render(<TemplateManager tenantId="tenant-a" activeKey="classic" initial={[classic, dependent]} />);
  fireEvent.click(screen.getAllByRole("button", { name: "جزئیات و پیش‌نمایش" })[1]);
  fireEvent.click(await screen.findByRole("button", { name: "نصب پیش‌نیازها و فعال‌سازی" }));
  await waitFor(() => expect(mocks.guidedInstall).toHaveBeenCalledWith("tenant-a", "templates", "dependent-id"));
  expect(await screen.findByText(/۱ ماژول پیش‌نیاز نیز نصب شد/)).toBeTruthy();
});

it("builds and installs a data-only custom template", async () => {
  mocks.install.mockImplementation(
    async (_tenant: string, pkg: typeof classic.package) => ({
      status: "success",
      data: {
        ...classic,
        id: "custom-id",
        source: "imported",
        owned: true,
        package: pkg,
      },
    }),
  );
  render(
    <TemplateManager
      tenantId="tenant-a"
      activeKey="classic"
      initial={[classic]}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "ساخت قالب شخصی" }));
  fireEvent.change(screen.getByLabelText("کلید انگلیسی"), {
    target: { value: "fashion-modern" },
  });
  fireEvent.change(screen.getByLabelText("نام قالب"), {
    target: { value: "مدرن پوشاک" },
  });
  fireEvent.click(screen.getByRole("button", { name: "ذخیره پیش‌نویس" }));
  await waitFor(() =>
    expect(mocks.install).toHaveBeenCalledWith(
      "tenant-a",
      expect.objectContaining({
        schema_version: 1,
        key: "fashion-modern",
        name: "مدرن پوشاک",
      }),
    ),
  );
  expect(
    await screen.findByText(
      "پیش‌نویس قالب ذخیره شد؛ تا زمان انتشار، فروشگاه عمومی تغییر نمی‌کند.",
    ),
  ).toBeTruthy();
});

it("reorders page sections and preserves products as mandatory", async () => {
  mocks.install.mockImplementation(
    async (_tenant: string, pkg: typeof classic.package) => ({
      status: "success",
      data: { ...classic, id: "custom-id", package: pkg },
    }),
  );
  render(
    <TemplateManager
      tenantId="tenant-a"
      activeKey="classic"
      initial={[classic]}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "ساخت قالب شخصی" }));
  fireEvent.click(
    screen.getAllByRole("button", { name: "انتقال به پایین" })[0],
  );
  fireEvent.click(screen.getByRole("button", { name: "ذخیره پیش‌نویس" }));
  await waitFor(() => expect(mocks.install).toHaveBeenCalled());
  const pkg = mocks.install.mock.calls[0][1] as typeof classic.package;
  expect(
    [...pkg.sections].sort((a, b) => a.order - b.order).map((s) => s.id),
  ).toEqual(["search", "hero", "products"]);
  expect(pkg.sections.find((s) => s.id === "products")?.enabled).toBe(true);
});

it("adds and configures a safe content section", async () => {
  mocks.install.mockImplementation(async (_tenant: string, pkg: unknown) => ({
    status: "success",
    data: { ...classic, id: "content-id", package: pkg },
  }));
  render(
    <TemplateManager
      tenantId="tenant-a"
      activeKey="classic"
      initial={[classic]}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "ساخت قالب شخصی" }));
  fireEvent.click(screen.getByRole("button", { name: "+ محتوای متنی" }));
  const titles = screen.getAllByLabelText("عنوان");
  const subtitles = screen.getAllByLabelText("توضیح");
  fireEvent.change(titles[titles.length - 1], {
    target: { value: "داستان فروشگاه" },
  });
  fireEvent.change(subtitles[subtitles.length - 1], {
    target: { value: "از ریکار تا مشتری" },
  });
  fireEvent.click(screen.getByRole("button", { name: "ذخیره پیش‌نویس" }));
  await waitFor(() => expect(mocks.install).toHaveBeenCalled());
  const pkg = mocks.install.mock.calls[0][1] as {
    sections: { id: string; settings?: { title?: string } }[];
  };
  expect(
    pkg.sections.find((section) => section.id === "content")?.settings?.title,
  ).toBe("داستان فروشگاه");
});

it("uses an optimized media-library image in a banner section", async () => {
  mocks.install.mockImplementation(async (_tenant: string, pkg: unknown) => ({
    status: "success",
    data: { ...classic, id: "banner-id", package: pkg },
  }));
  const media = {
    id: "media-1",
    original_name: "banner.png",
    alt_text: "بنر اصلی",
    thumb_url: "https://cdn.test/thumb.jpg",
    card_url: "https://cdn.test/card.jpg",
    large_url: "https://cdn.test/large.jpg",
    width: 1200,
    height: 800,
    size_bytes: 1000,
    created_at: "2026-11-07T00:00:00Z",
  };
  render(
    <TemplateManager
      tenantId="tenant-a"
      activeKey="classic"
      initial={[classic]}
      initialMedia={[media]}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "ساخت قالب شخصی" }));
  fireEvent.click(screen.getByRole("button", { name: "+ بنر تصویری" }));
  const titles = screen.getAllByLabelText("عنوان");
  fireEvent.change(titles[titles.length - 1], {
    target: { value: "پیشنهاد ویژه" },
  });
  fireEvent.change(screen.getByLabelText("تصویر بنر از کتابخانه"), {
    target: { value: media.large_url },
  });
  fireEvent.click(screen.getByRole("button", { name: "ذخیره پیش‌نویس" }));
  await waitFor(() => expect(mocks.install).toHaveBeenCalled());
  const pkg = mocks.install.mock.calls[0][1] as {
    sections: { id: string; settings?: { image_url?: string } }[];
  };
  expect(
    pkg.sections.find((section) => section.id === "banner")?.settings
      ?.image_url,
  ).toBe(media.large_url);
});

it("publishes an active draft explicitly", async () => {
  const draftTemplate = {
    ...classic,
    id: "custom-id",
    source: "custom" as const,
    owned: true,
    has_draft: true,
    package: {
      ...classic.package,
      key: "my-shop",
      name: "فروشگاه من",
      version: 2,
    },
  };
  mocks.activate.mockResolvedValue({
    status: "success",
    data: { ...draftTemplate, has_draft: false },
  });
  render(
    <TemplateManager
      tenantId="tenant-a"
      activeKey="my-shop"
      initial={[draftTemplate]}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "انتشار تغییرات" }));
  await waitFor(() =>
    expect(mocks.activate).toHaveBeenCalledWith("tenant-a", "custom-id"),
  );
  expect(
    await screen.findByText("پیش‌نویس منتشر شد و اکنون روی فروشگاه فعال است."),
  ).toBeTruthy();
});

it("restores a published revision only as a draft", async () => {
  const owned = {
    ...classic,
    id: "owned-id",
    source: "custom" as const,
    owned: true,
  };
  const version = {
    id: "version-1",
    revision: 1,
    published_at: "2026-11-06T00:00:00Z",
    package: owned.package,
  };
  mocks.versions.mockResolvedValue({ status: "success", data: [version] });
  mocks.restore.mockResolvedValue({
    status: "success",
    data: { ...owned, has_draft: true },
  });
  render(
    <TemplateManager
      tenantId="tenant-a"
      activeKey="classic"
      initial={[owned]}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "تاریخچه" }));
  fireEvent.click(
    await screen.findByRole("button", { name: "بازیابی به پیش‌نویس" }),
  );
  await waitFor(() =>
    expect(mocks.restore).toHaveBeenCalledWith(
      "tenant-a",
      "owned-id",
      "version-1",
    ),
  );
  expect(await screen.findByText(/به پیش‌نویس برگردانده شد/)).toBeTruthy();
});
