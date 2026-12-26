import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_APP_BUILD: process.env.BUILD_ID ?? 'local' },

  // Client navigations and Server Actions carry this version. After a deploy,
  // Next can detect an old browser bundle instead of sending an obsolete action
  // identifier to the new server ("Failed to find Server Action").
  deploymentId: process.env.BUILD_ID ?? 'rekar-stable-build',

  // خروجی standalone برای ایمیج Docker: Next فقط فایل‌های لازم و یک
  // server.js مستقل تولید می‌کند، پس ایمیج نهایی node_modules کامل ندارد.
  output: 'standalone',

  experimental: {
    serverActions: {
      // ── علت اصلی خطای ۴۰۴ هنگام بارگذاری فایل‌های بزرگ ──────────────
      // محدودیت پیش‌فرض حجم body در Server Action ها فقط ۱ مگابایت است.
      // فایل سرفصل‌ها/طرف‌حساب‌ها کوچک است و مشکلی ندارد، ولی فایل اسناد
      // حسابداری با هزاران ردیف از این حد رد می‌شود و Next با ۴۰۴ رد می‌کند.
      // اینجا به ۲۵ مگابایت افزایش می‌دهیم.
      // Official goods/service ZIP snapshots are currently about 33 MB and
      // grow over time; backend still enforces its own 512 MB hard limit.
      bodySizeLimit: '100mb',
    },
  },

  // ── buildId از روی کامیت ─────────────────────────────────────────────
  // workflow دیپلوی BUILD_ID را برابر SHA کامیت می‌گذارد: بین همه‌ی
  // instance های یک ایمیج یکسان است (همان چیزی که Server Action ها لازم
  // دارند) ولی بین دو دیپلوی فرق می‌کند، پس مرورگر و پراکسی نمی‌توانند
  // فایل‌های نسخه‌ی قبل را به‌عنوان نسخه‌ی جدید سرو کنند. کلید رمز را هم با
  // NEXT_SERVER_ACTIONS_ENCRYPTION_KEY روی سرور ثابت نگه دارید.
  generateBuildId: async () => {
    return process.env.BUILD_ID ?? 'rekar-stable-build';
  },

  async rewrites() {
    return [];
  },
};

export default nextConfig;
