import { expect, it } from "vitest";
import { shopHref } from "./links";

it("builds internal storefront links for path and custom-domain modes", () => {
  expect(shopHref("/shop/demo", "/about")).toBe("/shop/demo/about");
  expect(shopHref("", "/about")).toBe("/about");
  expect(shopHref("/shop/demo", "/")).toBe("/shop/demo");
  expect(shopHref("/shop/demo", "https://support.example.com")).toBe(
    "https://support.example.com",
  );
});
