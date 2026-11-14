import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Checkout } from "./Checkout";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("./api", async (original) => {
  const actual = await original<typeof import("./api")>();
  return { ...actual, placeOrder: vi.fn(), requestOtp: vi.fn(), startPayment: vi.fn() };
});

const info = {
  name: "فروشگاه", cash_on_delivery: true, online_payment: false, template_key: "classic", theme_color: "#15803d",
  logo_url: "", cover_url: "", tagline: "", description: "", contact_phone: "", contact_email: "", address: "",
  instagram_handle: "", telegram_handle: "", meta_title: "", meta_description: "", navigation_items: [], footer_text: "",
  show_contact_in_footer: false, seo_indexable: false, modules: [],
};

beforeEach(() => {
  localStorage.setItem("rekar.cart.demo", JSON.stringify([{ variant_id: "v1", product_id: "p1", title: "کالا", variant: "", price: 1000, qty: 1, max: 2, image: "" }]));
});
afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); });

describe("Checkout customer account", () => {
  it("prefills the verified profile, offers saved addresses and skips a second COD OTP", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(JSON.stringify({ success: true, data: {
      mobile: "09123456789", customer_name: "مشتری حساب", email: "customer@example.com",
      addresses: [
        { province: "تهران", city: "تهران", address: "نشانی اول", postal_code: "1111111111" },
        { province: "فارس", city: "شیراز", address: "نشانی دوم", postal_code: "2222222222" },
      ],
    } }), { status: 200, headers: { "Content-Type": "application/json" } }))));

    render(<Checkout sub="demo" base="/shop/demo" info={info} shipping={[]} />);

    const mobile = await screen.findByLabelText("موبایل *") as HTMLInputElement;
    expect(mobile.value).toBe("09123456789");
    expect(mobile.readOnly).toBe(true);
    expect(screen.queryByLabelText("کد تأیید")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "شیراز، نشانی دوم" }));
    await waitFor(() => expect((screen.getByLabelText("شهر *") as HTMLInputElement).value).toBe("شیراز"));
    expect((screen.getByLabelText("نشانی کامل *") as HTMLTextAreaElement).value).toBe("نشانی دوم");
    expect((screen.getByRole("button", { name: "ثبت سفارش" }) as HTMLButtonElement).disabled).toBe(false);
  });
});
