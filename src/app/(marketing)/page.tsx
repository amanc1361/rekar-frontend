import Link from 'next/link';
import {
  Sparkles, ArrowLeft, CheckCircle2,
} from 'lucide-react';
import { LANDING_FEATURES, LANDING_PAGE_COPY, LANDING_PRICING_PLANS } from '@/constants/app';
import { Button } from '@/components/ui';

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[var(--color-brand-50)] to-transparent dark:from-[var(--color-brand-900)]/10 dark:to-transparent" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-24 md:py-32">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-tertiary)] text-xs text-[var(--text-secondary)]">
              <Sparkles size={12} className="text-[var(--color-brand-500)]" />
              <span>{LANDING_PAGE_COPY.badge}</span>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
              {LANDING_PAGE_COPY.headingTop}
              <br />
              <span className="text-[var(--color-brand-600)]">{LANDING_PAGE_COPY.headingAccent}</span>
            </h1>

            <p className="text-lg text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed">
              {LANDING_PAGE_COPY.description}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <Link href="/register">
                <Button size="lg" iconEnd={<ArrowLeft size={16} />}>
                  {LANDING_PAGE_COPY.primaryAction}
                </Button>
              </Link>
              <Link href="#features">
                <Button variant="ghost" size="lg">{LANDING_PAGE_COPY.secondaryAction}</Button>
              </Link>
            </div>

            <p className="text-xs text-[var(--text-tertiary)] pt-2">
              {LANDING_PAGE_COPY.trialNote}
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 md:py-28 border-t border-[var(--border-primary)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <h2 className="text-3xl md:text-4xl font-bold text-[var(--text-primary)]">
              {LANDING_PAGE_COPY.featuresTitle}
            </h2>
            <p className="text-[var(--text-secondary)]">
              {LANDING_PAGE_COPY.featuresDescription}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {LANDING_FEATURES.map((f) => (
              <div
                key={f.title}
                className="group p-6 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-primary)] hover:border-[var(--text-primary)]/30 transition-colors"
              >
                <div className="w-10 h-10 rounded-md bg-[var(--bg-tertiary)] flex items-center justify-center mb-4 text-[var(--text-primary)]">
                  <f.icon size={20} />
                </div>
                <h3 className="text-base font-semibold text-[var(--text-primary)] mb-2">
                  {f.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {f.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing — placeholder */}
      <section id="pricing" className="py-20 md:py-28 border-t border-[var(--border-primary)] bg-[var(--bg-secondary)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <h2 className="text-3xl md:text-4xl font-bold text-[var(--text-primary)]">
              {LANDING_PAGE_COPY.pricingTitle}
            </h2>
            <p className="text-[var(--text-secondary)]">
              {LANDING_PAGE_COPY.pricingDescription}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {LANDING_PRICING_PLANS.map((plan) => (
              <PricingCard key={plan.name} {...plan} />
            ))}
          </div>

          <p className="text-center text-xs text-[var(--text-tertiary)] mt-8">
            {LANDING_PAGE_COPY.pricingNote}
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 md:py-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <h2 className="text-3xl md:text-4xl font-bold text-[var(--text-primary)]">
            {LANDING_PAGE_COPY.ctaTitle}
          </h2>
          <p className="text-[var(--text-secondary)] max-w-md mx-auto">
            {LANDING_PAGE_COPY.ctaDescription}
          </p>
          <Link href="/register">
            <Button size="lg" iconEnd={<ArrowLeft size={16} />}>
              {LANDING_PAGE_COPY.ctaAction}
            </Button>
          </Link>
        </div>
      </section>
    </>
  );
}

function PricingCard({
  name, price, period, description, features, highlighted = false,
}: {
  name: string;
  price: string;
  period: string;
  description: string;
  features: readonly string[];
  highlighted?: boolean;
}) {
  return (
    <div
      className={`p-8 rounded-lg border ${
        highlighted
          ? 'border-[var(--text-primary)] bg-[var(--bg-elevated)] shadow-lg'
          : 'border-[var(--border-primary)] bg-[var(--bg-elevated)]'
      }`}
    >
      <h3 className="text-lg font-semibold text-[var(--text-primary)]">{name}</h3>
      <p className="text-sm text-[var(--text-secondary)] mt-1">{description}</p>

      <div className="mt-6 mb-6">
        <span className="text-3xl font-bold text-[var(--text-primary)]">{price}</span>
        {period && <span className="text-sm text-[var(--text-secondary)] ms-1">{period}</span>}
      </div>

      <ul className="space-y-3 mb-8">
        {features.map((f) => (
          <li key={f} className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
            <CheckCircle2 size={16} className="text-[var(--color-brand-500)]" />
            {f}
          </li>
        ))}
      </ul>

      <Link href="/register">
        <Button variant={highlighted ? 'primary' : 'outline'} fullWidth>
          {LANDING_PAGE_COPY.primaryAction}
        </Button>
      </Link>
    </div>
  );
}
