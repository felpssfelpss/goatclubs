export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 w-64 rounded-lg bg-[var(--bg-card)]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-28 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
        <div className="h-28 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
        <div className="h-28 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
        <div className="h-28 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
      </div>
    </div>
  );
}
