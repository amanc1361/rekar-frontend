import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,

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
      bodySizeLimit: '25mb',
    },
  },

  // ── رفع خطای «Server Action was not found» در production ──────────────
  // buildId ثابت تا شناسه‌ی Server Action ها بین build ها و instance ها
  // پایدار بماند. کلید رمز را هم با NEXT_SERVER_ACTIONS_ENCRYPTION_KEY
  // روی سرور ثابت نگه دارید.
  generateBuildId: async () => {
    return process.env.BUILD_ID ?? 'rekar-stable-build';
  },

  async rewrites() {
    return [];
  },
};

export default nextConfig;
