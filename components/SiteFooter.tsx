import Link from 'next/link';
import { FullLogo } from './Logo';

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="wrap py-12 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <FullLogo className="h-14 w-auto" />
          <p className="mt-4 text-sm text-muted max-w-sm">
            The competitive programming community of the Department of CSE &amp; CSIT, Shanto-Mariam University of Creative Technology, Dhaka.
          </p>
          <div className="mt-5 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/smuct.svg" alt="Shanto-Mariam University of Creative Technology" width={92} height={56} className="h-14 w-auto rounded-md bg-white p-1.5 border border-line" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/cse-csit.svg" alt="Department of CSE and CSIT" width={56} height={56} className="h-14 w-14 rounded-full bg-white border border-line" />
          </div>
        </div>
        <nav aria-label="Club">
          <p className="eyebrow mb-3">Club</p>
          <ul className="grid gap-2 text-sm">
            <li><Link className="link" href="/leaderboard">Leaderboard</Link></li>
            <li><Link className="link" href="/contests">Contest calendar</Link></li>
            <li><Link className="link" href="/events">Events and announcements</Link></li>
            <li><Link className="link" href="/hall-of-fame">Hall of fame</Link></li>
          </ul>
        </nav>
        <nav aria-label="Community">
          <p className="eyebrow mb-3">Community</p>
          <ul className="grid gap-2 text-sm">
            <li><Link className="link" href="/blog">Blog and editorials</Link></li>
            <li><Link className="link" href="/about">About the club</Link></li>
            <li><Link className="link" href="/signup">Join the club</Link></li>
            <li><a className="link" href="https://github.com/anik071/smuct.cp" target="_blank" rel="noreferrer">Source code</a></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="wrap py-5 text-xs text-muted flex flex-col gap-1 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} SMUCT Competitive Programming Community</p>
          <p>Judge icons from Simple Icons. Ratings come from each judge&apos;s public data.</p>
        </div>
      </div>
    </footer>
  );
}
