"use client";

import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Globe,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/ui/FormField";
import { Alert } from "@/components/ui/Alert";
import { Switch } from "./Switch";
import { updateStorefrontSettingsAction } from "../actions";
import type {
  StorefrontSettings,
  UpdateStorefrontSettingsInput,
} from "@/types/api";

type Props = {
  tenantId: string;
  subdomain: string | null;
  initial: StorefrontSettings;
  storefrontBaseDomain?: string;
};

export function StorefrontSettingsForm({
  tenantId,
  subdomain,
  initial,
  storefrontBaseDomain,
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<
    { type: "success"; text: string } | { type: "error"; text: string } | null
  >(null);

  // ── Form state ───────────────────────────────────────────────
  const [isEnabled, setIsEnabled] = useState(initial.is_enabled);
  const [displayName, setDisplayName] = useState(initial.display_name);
  const [tagline, setTagline] = useState(initial.tagline);
  const [description, setDescription] = useState(initial.description);

  const [logoUrl, setLogoUrl] = useState(initial.logo_url);
  const [coverUrl, setCoverUrl] = useState(initial.cover_url);
  const [themeColor, setThemeColor] = useState(
    initial.theme_color || "#15803d",
  );

  const [contactPhone, setContactPhone] = useState(initial.contact_phone);
  const [contactEmail, setContactEmail] = useState(initial.contact_email);
  const [address, setAddress] = useState(initial.address);
  const [instagram, setInstagram] = useState(initial.instagram_handle);
  const [telegram, setTelegram] = useState(initial.telegram_handle);

  const [currencyLabel, setCurrencyLabel] = useState(
    initial.currency_label || "تومان",
  );
  const [minOrderAmount, setMinOrderAmount] = useState(
    initial.min_order_amount,
  );
  const [allowGuest, setAllowGuest] = useState(initial.allow_guest_checkout);
  const [deliveryNote, setDeliveryNote] = useState(initial.delivery_note);

  const [cashOnDelivery, setCashOnDelivery] = useState(
    initial.cash_on_delivery,
  );
  const [onlinePayment, setOnlinePayment] = useState(initial.online_payment);

  const [metaTitle, setMetaTitle] = useState(initial.meta_title);
  const [metaDescription, setMetaDescription] = useState(
    initial.meta_description,
  );
  const [navigationItems, setNavigationItems] = useState(
    initial.navigation_items ?? [],
  );
  const [footerText, setFooterText] = useState(initial.footer_text ?? "");
  const [showContactInFooter, setShowContactInFooter] = useState(
    initial.show_contact_in_footer ?? true,
  );
  const [seoIndexable, setSeoIndexable] = useState(
    initial.seo_indexable ?? true,
  );

  // ── Submit ────────────────────────────────────────────────────
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    const input: UpdateStorefrontSettingsInput = {
      is_enabled: isEnabled,
      display_name: displayName.trim(),
      tagline: tagline.trim() || undefined,
      description: description.trim() || undefined,
      logo_url: logoUrl.trim() || undefined,
      cover_url: coverUrl.trim() || undefined,
      theme_color: themeColor || "#15803d",
      contact_phone: contactPhone.trim() || undefined,
      contact_email: contactEmail.trim() || undefined,
      address: address.trim() || undefined,
      instagram_handle: instagram.trim().replace(/^@/, "") || undefined,
      telegram_handle: telegram.trim().replace(/^@/, "") || undefined,
      currency_label: currencyLabel.trim() || "تومان",
      min_order_amount: minOrderAmount.replace(/,/g, "").trim() || undefined,
      allow_guest_checkout: allowGuest,
      delivery_note: deliveryNote.trim() || undefined,
      cash_on_delivery: cashOnDelivery,
      online_payment: onlinePayment,
      meta_title: metaTitle.trim() || undefined,
      meta_description: metaDescription.trim() || undefined,
      navigation_items: navigationItems.map((item) => ({
        label: item.label.trim(),
        url: item.url.trim(),
      })),
      footer_text: footerText.trim() || undefined,
      show_contact_in_footer: showContactInFooter,
      seo_indexable: seoIndexable,
    };

    startTransition(async () => {
      const result = await updateStorefrontSettingsAction(tenantId, input);
      if (result.status === "success") {
        setMessage({ type: "success", text: "تنظیمات با موفقیت ذخیره شد." });
      } else {
        setMessage({ type: "error", text: result.message });
      }
    });
  };

  // ── Storefront URL (نمایشی) ──────────────────────────────────
  const storefrontUrl =
    subdomain && storefrontBaseDomain
      ? `https://${subdomain}.${storefrontBaseDomain}`
      : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* ── Header + status ──────────────────────────────────── */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold text-[var(--text-primary)] mb-1.5">
                وضعیت فروشگاه
              </h2>
              <p className="text-sm text-[var(--text-tertiary)] leading-relaxed">
                وقتی فعال است، مشتریان می‌توانند کاتالوگ شما را مشاهده و سفارش
                ثبت کنند.
              </p>
              {storefrontUrl && (
                <a
                  href={storefrontUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 mt-3 text-xs font-medium text-[var(--color-brand-700)] hover:underline"
                >
                  <Globe size={13} />
                  <span dir="ltr">{storefrontUrl}</span>
                  <ExternalLink size={11} />
                </a>
              )}
              {!subdomain && (
                <Alert variant="warning" className="mt-3">
                  برای فعال‌سازی فروشگاه، ابتدا یک subdomain برای tenant در پنل
                  سرپرست تنظیم کنید.
                </Alert>
              )}
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span
                className="text-xs font-semibold"
                style={{
                  color: isEnabled
                    ? "var(--color-brand-700)"
                    : "var(--text-tertiary)",
                }}
              >
                {isEnabled ? "فعال" : "غیرفعال"}
              </span>
              <Switch
                checked={isEnabled}
                onChange={setIsEnabled}
                disabled={!subdomain}
                ariaLabel="فعال/غیرفعال کردن فروشگاه"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Brand info ───────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <h3 className="font-bold text-[var(--text-primary)]">
            برندینگ و نمایش
          </h3>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <FormField label="نام نمایشی" required>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="نام فروشگاه که برای مشتریان نمایش داده می‌شود"
              maxLength={200}
            />
          </FormField>
          <FormField
            label="شعار"
            hint="یک جمله کوتاه که زیر نام نمایش داده می‌شود."
          >
            <Input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="مثلاً: تخفیف ویژه این هفته"
              maxLength={300}
            />
          </FormField>
          <FormField
            label="توضیحات"
            hint="توضیحات کامل که در صفحه‌ی اصلی نمایش داده می‌شود."
          >
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] text-sm resize-none focus:outline-none focus:border-[var(--color-brand-600)]"
            />
          </FormField>

          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="آدرس لوگو" hint="URL کامل تصویر لوگو (HTTPS)">
              <Input
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://..."
                dir="ltr"
              />
            </FormField>
            <FormField
              label="آدرس تصویر کاور"
              hint="تصویر بزرگ بالای صفحه‌ی اصلی"
            >
              <Input
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="https://..."
                dir="ltr"
              />
            </FormField>
          </div>

          <FormField
            label="رنگ تم"
            hint="رنگ غالب فروشگاه — برای دکمه‌ها و accent ها"
          >
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={themeColor}
                onChange={(e) => setThemeColor(e.target.value)}
                className="h-10 w-16 rounded-lg border border-[var(--border-primary)] cursor-pointer"
              />
              <Input
                value={themeColor}
                onChange={(e) => setThemeColor(e.target.value)}
                placeholder="#15803d"
                dir="ltr"
                className="flex-1 max-w-[140px] font-mono"
              />
            </div>
          </FormField>
        </CardContent>
      </Card>

      {/* ── Contact ──────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <h3 className="font-bold text-[var(--text-primary)]">اطلاعات تماس</h3>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="تلفن تماس">
              <Input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                dir="ltr"
                placeholder="021-88776655"
              />
            </FormField>
            <FormField label="ایمیل">
              <Input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                dir="ltr"
                placeholder="info@example.com"
              />
            </FormField>
          </div>
          <FormField label="آدرس فروشگاه">
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] text-sm resize-none focus:outline-none focus:border-[var(--color-brand-600)]"
              placeholder="تهران، خیابان ولیعصر..."
            />
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="اینستاگرام" hint="بدون @ — مثل: shopname">
              <Input
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                dir="ltr"
                placeholder="shopname"
              />
            </FormField>
            <FormField label="تلگرام" hint="بدون @ — مثل: shopname">
              <Input
                value={telegram}
                onChange={(e) => setTelegram(e.target.value)}
                dir="ltr"
                placeholder="shopname"
              />
            </FormField>
          </div>
        </CardContent>
      </Card>

      {/* ── Policies ─────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <h3 className="font-bold text-[var(--text-primary)]">منو و فوتر</h3>
        </CardHeader>
        <CardContent className="space-y-5 p-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-medium">پیوندهای منوی فروشگاه</h4>
                <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                  مسیر داخلی مثل /about یا نشانی کامل HTTPS؛ حداکثر ۸ مورد.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                iconStart={<Plus size={14} />}
                disabled={navigationItems.length >= 8}
                onClick={() =>
                  setNavigationItems((items) => [
                    ...items,
                    { label: "پیوند جدید", url: "/" },
                  ])
                }
              >
                افزودن پیوند
              </Button>
            </div>
            {navigationItems.length === 0 && (
              <Alert variant="info">
                در حالت خالی، منوی پیش‌فرض خانه، دسته‌بندی‌ها، درباره ما و تماس
                نمایش داده می‌شود.
              </Alert>
            )}
            {navigationItems.map((item, index) => (
              <div
                key={`${index}-${item.url}`}
                className="grid gap-2 rounded-lg border border-[var(--border-secondary)] p-3 sm:grid-cols-[1fr_2fr_auto]"
              >
                <Input
                  aria-label={`عنوان منو ${index + 1}`}
                  value={item.label}
                  maxLength={40}
                  onChange={(event) =>
                    setNavigationItems((items) =>
                      items.map((current, currentIndex) =>
                        currentIndex === index
                          ? { ...current, label: event.target.value }
                          : current,
                      ),
                    )
                  }
                />
                <Input
                  aria-label={`پیوند منو ${index + 1}`}
                  dir="ltr"
                  value={item.url}
                  onChange={(event) =>
                    setNavigationItems((items) =>
                      items.map((current, currentIndex) =>
                        currentIndex === index
                          ? { ...current, url: event.target.value }
                          : current,
                      ),
                    )
                  }
                />
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label="انتقال منو به بالا"
                    disabled={index === 0}
                    onClick={() =>
                      setNavigationItems((items) => {
                        const next = [...items];
                        [next[index - 1], next[index]] = [
                          next[index],
                          next[index - 1],
                        ];
                        return next;
                      })
                    }
                  >
                    <ArrowUp size={14} />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label="انتقال منو به پایین"
                    disabled={index === navigationItems.length - 1}
                    onClick={() =>
                      setNavigationItems((items) => {
                        const next = [...items];
                        [next[index], next[index + 1]] = [
                          next[index + 1],
                          next[index],
                        ];
                        return next;
                      })
                    }
                  >
                    <ArrowDown size={14} />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label="حذف پیوند منو"
                    onClick={() =>
                      setNavigationItems((items) =>
                        items.filter(
                          (_, currentIndex) => currentIndex !== index,
                        ),
                      )
                    }
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <FormField label="متن اختصاصی فوتر">
            <textarea
              aria-label="متن اختصاصی فوتر"
              value={footerText}
              onChange={(event) => setFooterText(event.target.value)}
              rows={2}
              maxLength={500}
              className="w-full resize-none rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] px-3 py-2 text-sm focus:border-[var(--color-brand-600)] focus:outline-none"
            />
          </FormField>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium">اطلاعات تماس در فوتر</div>
              <div className="mt-0.5 text-xs text-[var(--text-tertiary)]">
                تلفن، ایمیل، نشانی و شبکه‌های اجتماعی ثبت‌شده نمایش داده شوند.
              </div>
            </div>
            <Switch
              checked={showContactInFooter}
              onChange={setShowContactInFooter}
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Policies ─────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <h3 className="font-bold text-[var(--text-primary)]">قوانین سفارش</h3>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="واحد پول نمایشی">
              <Input
                value={currencyLabel}
                onChange={(e) => setCurrencyLabel(e.target.value)}
                placeholder="تومان"
                maxLength={20}
              />
            </FormField>
            <FormField label="حداقل سفارش" hint="صفر = بدون محدودیت">
              <MoneyInput
                value={minOrderAmount}
                onChange={(value) =>
                  setMinOrderAmount(value.replace(/[^0-9.,]/g, ""))
                }
                placeholder="0"
              />
            </FormField>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                خرید مهمان
              </div>
              <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
                مشتری بدون ثبت‌نام می‌تواند سفارش بدهد
              </div>
            </div>
            <Switch checked={allowGuest} onChange={setAllowGuest} />
          </div>
          <FormField
            label="یادداشت تحویل"
            hint="مثلاً: تحویل ۱ تا ۳ روز کاری در تهران"
          >
            <Input
              value={deliveryNote}
              onChange={(e) => setDeliveryNote(e.target.value)}
            />
          </FormField>
        </CardContent>
      </Card>

      {/* ── Payment methods ──────────────────────────────────── */}
      <Card>
        <CardHeader>
          <h3 className="font-bold text-[var(--text-primary)]">
            روش‌های پرداخت
          </h3>
        </CardHeader>
        <CardContent className="p-6 space-y-3">
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                پرداخت در محل (COD)
              </div>
              <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
                مشتری هنگام تحویل پرداخت می‌کند
              </div>
            </div>
            <Switch checked={cashOnDelivery} onChange={setCashOnDelivery} />
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                درگاه آنلاین
              </div>
              <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
                پرداخت با کارت بانکی از طریق درگاه (نیاز به فعال‌سازی
                Zarinpal/IDPay)
              </div>
            </div>
            <Switch checked={onlinePayment} onChange={setOnlinePayment} />
          </div>
        </CardContent>
      </Card>

      {/* ── SEO ──────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <h3 className="font-bold text-[var(--text-primary)]">SEO</h3>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center justify-between gap-4 rounded-lg border border-[var(--border-secondary)] p-3">
            <div>
              <div className="text-sm font-medium">
                نمایش در موتورهای جست‌وجو
              </div>
              <div className="mt-0.5 text-xs text-[var(--text-tertiary)]">
                در حالت غیرفعال، صفحات فروشگاه با noindex منتشر می‌شوند.
              </div>
            </div>
            <Switch checked={seoIndexable} onChange={setSeoIndexable} />
          </div>
          <FormField
            label="عنوان متا"
            hint="عنوان صفحه که در نتایج جستجو نمایش داده می‌شود"
          >
            <Input
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              maxLength={200}
            />
          </FormField>
          <FormField
            label="توضیحات متا"
            hint="حدود ۱۵۰ کاراکتر — برای موتورهای جستجو"
          >
            <textarea
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              rows={2}
              maxLength={500}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] text-sm resize-none focus:outline-none focus:border-[var(--color-brand-600)]"
            />
          </FormField>
        </CardContent>
      </Card>

      {/* ── Footer: alert + save button ──────────────────────── */}
      {message && (
        <Alert variant={message.type === "success" ? "success" : "danger"}>
          {message.text}
        </Alert>
      )}

      <div className="flex justify-end gap-2 sticky bottom-4 z-10">
        <Button
          type="submit"
          variant="primary"
          loading={isPending}
          disabled={isPending}
          iconStart={<Save size={16} />}
        >
          ذخیره تنظیمات
        </Button>
      </div>
    </form>
  );
}
