import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MediaLibrary } from "./MediaLibrary";

const mocks = vi.hoisted(() => ({
  upload: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));
vi.mock("./actions", () => ({
  uploadStorefrontMediaAction: mocks.upload,
  updateStorefrontMediaAltAction: mocks.update,
  deleteStorefrontMediaAction: mocks.remove,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const media = {
  id: "media-1",
  original_name: "banner.png",
  alt_text: "بنر فروشگاه",
  thumb_url: "https://cdn.test/thumb.jpg",
  card_url: "https://cdn.test/card.jpg",
  large_url: "https://cdn.test/large.jpg",
  width: 1200,
  height: 800,
  size_bytes: 1234,
  created_at: "2026-11-07T00:00:00Z",
};

it("selects an optimized library image for the active page block", () => {
  const select = vi.fn();
  render(
    <MediaLibrary
      tenantId="tenant-a"
      initial={[media]}
      canSelect
      onSelect={select}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "استفاده در صفحه" }));
  expect(select).toHaveBeenCalledWith(media);
});

it("updates alt text and removes an unused media item", async () => {
  mocks.update.mockResolvedValue({
    status: "success",
    data: { ...media, alt_text: "تصویر معرفی" },
  });
  mocks.remove.mockResolvedValue({
    status: "success",
    data: { deleted: true },
  });
  render(<MediaLibrary tenantId="tenant-a" initial={[media]} />);
  fireEvent.click(
    screen.getByRole("button", { name: "ویرایش توضیح banner.png" }),
  );
  fireEvent.change(screen.getByLabelText("متن جایگزین تصویر"), {
    target: { value: "تصویر معرفی" },
  });
  fireEvent.click(screen.getByRole("button", { name: "ذخیره" }));
  await waitFor(() =>
    expect(mocks.update).toHaveBeenCalledWith(
      "tenant-a",
      "media-1",
      "تصویر معرفی",
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "حذف banner.png" }));
  await waitFor(() =>
    expect(mocks.remove).toHaveBeenCalledWith("tenant-a", "media-1"),
  );
  expect(
    await screen.findByText("هنوز تصویری بارگذاری نشده است."),
  ).toBeTruthy();
});
