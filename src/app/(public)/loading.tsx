export default function PublicLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-44 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-36 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
        <div className="h-36 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
        <div className="h-36 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
      </div>
    </div>
  );
}
