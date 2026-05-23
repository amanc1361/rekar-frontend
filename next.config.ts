import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // در dev از این آدرس به backend رفت‌وآمد می‌کنیم
  // در prod از NEXT_PUBLIC_API_URL استفاده می‌شود
  async rewrites() {
    // اگر می‌خواهید فرانت و بک هم-دامنه باشند، این rewrite کمک می‌کند
    // در حالت فعلی Server Action ها مستقیم به API_URL می‌زنند
    return [];
  },
};

export default nextConfig;
