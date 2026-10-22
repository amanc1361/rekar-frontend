export function RetailPageHeader({ title, description }: { title: string; description?: string }) {
  return <div className="mb-6"><h1 className="text-2xl font-bold">{title}</h1>{description && <p className="mt-2 text-sm leading-7 text-[var(--text-secondary)]">{description}</p>}</div>;
}
