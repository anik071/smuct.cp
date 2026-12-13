export default function Loading() {
  return (
    <div className="wrap py-16" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="h-9 w-64 animate-pulse rounded-md bg-surface-2" />
      <div className="mt-4 h-5 w-96 max-w-full animate-pulse rounded-md bg-surface-2" />
      <div className="mt-10 grid gap-3">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-[10px] bg-surface-2" />)}
      </div>
    </div>
  );
}
