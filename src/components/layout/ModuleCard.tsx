import Link from 'next/link';
import { ChevronLeft, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { cn } from '@/lib/utils';

export type ModuleCardVariant = 'default' | 'muted';

export type ModuleCardProps = {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  variant?: ModuleCardVariant;
  className?: string;
};

export function ModuleCard({
  href,
  icon: Icon,
  title,
  description,
  variant = 'default',
  className,
}: ModuleCardProps) {
  return (
    <Link href={href} className={cn('group block h-full', className)}>
      <Card
        variant="interactive"
        className="h-full group-hover:bg-[var(--bg-secondary)]"
      >
        <CardContent className="flex items-start gap-3 p-5">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors',
              variant === 'muted'
                ? 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)]'
                : 'bg-[var(--color-brand-50)] text-[var(--color-brand-700)] group-hover:bg-[var(--color-brand-100)]'
            )}
          >
            <Icon size={20} />
          </div>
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
