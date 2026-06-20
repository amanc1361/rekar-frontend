'use client';

import { useState, useTransition } from 'react';
import { Save, ExternalLink, Globe } from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormField } from '@/components/ui/FormField';
import { Alert } from '@/components/ui/Alert';
import { Switch } from './Switch';
import { updateStorefrontSettingsAction } from '../actions';
import type {
  StorefrontSettings,
  UpdateStorefrontSettingsInput,
} from '@/types/api';

type Props = {
  tenantId: string;
  subdomain: string | null;
  initial: StorefrontSettings;
};

export function StorefrontSettingsForm({ tenantId, subdomain, initial }: Props) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<
    | { type: 'success'; text: string }
    | { type: 'error'; text: string }
    | null
  >(null);

  // ── Form state ───────────────────────────────────────────────
  const [isEnabled, setIsEnabled] = useState(initial.is_enabled);
  const [displayName, setDisplayName] = useState(initial.display_name);
  const [tagline, setTagline] = useState(initial.tagline);
  const [description, setDescription] = useState(initial.description);

  const [logoUrl, setLogoUrl] = useState(initial.logo_url);
  const [coverUrl, setCoverUrl] = useState(initial.cover_url);
  const [themeColor, setThemeColor] = useState(initial.theme_color || '#15803d');

  const [contactPhone, setContactPhone] = useState(initial.contact_phone);
  const [contactEmail, setContactEmail] = useState(initial.contact_email);
  const [address, setAddress] = useState(initial.address);
  const [instagram, setInstagram] = useState(initial.instagram_handle);
  const [telegram, setTelegram] = useState(initial.telegram_handle);

  const [currencyLabel, setCurrencyLabel] = useState(initial.currency_label || 'تومان');
  const [minOrderAmount, setMinOrderAmount] = useState(initial.min_order_amount);
  const [allowGuest, setAllowGuest] = useState(initial.allow_guest_checkout);
  const [deliveryNote, setDeliveryNote] = useState(initial.delivery_note);

  const [cashOnDelivery, setCashOnDelivery] = useState(initial.cash_on_delivery);
  const [onlinePayment, setOnlinePayment] = useState(initial.online_payment);

  const [metaTitle, setMetaTitle] = useState(initial.meta_title);
  const [metaDescription, setMetaDescription] = useState(initial.meta_description);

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
      theme_color: themeColor || '#15803d',
      contact_phone: contactPhone.trim() || undefined,
      contact_email: contactEmail.trim() || undefined,
      address: address.trim() || undefined,
      instagram_handle: instagram.trim().replace(/^@/, '') || undefined,
      telegram_handle: telegram.trim().replace(/^@/, '') || undefined,
      currency_label: currencyLabel.trim() || 'تومان',
      min_order_amount: minOrderAmount.replace(/,/g, '').trim() || undefined,
      allow_guest_checkout: allowGuest,
      delivery_note: deliveryNote.trim() || undefined,
      cash_on_delivery: cashOnDelivery,
      online_payment: onlinePayment,
      meta_title: metaTitle.trim() || undefined,
      meta_description: metaDescription.trim() || undefined,
    };

    startTransition(async () => {
      const result = await updateStorefrontSettingsAction(tenantId, input);
      if (result.status === 'success') {
        setMessage({ type: 'success', text: 'تنظیمات با موفقیت ذخیره شد.' });
      } else {
        setMessage({ type: 'error', text: result.message });
      }
    });
  };

  // ── Storefront URL (نمایشی) ──────────────────────────────────
  const storefrontUrl = subdomain
    ? `https://${subdomain}.rekar.shop`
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
                وقتی فعال است، مشتریان می‌توانند کاتالوگ شما را مشاهده و سفارش ثبت کنند.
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
                  برای فعال‌سازی فروشگاه، ابتدا یک subdomain برای tenant در پنل سرپرست تنظیم کنید.
                </Alert>
              )}
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span
                className="text-xs font-semibold"
                style={{
                  color: isEnabled ? 'var(--color-brand-700)' : 'var(--text-tertiary)',
                }}
              >
                {isEnabled ? 'فعال' : 'غیرفعال'}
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
          <h3 className="font-bold text-[var(--text-primary)]">برندینگ و نمایش</h3>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <FormField label="نام نمایشی" required>
            <Input
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="نام فروشگاه که برای مشتریان نمایش داده می‌شود"
              maxLength={200}
            />
          </FormField>
          <FormField label="شعار" hint="یک جمله کوتاه که زیر نام نمایش داده می‌شود.">
            <Input
              value={tagline}
              onChange={e => setTagline(e.target.value)}
              placeholder="مثلاً: تخفیف ویژه این هفته"
              maxLength={300}
            />
          </FormField>
          <FormField label="توضیحات" hint="توضیحات کامل که در صفحه‌ی اصلی نمایش داده می‌شود.">
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] text-sm resize-none focus:outline-none focus:border-[var(--color-brand-600)]"
            />
          </FormField>

          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="آدرس لوگو" hint="URL کامل تصویر لوگو (HTTPS)">
              <Input
                value={logoUrl}
                onChange={e => setLogoUrl(e.target.value)}
                placeholder="https://..."
                dir="ltr"
              />
            </FormField>
            <FormField label="آدرس تصویر کاور" hint="تصویر بزرگ بالای صفحه‌ی اصلی">
              <Input
                value={coverUrl}
                onChange={e => setCoverUrl(e.target.value)}
                placeholder="https://..."
                dir="ltr"
              />
            </FormField>
          </div>

          <FormField label="رنگ تم" hint="رنگ غالب فروشگاه — برای دکمه‌ها و accent ها">
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={themeColor}
                onChange={e => setThemeColor(e.target.value)}
                className="h-10 w-16 rounded-lg border border-[var(--border-primary)] cursor-pointer"
              />
              <Input
                value={themeColor}
                onChange={e => setThemeColor(e.target.value)}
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
                onChange={e => setContactPhone(e.target.value)}
                dir="ltr"
                placeholder="021-88776655"
              />
            </FormField>
            <FormField label="ایمیل">
              <Input
                type="email"
                value={contactEmail}
                onChange={e => setContactEmail(e.target.value)}
                dir="ltr"
                placeholder="info@example.com"
              />
            </FormField>
          </div>
          <FormField label="آدرس فروشگاه">
            <textarea
              value={address}
              onChange={e => setAddress(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] text-sm resize-none focus:outline-none focus:border-[var(--color-brand-600)]"
              placeholder="تهران، خیابان ولیعصر..."
            />
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="اینستاگرام" hint="بدون @ — مثل: shopname">
              <Input
                value={instagram}
                onChange={e => setInstagram(e.target.value)}
                dir="ltr"
                placeholder="shopname"
              />
            </FormField>
            <FormField label="تلگرام" hint="بدون @ — مثل: shopname">
              <Input
                value={telegram}
                onChange={e => setTelegram(e.target.value)}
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
          <h3 className="font-bold text-[var(--text-primary)]">قوانین سفارش</h3>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="واحد پول نمایشی">
              <Input
                value={currencyLabel}
                onChange={e => setCurrencyLabel(e.target.value)}
                placeholder="تومان"
                maxLength={20}
              />
            </FormField>
            <FormField label="حداقل سفارش" hint="صفر = بدون محدودیت">
              <Input
                value={minOrderAmount}
                onChange={e => setMinOrderAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
                dir="ltr"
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
          <FormField label="یادداشت تحویل" hint="مثلاً: تحویل ۱ تا ۳ روز کاری در تهران">
            <Input
              value={deliveryNote}
              onChange={e => setDeliveryNote(e.target.value)}
            />
          </FormField>
        </CardContent>
      </Card>

      {/* ── Payment methods ──────────────────────────────────── */}
      <Card>
        <CardHeader>
          <h3 className="font-bold text-[var(--text-primary)]">روش‌های پرداخت</h3>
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
                پرداخت با کارت بانکی از طریق درگاه (نیاز به فعال‌سازی Zarinpal/IDPay)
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
          <FormField label="عنوان متا" hint="عنوان صفحه که در نتایج جستجو نمایش داده می‌شود">
            <Input
              value={metaTitle}
              onChange={e => setMetaTitle(e.target.value)}
              maxLength={200}
            />
          </FormField>
          <FormField label="توضیحات متا" hint="حدود ۱۵۰ کاراکتر — برای موتورهای جستجو">
            <textarea
              value={metaDescription}
              onChange={e => setMetaDescription(e.target.value)}
              rows={2}
              maxLength={500}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] text-sm resize-none focus:outline-none focus:border-[var(--color-brand-600)]"
            />
          </FormField>
        </CardContent>
      </Card>

      {/* ── Footer: alert + save button ──────────────────────── */}
      {message && (
        <Alert variant={message.type === 'success' ? 'success' : 'danger'}>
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
