'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap py-24 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 text-[2.25rem]">This page could not load</h1>
      <p className="mt-3 text-muted">The database may be waking up. Try again in a few seconds.</p>
      <button type="button" onClick={reset} className="btn btn-primary mt-8">Try again</button>
    </div>
  );
}
