import type { Metadata } from "next";
import Link from "next/link";
import {
  ChevronLeft,
  Sparkles,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
import {
  DASHBOARD_COPY,
  DASHBOARD_GREETINGS,
  getDashboardQuickActions,
} from "@/constants/app";
import { requireUser } from "@/lib/auth/session";
import { DashboardPageContainer } from "@/components/layout";
import { Card, CardContent, Badge } from "@/components/ui";
import { F2ShortcutLinkButton } from "@/components/keyboard/F2ShortcutLinkButton";
import { listMyTenantsAction } from "@/features/tenant/actions";
import { formatRelative } from "@/lib/utils";

export const metadata: Metadata = { title: DASHBOARD_COPY.title };

export default async function DashboardPage() {
  const user = await requireUser();
  const tenantsResult = await listMyTenantsAction();
  const tenants = tenantsResult.status === "success" ? tenantsResult.data : [];

  // Greeting based on time of day
  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? DASHBOARD_GREETINGS.morning
      : hour < 18
        ? DASHBOARD_GREETINGS.afternoon
        : DASHBOARD_GREETINGS.evening;
  const quickActions = getDashboardQuickActions(tenants.length);

  return (
    <DashboardPageContainer>
      {/* Hero greeting */}
      <div className="mb-8">
        <p className="text-sm text-[var(--text-tertiary)]">{greeting}،</p>
        <h1 className="text-3xl font-bold text-[var(--text-primary)] tracking-tight mt-1">
          {user.full_name}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
          {DASHBOARD_COPY.intro}
        </p>
      </div>

      {/* Quick actions row */}
      {tenants.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
          {quickActions.map((action) => (
            <QuickActionCard key={action.href} {...action} />
          ))}
        </div>
      )}

      {/* Tenants section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
            {DASHBOARD_COPY.recentTenants}
          </h2>
          {tenants.length > 0 && (
            <Link
              href="/tenants"
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors"
            >
              {DASHBOARD_COPY.allTenants}
              <ChevronLeft size={12} />
            </Link>
          )}
        </div>

        {tenants.length === 0 ? (
          <Card className="bg-gradient-to-br from-[var(--bg-secondary)] to-[var(--bg-primary)]">
            <CardContent className="py-16 text-center max-w-md mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--color-brand-500)] to-[var(--color-brand-700)] flex items-center justify-center mx-auto mb-5 shadow-lg">
                <Sparkles size={24} className="text-white" />
              </div>
              <h3 className="font-semibold text-[var(--text-primary)] mb-2">
                {DASHBOARD_COPY.emptyTitle}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] mb-6 leading-relaxed">
                {DASHBOARD_COPY.emptyDescription}
              </p>
              <F2ShortcutLinkButton href="/tenants/new">
                {DASHBOARD_COPY.emptyAction}
              </F2ShortcutLinkButton>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {tenants.slice(0, 6).map((item) => (
              <Link
                key={item.tenant.id}
                href={`/tenants/${item.tenant.id}`}
                className="group"
              >
                <Card className="hover:border-[var(--border-secondary)] hover:shadow-md transition-all cursor-pointer h-full">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="min-w-0 text-start">
                        <h3 className="font-semibold text-[var(--text-primary)] tracking-tight truncate">
                          {item.tenant.name}
                        </h3>
                        <p className="text-xs text-[var(--text-tertiary)] mt-1">
                          {formatRelative(item.tenant.created_at)}
                        </p>
                      </div>
                      <div>
                        {item.is_owner && (
                          <Badge variant="brand" dot size="sm">
                            {DASHBOARD_COPY.ownerBadge}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </DashboardPageContainer>
  );
}

function QuickActionCard({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  const Icon = icon;

  return (
    <Link href={href} className="group">
      <Card className="hover:border-[var(--border-secondary)] hover:shadow-sm transition-all">
        <CardContent className="p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[var(--bg-tertiary)] text-[var(--text-secondary)] flex items-center justify-center shrink-0 group-hover:bg-[var(--color-brand-50)] group-hover:text-[var(--color-brand-700)] transition-colors">
            <Icon size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {title}
            </p>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
              {description}
            </p>
          </div>
          <ArrowUpRight
            size={14}
            className="text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors"
          />
        </CardContent>
      </Card>
    </Link>
  );
}
