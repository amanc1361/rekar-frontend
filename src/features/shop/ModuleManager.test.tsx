import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ModuleManager } from "./ModuleManager";

const mocks = vi.hoisted(() => ({
  install: vi.fn(),
  state: vi.fn(),
  remove: vi.fn(),
  publish: vi.fn(),
  versions: vi.fn(),
  restore: vi.fn(),
  guidedInstall: vi.fn(),
}));
vi.mock("./actions", () => ({
  importStorefrontModuleAction: mocks.install,
  setStorefrontModuleStateAction: mocks.state,
  deleteStorefrontModuleAction: mocks.remove,
  publishStorefrontModuleAction: mocks.publish,
  storefrontModuleVersionsAction: mocks.versions,
  restoreStorefrontModuleVersionAction: mocks.restore,
  installMarketplaceCatalogItemAction: mocks.guidedInstall,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("creates an announcement module without JSON editing", async () => {
  mocks.install.mockImplementation(async (_tenant: string, pkg: unknown) => ({
    status: "success",
    data: {
      id: "module-1",
      source: "imported",
      owned: true,
      enabled: false,
      sort_order: 0,
      has_draft: true,
      package: pkg,
    },
  }));
  render(<ModuleManager tenantId="tenant-a" initial={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "ساخت ماژول" }));
  fireEvent.change(screen.getByLabelText("کلید انگلیسی"), {
    target: { value: "free-shipping" },
  });
  fireEvent.change(screen.getByLabelText("متن اعلان"), {
    target: { value: "ارسال امروز رایگان است" },
  });
  fireEvent.click(screen.getByRole("button", { name: "ذخیره پیش‌نویس" }));
  await waitFor(() =>
    expect(mocks.install).toHaveBeenCalledWith(
      "tenant-a",
      expect.objectContaining({
        key: "free-shipping",
        kind: "announcement",
        config: expect.objectContaining({ text: "ارسال امروز رایگان است" }),
      }),
    ),
  );
  expect(await screen.findByText(/پیش‌نویس ماژول ذخیره شد/)).toBeTruthy();
});

const moduleItem = {
  id: "module-1",
  source: "imported" as const,
  owned: true,
  enabled: false,
  sort_order: 0,
  has_draft: true,
  package: {
    schema_version: 1 as const,
    key: "free-shipping",
    name: "ارسال رایگان",
    description: "",
    version: 2,
    slot: "before_catalog" as const,
    kind: "announcement" as const,
    config: {
      text: "ارسال رایگان",
      link: "/",
      background_color: "#111827",
      text_color: "#ffffff",
    },
  },
};

it("requires explicit publication before a draft module can be enabled", async () => {
  mocks.publish.mockResolvedValue({
    status: "success",
    data: { ...moduleItem, has_draft: false },
  });
  render(<ModuleManager tenantId="tenant-a" initial={[moduleItem]} />);
  expect(
    (screen.getByRole("button", { name: "فعال‌کردن" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "انتشار پیش‌نویس" }));
  await waitFor(() =>
    expect(mocks.publish).toHaveBeenCalledWith("tenant-a", "module-1"),
  );
  expect(
    await screen.findByText(/اکنون می‌توانید آن را فعال کنید/),
  ).toBeTruthy();
  expect(
    (screen.getByRole("button", { name: "فعال‌کردن" }) as HTMLButtonElement)
      .disabled,
  ).toBe(false);
});

it("explains why a dependency used by the active template cannot be disabled", () => {
  render(<ModuleManager tenantId="tenant-a" initial={[{
    ...moduleItem,
    has_draft: false,
    enabled: true,
    required_by: ["قالب «فروشگاهی»"],
  }]} />);
  expect(screen.getByText("مورد استفاده در قالب «فروشگاهی»")).toBeTruthy();
  expect((screen.getByRole("button", { name: "غیرفعال‌کردن" }) as HTMLButtonElement).disabled).toBe(true);
});

it("restores an old module version only to draft", async () => {
  const published = { ...moduleItem, has_draft: false, enabled: true };
  const version = {
    id: "version-1",
    revision: 1,
    published_at: "2026-11-07T00:00:00Z",
    package: { ...moduleItem.package, version: 1 },
  };
  mocks.versions.mockResolvedValue({ status: "success", data: [version] });
  mocks.restore.mockResolvedValue({
    status: "success",
    data: { ...published, has_draft: true, package: version.package },
  });
  render(<ModuleManager tenantId="tenant-a" initial={[published]} />);
  fireEvent.click(screen.getByRole("button", { name: "تاریخچه" }));
  fireEvent.click(
    await screen.findByRole("button", { name: "بازیابی به پیش‌نویس" }),
  );
  await waitFor(() =>
    expect(mocks.restore).toHaveBeenCalledWith(
      "tenant-a",
      "module-1",
      "version-1",
    ),
  );
  expect(
    await screen.findByText(/برای اعمال عمومی باید منتشر شود/),
  ).toBeTruthy();
  expect(mocks.publish).not.toHaveBeenCalled();
});
