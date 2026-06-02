"use client";

/**
 * PriceListTemplate
 * -----------------
 * تمپلیت بصری «لیست قیمت» که قرار است توسط html2canvas-pro به PDF تبدیل شود.
 *
 * این کامپوننت معمولاً به‌صورت off-screen رندر می‌شود (با position:absolute و
 * left:-9999px) و سپس از روی نود DOM آن canvas گرفته می‌شود. بنابراین:
 *  - عرض ثابت داریم (A4 ≈ 794px در 96dpi). تمام طراحی روی همین عرض انجام شده.
 *  - از تمام فونت‌ها/تصاویر CDN/تاریخ شمسی همانند صفحات معمولی استفاده می‌کنیم،
 *    چون مرورگر کار شکل‌دهی متن فارسی و RTL را خودش انجام می‌دهد.
 *  - هیچ تعامل/state تو این کامپوننت نباید باشد؛ صرفاً نمایش است.
 */

import { imageUrlOr } from "@/app/utils/images";
import { formatJalaliFull, formatJalaliShort } from "@/app/utils/jalaliFormat";
import { formatMoneyInput } from "@/app/components/shared/MonyInput";
import type { ShopViewModel, UserProductView } from "@/app/types/userproduct/userProduct";

export type PriceListTemplateProps = {
  shopInfo: ShopViewModel["shopInfo"];
  products: UserProductView[];
  /** قیمت دلار روز به‌صورت رشته/عدد. اگر falsy باشد، نمایش داده نمی‌شود. */
  usdPrice?: string | number | null;
  /** آیا لیست شامل کالاهای مخفی هم هست؟ (پیش‌فرض: نه) */
  includeHidden?: boolean;
  /** مسیر لوگوی برند (نرخین). پیش‌فرض: SVG درون پروژه. */
  brandLogoSrc?: string;
  /** برای جلوگیری از مشکل CORS با تصاویر CDN، می‌توانید crossOrigin بدهید. */
  crossOrigin?: "anonymous" | "use-credentials";
};

const PAGE_WIDTH_PX = 794; // A4 width @ 96dpi

function fa(n: string | number | null | undefined) {
  if (n === null || n === undefined || n === "") return "—";
  const s = String(n);
  return s.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

function priceText(item: UserProductView): string {
  const v = item?.finalPrice;
  if (!v) return "—";
  // formatMoneyInput سه‌رقم سه‌رقم می‌کند بدون پسوند
  const formatted = formatMoneyInput(String(v), false);
  return formatted ? `${formatted} تومان` : "—";
}

function buildTitle(item: UserProductView): string {
  const cat = item.productCategory ?? "";
  const brand = item.productBrand ?? "";
  const model = item.modelName ?? item.productModel ?? "";
  return [cat, brand, model].filter(Boolean).join(" ");
}

export default function PriceListTemplate({
  shopInfo,
  products,
  usdPrice,
  includeHidden = false,
  brandLogoSrc = "/images/pdf/nerkhin-logo.svg",
  crossOrigin = "anonymous",
}: PriceListTemplateProps) {
  const list = includeHidden
    ? products
    : products.filter((p) => !p?.isHidden);

  // مرتب‌سازی الفبایی فارسی بر اساس عنوان محصول (دسته + برند + مدل)
  const sortedList = [...list].sort((a, b) =>
    buildTitle(a).localeCompare(buildTitle(b), "fa", {
      numeric: true,
      sensitivity: "base",
    })
  );

  const shopLogoSrc = imageUrlOr(shopInfo?.imageUrl, "shop");
  const shopName = shopInfo?.shopName || "—";
  const phones = [shopInfo?.shopPhone1, shopInfo?.shopPhone2]
    .filter(Boolean)
    .join(" | ");
  const today = new Date().toISOString();

  // تعداد ردیف‌ها در هر صفحه (تخمینی برای صفحه‌بندی بصری)؛ در عمل html2canvas
  // یک canvas بزرگ می‌گیرد و در فایل PDF برش می‌خورد.
  return (
    <div
      dir="rtl"
      lang="fa"
      style={{
        width: PAGE_WIDTH_PX,
        background: "#ffffff",
        color: "#0f172a",
        fontFamily:
          "Vazir, 'Vazirmatn', Tahoma, 'Iranian Sans', Arial, sans-serif",
        // مهم: padding بدون margin تا تمام صفحه رندر شود
        padding: 32,
        boxSizing: "border-box",
      }}
    >
      {/* ===== هدر ===== */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          paddingBottom: 16,
          borderBottom: "2px solid #e5e7eb",
        }}
      >
        {/* لوگوی نرخین (راست در RTL) */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brandLogoSrc}
            alt="نرخین"
            crossOrigin={crossOrigin}
            style={{ width: 120, height: "auto", display: "block" }}
          />
        </div>

        {/* عنوان مرکزی */}
        <div style={{ textAlign: "center", flex: 1 }}>
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: "#1e293b",
              letterSpacing: "0.5px",
            }}
          >
            لیست قیمت
          </div>
          <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>
            تاریخ:{" "}
            <span style={{ color: "#0f172a", fontWeight: 600 }}>
              {formatJalaliFull(today)}
            </span>
          </div>
        </div>

        {/* لوگوی فروشگاه (چپ در RTL) */}
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            overflow: "hidden",
            border: "2px solid #e5e7eb",
            background: "#f8fafc",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={shopLogoSrc}
            alt={shopName}
            crossOrigin={crossOrigin}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>
      </header>

      {/* ===== اطلاعات فروشگاه ===== */}
      <section
        style={{
          marginTop: 14,
          padding: 14,
          background: "#f8fafc",
          borderRadius: 10,
          fontSize: 13,
          lineHeight: 1.9,
          color: "#334155",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 16,
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: "#0f172a" }}>
              {shopName}
            </div>
            {shopInfo?.shopAddress && (
              <div>
                <span style={{ color: "#64748b" }}>آدرس: </span>
                {shopInfo.shopAddress}
              </div>
            )}
            {shopInfo?.city && (
              <div>
                <span style={{ color: "#64748b" }}>شهر: </span>
                {shopInfo.city}
              </div>
            )}
            {phones && (
              <div>
                <span style={{ color: "#64748b" }}>تلفن: </span>
                <span style={{ direction: "ltr", display: "inline-block" }}>
                  {phones}
                </span>
              </div>
            )}
          </div>

          <div
            style={{
              minWidth: 180,
              textAlign: "left",
              padding: 10,
              borderRadius: 8,
              background: "#ffffff",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ fontSize: 11, color: "#64748b" }}>تعداد اقلام</div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 700,
                color: "#0f172a",
                marginBottom: 6,
              }}
            >
              {fa(list.length)}
            </div>
            {usdPrice ? (
              <>
                <div style={{ fontSize: 11, color: "#64748b" }}>
                  قیمت دلار روز
                </div>
                <div
                  style={{ fontSize: 14, fontWeight: 600, color: "#0f172a" }}
                >
                  {fa(formatMoneyInput(String(usdPrice), false))} تومان
                </div>
              </>
            ) : null}
          </div>
        </div>
      </section>

      {/* ===== جدول محصولات ===== */}
      <section style={{ marginTop: 16 }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: 12.5,
            tableLayout: "fixed",
          }}
        >
          <colgroup>
            <col style={{ width: 38 }} />
            <col style={{ width: 60 }} />
            <col />
            <col style={{ width: 130 }} />
            <col style={{ width: 95 }} />
          </colgroup>
          <thead>
            <tr style={{ background: "#1e293b", color: "#ffffff" }}>
              <th style={th}>#</th>
              <th style={th}>تصویر</th>
              <th style={{ ...th, textAlign: "right" }}>محصول</th>
              <th style={th}>قیمت</th>
              <th style={th}>به‌روزرسانی</th>
            </tr>
          </thead>
          <tbody>
            {sortedList.map((item, idx) => {
              const imgSrc = imageUrlOr(item.defaultImageUrl, "product");
              const title = buildTitle(item);
              return (
                <tr
                  key={item.id ?? idx}
                  style={{
                    background: idx % 2 === 0 ? "#ffffff" : "#f8fafc",
                  }}
                >
                  <td style={{ ...td, textAlign: "center", color: "#64748b" }}>
                    {fa(idx + 1)}
                  </td>
                  <td style={{ ...td, textAlign: "center" }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 6,
                        overflow: "hidden",
                        background: "#e2e8f0",
                        margin: "0 auto",
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgSrc}
                        alt={title}
                        crossOrigin={crossOrigin}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    </div>
                  </td>
                  <td
                    style={{
                      ...td,
                      textAlign: "right",
                      lineHeight: 1.6,
                    }}
                  >
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>
                      {title || "—"}
                    </div>
                    {item.description ? (
                      <div
                        style={{
                          fontSize: 11,
                          color: "#64748b",
                          marginTop: 2,
                          // محدودیت ارتفاع برای جلوگیری از پر شدن صفحه
                          maxHeight: 32,
                          overflow: "hidden",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                        }}
                      >
                        {item.description}
                      </div>
                    ) : null}
                  </td>
                  <td
                    style={{
                      ...td,
                      textAlign: "center",
                      fontWeight: 700,
                      color: "#0f172a",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {fa(priceText(item))}
                  </td>
                  <td
                    style={{
                      ...td,
                      textAlign: "center",
                      color: "#475569",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.updatedAt ? formatJalaliShort(item.updatedAt) : "—"}
                  </td>
                </tr>
              );
            })}

            {list.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  style={{
                    ...td,
                    textAlign: "center",
                    color: "#94a3b8",
                    padding: 32,
                  }}
                >
                  هیچ کالایی برای نمایش وجود ندارد
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {/* ===== فوتر ===== */}
      <footer
        style={{
          marginTop: 24,
          paddingTop: 12,
          borderTop: "1px solid #e5e7eb",
          fontSize: 11,
          color: "#64748b",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          تولید شده در:&nbsp;
          <span style={{ color: "#0f172a", fontWeight: 600 }}>
            {formatJalaliFull(today)}
          </span>
        </div>
        <div style={{ direction: "ltr" }}>nerrkhin.com</div>
      </footer>
    </div>
  );
}

// ───────── styles ─────────
const th: React.CSSProperties = {
  padding: "8px 6px",
  fontSize: 12,
  fontWeight: 700,
  textAlign: "center",
  borderBottom: "1px solid #334155",
};

const td: React.CSSProperties = {
  padding: "8px 6px",
  borderBottom: "1px solid #e2e8f0",
  verticalAlign: "middle",
};
