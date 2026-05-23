# ریکار — فرانت‌اند

> Next.js 16 · React 19 · Tailwind v4 · TypeScript strict

فرانت‌اند نرم‌افزار حسابداری ابری ریکار — صفحه لندینگ، احراز هویت با OTP، و داشبورد مدیریت شرکت‌ها.

---

## فهرست

- [معماری](#معماری)
- [Quick Start](#quick-start)
- [ساختار پوشه‌ها](#ساختار-پوشه‌ها)
- [اصول طراحی](#اصول-طراحی)
- [صفحات](#صفحات)
- [امنیت](#امنیت)
- [توسعه](#توسعه)

---

## معماری

پیاده‌سازی **Feature-based modularity** با Clean Architecture:

```
src/
├── app/                 # Next.js App Router (روت‌ها)
├── features/            # ماژول‌های مستقل (auth, tenant, rbac)
├── components/          # کامپوننت‌های shared
│   ├── ui/             # primitive ها (Button, Input, ...)
│   └── layout/         # composition (Sidebar, Topbar, ...)
├── lib/                 # utilities و infra
│   ├── api/            # client fetch + error handling
│   ├── auth/           # cookie + session helpers
│   └── utils/          # cn, format, phone
├── types/               # تایپ‌های global
└── middleware.ts        # محافظ روت‌های protected
```

**اصل اول:** هیچ feature نمی‌تواند از feature دیگر import کند. اگر نیاز شد، باید به `lib/` یا `components/` منتقل شود.

**اصل دوم:** Server-first. fetch ها در Server Component یا Server Action انجام می‌شوند، نه در useEffect.

---

## Quick Start

```bash
# ۱. کپی env
cp .env.example .env

# ۲. ست کردن آدرس backend
# NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1

# ۳. نصب وابستگی‌ها
npm install

# ۴. اجرای dev server
npm run dev

# باز کردن http://localhost:3000
```

### اسکریپت‌ها

```bash
npm run dev          # توسعه با Turbopack
npm run build        # build production
npm start            # اجرای production
npm run lint         # ESLint
npm run type-check   # TypeScript بدون emit
```

---

## ساختار پوشه‌ها

### App Router (`src/app/`)

```
app/
├── (marketing)/      # صفحات public — لندینگ
│   ├── layout.tsx   # Header + Footer لندینگ
│   └── page.tsx     # صفحه اصلی
├── (auth)/           # صفحات auth — login/register/...
│   ├── layout.tsx   # AuthShell + redirect اگر لاگین کرده
│   ├── login/page.tsx
│   ├── register/page.tsx
│   ├── verify-otp/page.tsx
│   ├── forgot-password/page.tsx
│   └── reset-password/page.tsx
├── (dashboard)/      # صفحات protected
│   ├── layout.tsx   # DashboardShell + requireUser()
│   ├── page.tsx     # داشبورد اصلی
│   ├── tenants/
│   │   ├── page.tsx              # لیست شرکت‌ها
│   │   ├── new/page.tsx          # ساخت شرکت
│   │   └── [tenantId]/
│   │       ├── page.tsx          # جزئیات شرکت
│   │       ├── members/page.tsx  # اعضا
│   │       ├── roles/page.tsx    # نقش‌ها
│   │       └── settings/page.tsx # تنظیمات
│   └── profile/page.tsx
├── layout.tsx        # Root — RTL + ThemeProvider
├── error.tsx         # Global error boundary
└── not-found.tsx     # 404
```

### Features

هر ماژول self-contained است:

```
features/auth/
├── api/              # توابع fetch خام
│   └── index.ts
├── components/       # فرم‌ها و UI مخصوص feature
│   ├── LoginForm.tsx
│   ├── RegisterForm.tsx
│   ├── VerifyOTPForm.tsx
│   ├── ForgotPasswordForm.tsx
│   ├── ResetPasswordForm.tsx
│   ├── PhoneInput.tsx
│   └── PasswordInput.tsx
├── hooks/            # React hooks
│   └── useCountdown.ts
├── actions/          # Server Actions
│   └── auth.ts
├── types.ts          # تایپ‌های مخصوص feature
└── validation.ts     # Zod schemas
```

---

## اصول طراحی

### UI

- **سبک:** minimal و حرفه‌ای (الگوی Linear/Notion)
- **رنگ:** سفید/سیاه با indigo به‌عنوان accent
- **تم:** light + dark با toggle (پیش‌فرض از `prefers-color-scheme`)
- **فونت:** Vazirmatn (variable)
- **آیکون:** lucide-react
- **RTL:** پیش‌فرض، با direction-aware padding (`ps-`, `pe-`)

### Design Tokens

همه رنگ‌ها در `src/app/globals.css` به صورت CSS variable تعریف شده‌اند:

```css
--bg-primary, --bg-secondary, --bg-tertiary, --bg-elevated
--text-primary, --text-secondary, --text-tertiary, --text-on-brand
--border-primary, --border-secondary, --border-strong
--success, --danger, --warning, --info (هر کدام با bg)
--color-brand-50 ... --color-brand-900 (indigo)
```

استفاده در Tailwind:
```tsx
<div className="bg-[var(--bg-primary)] text-[var(--text-primary)]">
```

### Components

**سه لایه‌ی کامپوننت:**

| لایه | مثال | استفاده |
|------|------|---------|
| `ui/` | Button, Input, Card | همه‌جا — primitive |
| `layout/` | Sidebar, DashboardShell | composition، structure صفحه |
| `features/<x>/components/` | LoginForm | فقط درون feature |

---

## صفحات

### Public (بدون لاگین)

| روت | توضیح |
|-----|-------|
| `/` (marketing) | لندینگ — معرفی + CTA |
| `/login` | ورود با موبایل + رمز |
| `/register` | ثبت‌نام |
| `/verify-otp?phone=...` | تایید OTP |
| `/forgot-password` | درخواست بازیابی رمز |
| `/reset-password?phone=...` | OTP + رمز جدید |

### Protected (با لاگین)

| روت | توضیح |
|-----|-------|
| `/` (dashboard) | داشبورد اصلی + لیست شرکت‌ها |
| `/tenants` | همه شرکت‌های کاربر |
| `/tenants/new` | ساخت شرکت |
| `/tenants/[id]` | جزئیات شرکت |
| `/tenants/[id]/members` | اعضای شرکت |
| `/tenants/[id]/roles` | نقش‌ها (در حال توسعه) |
| `/tenants/[id]/settings` | تنظیمات شرکت |
| `/profile` | پروفایل کاربر |

---

## امنیت

### مدل توکن

```
Server Action → Backend Go
                   ↓ (JWT)
            httpOnly Cookie ست می‌شود
                   ↓
        Server Component → cookie می‌خواند → Backend
```

**چرا httpOnly cookie و نه localStorage؟**
- محفوظ از XSS (JS نمی‌تواند بخواند)
- پشتیبانی Server Component (بدون رفت‌وآمد به client)
- Middleware می‌تواند روت‌ها را محافظت کند
- SameSite=Lax برای محافظت از CSRF

### Refresh خودکار

`apiAuthed()` در `lib/auth/session.ts` قبل از هر فراخوانی بررسی می‌کند که آیا access token معتبر است یا نه. اگر expired باشد، با refresh token می‌سازد دوباره — همه‌اش server-side.

### Validation دو لایه

- **Zod schemas** در `validation.ts` — هم client و هم Server Action
- **Backend validation** — منبع نهایی صحت

اگر داده‌ای از validation عبور کرد، Server Action آن را به Go API می‌فرستد. اگر backend خطای `422` داد، خطاها در `details` به فرم نمایش داده می‌شوند.

---

## توسعه

### اضافه کردن feature جدید

```bash
mkdir -p src/features/<name>/{api,components,hooks,actions}
```

ساختار:
- `api/index.ts` — توابع fetch
- `validation.ts` — Zod
- `actions/<name>.ts` — Server Actions
- `components/index.ts` — re-export
- `types.ts` — تایپ‌های feature

### اضافه کردن صفحه

```bash
# Public
src/app/(marketing)/blog/page.tsx

# Auth
src/app/(auth)/2fa/page.tsx

# Protected
src/app/(dashboard)/reports/page.tsx
```

Layout ها از پارنت ارث می‌برند — auth check در `(dashboard)/layout.tsx` خودکار اعمال می‌شود.

### اضافه کردن endpoint backend

1. تایپ‌ها در `src/types/api.ts`
2. تابع fetch در `src/features/<x>/api/index.ts`
3. Server Action در `src/features/<x>/actions/<x>.ts`
4. استفاده در page یا component

### Theme Toggle

از `useTheme()` در client component استفاده کنید:

```tsx
'use client';
import { useTheme } from '@/components/layout/ThemeProvider';

function MyComponent() {
  const { theme, toggleTheme } = useTheme();
  return <button onClick={toggleTheme}>{theme}</button>;
}
```

---

## Tech Stack

- **Next.js 16.2** App Router + React Server Components
- **React 19**
- **TypeScript 5.7** strict
- **Tailwind CSS v4** + design tokens (CSS variables)
- **Zod 3** برای validation
- **lucide-react** برای آیکون
- بدون state-management library
- بدون data-fetching library — فقط `fetch()` بومی
- بدون form library — فقط Server Actions + useActionState
