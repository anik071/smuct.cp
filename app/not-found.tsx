import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap py-24 text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-3 text-[2.5rem]">This page does not exist</h1>
      <p className="mt-3 text-muted">The link may be old, or the member changed their username.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn btn-primary">Go to the home page</Link>
        <Link href="/leaderboard" className="btn btn-secondary">See the leaderboard</Link>
      </div>
    </div>
  );
}
