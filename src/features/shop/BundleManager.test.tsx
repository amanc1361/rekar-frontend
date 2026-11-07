import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BundleManager } from "./BundleManager";

const mocks = vi.hoisted(() => ({
  exportBundle: vi.fn(),
  previewBundle: vi.fn(),
  importBundle: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("./actions", () => ({
  exportStorefrontBundleAction: mocks.exportBundle,
  previewStorefrontBundleAction: mocks.previewBundle,
  importStorefrontBundleAction: mocks.importBundle,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("previews and imports a complete ZIP package with referenced images", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            safe_to_import: true,
            creates: 1,
            updates: 0,
            unchanged: 0,
            conflicts: 0,
            media_creates: 1,
            media_unchanged: 0,
            items: [
              {
                kind: "page",
                key: "about",
                name: "درباره ما",
                action: "create",
                has_local_draft: false,
              },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    )
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: { templates: 0, pages: 1, modules: 0, media: 1 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
  vi.stubGlobal("fetch", fetchMock);
  const { container } = render(<BundleManager tenantId="tenant-a" />);
  const file = new File(["zip"], "store.zip", { type: "application/zip" });
  fireEvent.change(container.querySelector('input[type="file"]')!, {
    target: { files: [file] },
  });
  expect(await screen.findByText(/۱ تصویر جدید/)).toBeTruthy();
  expect(fetchMock.mock.calls[0][0]).toContain("mode=preview");
  fireEvent.click(
    screen.getByRole("button", { name: "تأیید و ورود به‌صورت پیش‌نویس" }),
  );
  expect(await screen.findByText(/۱ تصویر/)).toBeTruthy();
  expect(fetchMock.mock.calls[1][0]).toContain("mode=import");
  expect(mocks.refresh).toHaveBeenCalled();
});

const bundle = {
  schema_version: 1 as const,
  kind: "rekar-storefront-bundle" as const,
  name: "فروشگاه نمونه",
  exported_at: "2026-11-07T00:00:00Z",
  templates: [],
  pages: [],
  modules: [],
};

it("imports the whole package as drafts and refreshes management data", async () => {
  mocks.previewBundle.mockResolvedValue({
    status: "success",
    data: {
      safe_to_import: true,
      creates: 1,
      updates: 2,
      unchanged: 0,
      conflicts: 0,
      items: [
        {
          kind: "template",
          key: "sample",
          name: "قالب نمونه",
          action: "create",
          incoming_version: 1,
          has_local_draft: false,
        },
      ],
    },
  });
  mocks.importBundle.mockResolvedValue({
    status: "success",
    data: { templates: 1, pages: 2, modules: 3 },
  });
  const { container } = render(<BundleManager tenantId="tenant-a" />);
  const input = container.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement;
  const file = new File([JSON.stringify(bundle)], "store.json", {
    type: "application/json",
  });
  Object.defineProperty(file, "text", {
    configurable: true,
    value: vi.fn().mockResolvedValue(JSON.stringify(bundle)),
  });
  fireEvent.change(input, { target: { files: [file] } });
  await waitFor(() =>
    expect(mocks.previewBundle).toHaveBeenCalledWith("tenant-a", bundle),
  );
  expect(mocks.importBundle).not.toHaveBeenCalled();
  expect(await screen.findByText("قالب نمونه")).toBeTruthy();
  fireEvent.click(
    screen.getByRole("button", { name: "تأیید و ورود به‌صورت پیش‌نویس" }),
  );
  await waitFor(() =>
    expect(mocks.importBundle).toHaveBeenCalledWith("tenant-a", bundle),
  );
  expect(await screen.findByText(/۱ قالب، ۲ صفحه، ۳ ماژول/)).toBeTruthy();
  expect(mocks.refresh).toHaveBeenCalled();
});

it("shows version conflicts and keeps import disabled", async () => {
  mocks.previewBundle.mockResolvedValue({
    status: "success",
    data: {
      safe_to_import: false,
      creates: 0,
      updates: 0,
      unchanged: 0,
      conflicts: 1,
      items: [
        {
          kind: "module",
          key: "notice",
          name: "اطلاعیه",
          action: "conflict",
          incoming_version: 1,
          current_version: 2,
          has_local_draft: true,
          reason: "نسخه بسته از نسخه نصب‌شده قدیمی‌تر است",
        },
      ],
    },
  });
  const { container } = render(<BundleManager tenantId="tenant-a" />);
  const file = new File([JSON.stringify(bundle)], "store.json", {
    type: "application/json",
  });
  Object.defineProperty(file, "text", {
    configurable: true,
    value: vi.fn().mockResolvedValue(JSON.stringify(bundle)),
  });
  fireEvent.change(container.querySelector('input[type="file"]')!, {
    target: { files: [file] },
  });
  expect(await screen.findByText("تعارض")).toBeTruthy();
  expect(screen.getByText("دارای پیش‌نویس محلی")).toBeTruthy();
  expect(
    (
      screen.getByRole("button", {
        name: "تأیید و ورود به‌صورت پیش‌نویس",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  expect(mocks.importBundle).not.toHaveBeenCalled();
});

it("downloads the server-generated safe bundle", async () => {
  mocks.exportBundle.mockResolvedValue({ status: "success", data: bundle });
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn(() => "blob:bundle"),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: vi.fn(),
  });
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => undefined);
  render(<BundleManager tenantId="tenant-a" />);
  fireEvent.click(screen.getByRole("button", { name: "خروجی بسته" }));
  await waitFor(() =>
    expect(mocks.exportBundle).toHaveBeenCalledWith("tenant-a"),
  );
  expect(click).toHaveBeenCalled();
  expect(
    await screen.findByText("بسته فروشگاه آماده و دانلود شد."),
  ).toBeTruthy();
});
