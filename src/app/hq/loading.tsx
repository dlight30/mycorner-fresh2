/** Shown instantly while a dashboard page loads its data, so navigation responds on tap instead of waiting on the server. Mirrors the page rhythm: heading, preview, stats. */
export default function Loading() {
  return (
    <div className="space-y-10" aria-busy="true" aria-label="Loading">
      <div className="space-y-3"><div className="h-3 w-24 animate-pulse rounded-full bg-ink/10" /><div className="h-12 w-4/5 max-w-md animate-pulse rounded-xl bg-ink/10" /></div>
      <div className="h-64 animate-pulse rounded-[22px] bg-ink/[.06]" />
      <div className="grid gap-px lg:grid-cols-3"><div className="h-28 animate-pulse bg-ink/[.05]" /><div className="h-28 animate-pulse bg-ink/[.05]" /><div className="h-28 animate-pulse bg-ink/[.05]" /></div>
    </div>
  );
}
