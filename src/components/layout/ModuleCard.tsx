import Link from 'next/link';
import { ChevronLeft, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import {
  getModuleAccentKeyFromPath,
  MODULE_ACCENTS,
  type ModuleAccentKey,
} from '@/constants/app';
import { cn } from '@/lib/utils';
import { ModuleIconBadge } from './ModuleIconBadge';

export type ModuleCardVariant = 'default' | 'muted';

export type ModuleCardProps = {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  variant?: ModuleCardVariant;
  accentKey?: ModuleAccentKey;
  className?: string;
};

export function ModuleCard({
  href,
  icon: Icon,
  title,
  description,
  variant = 'default',
  accentKey,
  className,
}: ModuleCardProps) {
  const resolvedAccentKey =
    accentKey ?? (variant === 'muted' ? 'management' : getModuleAccentKeyFromPath(href));
  const accent = MODULE_ACCENTS[resolvedAccentKey];

  return (
    <Link href={href} className={cn('group block h-full', className)}>
      <Card
        variant="interactive"
        className="relative h-full overflow-hidden group-hover:bg-[var(--bg-secondary)]"
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-5 start-0 w-0.5 rounded-full opacity-35 transition-opacity group-hover:opacity-80"
          style={{ backgroundColor: accent.color }}
        />
        <CardContent className="flex items-start gap-3 p-5">
          <ModuleIconBadge
            accentKey={resolvedAccentKey}
            icon={Icon}
            className="h-10 w-10"
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold tracking-tight text-[var(--text-primary)]">
              {title}
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {description}
            </p>
          </div>
          <ChevronLeft
            size={14}
            className="mt-1 shrink-0 text-[var(--text-tertiary)] transition-colors group-hover:text-[var(--text-primary)]"
          />
        </CardContent>
      </Card>
    </Link>
  );
}
