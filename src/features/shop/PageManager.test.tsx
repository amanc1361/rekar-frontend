import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PageManager } from "./PageManager";

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  publish: vi.fn(),
  unpublish: vi.fn(),
  remove: vi.fn(),
  versions: vi.fn(),
  restore: vi.fn(),
}));
vi.mock("./actions", () => ({
  saveStorefrontPageAction: mocks.save,
  publishStorefrontPageAction: mocks.publish,
  unpublishStorefrontPageAction: mocks.unpublish,
  deleteStorefrontPageAction: mocks.remove,
  storefrontPageVersionsAction: mocks.versions,
  restoreStorefrontPageVersionAction: mocks.restore,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("creates a custom page as a non-public draft", async () => {
  mocks.save.mockImplementation(async (_tenant: string, pkg: unknown) => ({
    status: "success",
    data: {
      id: "page-1",
      is_published: false,
      has_draft: true,
      created_at: "2026-11-06T00:00:00Z",
      package: pkg,
    },
  }));
  render(<PageManager tenantId="tenant-a" initial={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "صفحه جدید" }));
  fireEvent.change(screen.getByLabelText("عنوان صفحه"), {
    target: { value: "راهنمای خرید" },
  });
  fireEvent.change(screen.getByLabelText("شناسه انگلیسی صفحه"), {
    target: { value: "shopping-guide" },
  });
  fireEvent.click(screen.getByRole("button", { name: "ذخیره پیش‌نویس صفحه" }));
  await waitFor(() =>
    expect(mocks.save).toHaveBeenCalledWith(
      "tenant-a",
      expect.objectContaining({
        slug: "shopping-guide",
        title: "راهنمای خرید",
      }),
    ),
  );
  expect(await screen.findByText(/پیش‌نویس صفحه ذخیره شد/)).toBeTruthy();
});

it("restores a published version to draft without publishing it", async () => {
  const page = {
    id: "page-1",
    is_published: true,
    has_draft: false,
    created_at: "2026-11-06T00:00:00Z",
    package: {
      schema_version: 1 as const,
      slug: "rules",
      title: "قوانین",
      blocks: [{ id: "heading", kind: "heading" as const, title: "قوانین" }],
    },
  };
  const version = {
    id: "version-1",
    revision: 1,
    published_at: "2026-11-06T00:00:00Z",
    package: page.package,
  };
  mocks.versions.mockResolvedValue({ status: "success", data: [version] });
  mocks.restore.mockResolvedValue({
    status: "success",
    data: { ...page, has_draft: true },
  });
  render(<PageManager tenantId="tenant-a" initial={[page]} />);
  fireEvent.click(screen.getByRole("button", { name: /تاریخچه/ }));
  fireEvent.click(await screen.findByRole("button", { name: /بازگردانی/ }));
  await waitFor(() =>
    expect(mocks.restore).toHaveBeenCalledWith(
      "tenant-a",
      "page-1",
      "version-1",
    ),
  );
  expect(
    await screen.findByText(/برای نمایش عمومی باید دوباره منتشر شود/),
  ).toBeTruthy();
  expect(mocks.publish).not.toHaveBeenCalled();
});

it("publishes a saved page only after explicit action", async () => {
  const page = {
    id: "page-1",
    is_published: false,
    has_draft: true,
    created_at: "2026-11-06T00:00:00Z",
    package: {
      schema_version: 1 as const,
      slug: "rules",
      title: "قوانین",
      blocks: [{ id: "heading", kind: "heading" as const, title: "قوانین" }],
    },
  };
  mocks.publish.mockResolvedValue({
    status: "success",
    data: { ...page, is_published: true, has_draft: false },
  });
  render(<PageManager tenantId="tenant-a" initial={[page]} />);
  fireEvent.click(screen.getByRole("button", { name: "انتشار" }));
  await waitFor(() =>
    expect(mocks.publish).toHaveBeenCalledWith("tenant-a", "page-1"),
  );
  expect(await screen.findByText("صفحه منتشر شد.")).toBeTruthy();
});
