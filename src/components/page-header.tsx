export function PageHeader({ title, subtitle, crumb }: { title: string; subtitle?: string; crumb?: string }) {
  return (
    <header className="mb-6">
      <p className="label mb-1">Central {crumb ? `/ ${crumb}` : ""}</p>
      <h1 className="font-serif text-4xl md:text-5xl">
        {title} {subtitle ? <span className="text-2xl italic text-ink-soft">{subtitle}</span> : null}
      </h1>
    </header>
  );
}

export function ComingSoon({ items }: { items: string[] }) {
  return (
    <div className="card p-6">
      <p className="label mb-3">Próximos passos deste módulo</p>
      <ul className="list-disc space-y-1 pl-5 text-ink-soft">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}
