import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { StorefrontSettingsForm } from "./StorefrontSettingsForm";

const update = vi.hoisted(() => vi.fn());
vi.mock("../actions", () => ({ updateStorefrontSettingsAction: update }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const initial = {
  tenant_id: "tenant-a",
  is_enabled: true,
  display_name: "فروشگاه نمونه",
  tagline: "",
  description: "",
  logo_url: "",
  cover_url: "",
  theme_color: "#15803d",
  template_key: "classic",
  contact_phone: "",
  contact_email: "",
  address: "",
  instagram_handle: "",
  telegram_handle: "",
  currency_label: "تومان",
  min_order_amount: "0",
  allow_guest_checkout: true,
  delivery_note: "",
  cash_on_delivery: true,
  online_payment: false,
  meta_title: "",
  meta_description: "",
  navigation_items: [],
  footer_text: "",
  show_contact_in_footer: true,
  seo_indexable: true,
};

it("adds a safe navigation item and saves footer and SEO settings", async () => {
  update.mockResolvedValue({ status: "success", data: initial });
  render(
    <StorefrontSettingsForm
      tenantId="tenant-a"
      subdomain="demo"
      initial={initial}
      storefrontBaseDomain="shops.example.com"
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "افزودن پیوند" }));
  fireEvent.change(screen.getByLabelText("عنوان منو 1"), {
    target: { value: "درباره ما" },
  });
  fireEvent.change(screen.getByLabelText("پیوند منو 1"), {
    target: { value: "/about" },
  });
  fireEvent.change(screen.getByLabelText("متن اختصاصی فوتر"), {
    target: { value: "ارسال به سراسر ایران" },
  });
  fireEvent.click(screen.getByRole("button", { name: "ذخیره تنظیمات" }));
  await waitFor(() =>
    expect(update).toHaveBeenCalledWith(
      "tenant-a",
      expect.objectContaining({
        navigation_items: [{ label: "درباره ما", url: "/about" }],
        footer_text: "ارسال به سراسر ایران",
        seo_indexable: true,
      }),
    ),
  );
});
