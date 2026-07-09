export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between">
        <p>
          Nawy <span className="font-display italic">Apartments</span> — apartment listings demo
        </p>
        <p className="text-ink-faint">Built with Next.js, NestJS, PostgreSQL &amp; MinIO</p>
      </div>
    </footer>
  );
}
